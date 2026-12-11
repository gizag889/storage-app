import { useMutation, useQueryClient } from '@tanstack/react-query';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import Papa from 'papaparse';
import { db } from '../db/client';
import { items, locations, categories, folders } from '../db/schema';
import { eq } from 'drizzle-orm';
import * as Crypto from 'expo-crypto';
import { Alert } from 'react-native';
import { cancelAlarm, scheduleAlarm } from '../utils/notification';

function formatCsvDate(isoString: string | null): string {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (isNaN(date.getTime())) return isoString;
  
  const yyyy = date.getFullYear();
  const MM = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  
  return `${yyyy}-${MM}-${dd}-${hh}:${mm}`;
}

function parseCsvDate(csvDate: string | null): string | null {
  if (!csvDate) return null;
  const parts = csvDate.split('-');
  if (parts.length >= 4) {
    const year = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10) - 1;
    const day = parseInt(parts[2], 10);
    const timeParts = parts[3].split(':');
    if (timeParts.length >= 2) {
      const hour = parseInt(timeParts[0], 10);
      const minute = parseInt(timeParts[1], 10);
      const date = new Date(year, month, day, hour, minute);
      if (!isNaN(date.getTime())) {
        return date.toISOString();
      }
    }
  }
  const fallbackDate = new Date(csvDate);
  if (!isNaN(fallbackDate.getTime())) {
    return fallbackDate.toISOString();
  }
  return null;
}

export function useExportCsv(onSuccessMessage?: (message: string) => void) {
  return useMutation({
    mutationFn: async () => {
      const itemsData = await db.select({
        id: items.id,
        name: items.name,
        subtitle: items.subtitle,
        quantity: items.quantity,
        minQuantity: items.min_quantity,
        locationName: locations.name,
        categoryName: categories.name,
        folderId: items.folder_id,
        memo: items.memo,
        updatedAt: items.updated_at,
        alarmAt: items.alarm_at,
        alarmMessage: items.alarm_message,
        barcode: items.barcode,
      }).from(items)
        .leftJoin(locations, eq(items.location_id, locations.id))
        .leftJoin(categories, eq(items.category_id, categories.id));

      const allFolders = await db.select().from(folders);
      //Mapのコンストラクタを作成
      const folderMap = new Map(allFolders.map(f => [f.id, f]));

      const buildFolderPath = (folderId: string | null): string => {
        if (!folderId) return '';
        const path: string[] = [];
        let currentId: string | null = folderId;
        while (currentId) {
          const folder = folderMap.get(currentId);
          if (!folder) break;
          path.unshift(folder.name);
          currentId = folder.parent_id;
        }
        return path.join('/');
      };

      const formattedItems = itemsData.map(item => ({
        '個別id': item.id,
        '名前': item.name,
        'サブタイトル': item.subtitle ?? '',
        '数量': item.quantity,
        '最低数': item.minQuantity,
        '場所': item.locationName,
        'カテゴリー': item.categoryName,
        'フォルダ': buildFolderPath(item.folderId),
        'メモ': item.memo,
        '更新日時': formatCsvDate(item.updatedAt),
        'アラーム': formatCsvDate(item.alarmAt),
        'アラームメッセージ': item.alarmMessage ?? '',
        'バーコード番号': item.barcode,
      }));

      const csvString = Papa.unparse(formattedItems);

      const csvFile = new File(Paths.cache, 'items_export.csv');
      csvFile.create({ overwrite: true });
      csvFile.write(csvString);

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(csvFile.uri, {
          mimeType: 'text/csv',
          dialogTitle: 'CSVデータを共有',
          UTI: 'public.comma-separated-values-text',
        });
      } else {
        throw new Error('この端末では共有機能が利用できません');
      }
    },
    onSuccess: () => {
      onSuccessMessage?.('CSVのエクスポートが完了しました。');
    },
    onError: (error) => {
      Alert.alert('エラー', 'CSVのエクスポートに失敗しました。\n' + error.message);
    }
  });
}

type AlarmSyncEntry = {
  itemId: string;
  name: string;
  alarmAt: string | null;
  alarmMessage: string;
  oldNotificationId: string | null;
};

type ImportCsvResult = {
  canceled: boolean;
  failedAlarmCount: number;
};

export function useImportCsv(onSuccessMessage?: (message: string) => void) {
  const queryClient = useQueryClient();

  return useMutation<ImportCsvResult, Error>({
    mutationFn: async () => {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['text/csv', 'application/csv', 'text/comma-separated-values', '*/*'],
        copyToCacheDirectory: true,
      });

      if (result.canceled || !result.assets || result.assets.length === 0) {
        return { canceled: true, failedAlarmCount: 0 };
      }

      const fileUri = result.assets[0].uri;
      const importedFile = new File(fileUri);
      const csvString = await importedFile.text();

      const parsed = Papa.parse<any>(csvString, { header: true, skipEmptyLines: true });
      if (parsed.errors.length > 0) {
        throw new Error('CSVの解析に失敗しました。');
      }

      const importedItems = parsed.data;
      if (!importedItems || importedItems.length === 0) {
        throw new Error('CSVファイルにデータがありません。');
      }

      const alarmSyncMap = db.transaction((tx) => {
        const existingLocations = tx.select().from(locations).all();
        const existingCategories = tx.select().from(categories).all();
        const existingFolders = tx.select().from(folders).all();

        const locationMap = new Map(existingLocations.map(l => [l.name, l.id]));
        const categoryMap = new Map(existingCategories.map(c => [c.name, c.id]));
        const currentFolders = [...existingFolders];
        const syncMap = new Map<string, AlarmSyncEntry>();

        const getOrCreateFolder = (pathStr: string | undefined): string | null => {
          if (!pathStr || pathStr.trim() === '') return null;
          const parts = pathStr.split('/').map(p => p.trim()).filter(p => p.length > 0);
          if (parts.length === 0) return null;

          let currentParentId: string | null = null;
          for (const part of parts) {
            let folder = currentFolders.find(f => f.name === part && f.parent_id === currentParentId);
            if (!folder) {
              const newId = Crypto.randomUUID();
              const newFolder: { id: string; name: string; parent_id: string | null; created_at: string } = {
                id: newId,
                name: part,
                parent_id: currentParentId,
                created_at: new Date().toISOString(),
              };
              tx.insert(folders).values(newFolder).run();
              currentFolders.push(newFolder);
              folder = newFolder;
            }
            currentParentId = folder.id;
          }
          return currentParentId;
        };

        for (const row of importedItems) {
          let locationId: string | null = null;
          if (row['場所']) {
            const existingLocationId = locationMap.get(row['場所']);
            if (existingLocationId) {
              locationId = existingLocationId;
            } else {
              const newId = Crypto.randomUUID();
              tx.insert(locations).values({ id: newId, name: row['場所'] }).run();
              locationMap.set(row['場所'], newId);
              locationId = newId;
            }
          }

          let categoryId: string | null = null;
          if (row['カテゴリー']) {
            const existingCategoryId = categoryMap.get(row['カテゴリー']);
            if (existingCategoryId) {
              categoryId = existingCategoryId;
            } else {
              const newId = Crypto.randomUUID();
              tx.insert(categories).values({ id: newId, name: row['カテゴリー'] }).run();
              categoryMap.set(row['カテゴリー'], newId);
              categoryId = newId;
            }
          }

          const folderId = getOrCreateFolder(row['フォルダ']);
          const itemId = row['個別id'] || Crypto.randomUUID();
          const existingItem = tx.select().from(items).where(eq(items.id, itemId)).get();

          const parsedQuantity = parseInt(row['数量'], 10);
          const quantity = isNaN(parsedQuantity) ? 0 : parsedQuantity;

          const parsedMinQuantity = parseInt(row['最低数'], 10);
          const minQuantity = isNaN(parsedMinQuantity) ? 0 : parsedMinQuantity;

          const itemName = row['名前'] || '名称未設定';
          const hasSubtitleColumn = Object.prototype.hasOwnProperty.call(row, 'サブタイトル');
          const rawSubtitle =
            hasSubtitleColumn && typeof row['サブタイトル'] === 'string'
              ? row['サブタイトル'].trim()
              : '';
          const subtitle = hasSubtitleColumn
            ? (rawSubtitle || null)
            : (existingItem ? existingItem.subtitle : null);

          const alarmAt = parseCsvDate(row['アラーム']);
          const hasAlarmMessageColumn = Object.prototype.hasOwnProperty.call(row, 'アラームメッセージ');
          const rawAlarmMessage =
            hasAlarmMessageColumn && typeof row['アラームメッセージ'] === 'string'
              ? row['アラームメッセージ'].trim()
              : '';

          let alarmMessage: string | null = null;
          if (alarmAt) {
            if (hasAlarmMessageColumn) {
              alarmMessage = rawAlarmMessage || null;
            } else if (existingItem) {
              alarmMessage = existingItem.alarm_message;
            }
          }

          if (existingItem) {
            tx.update(items).set({
              name: itemName,
              subtitle: subtitle,
              quantity: quantity,
              min_quantity: minQuantity,
              location_id: locationId,
              category_id: categoryId,
              folder_id: folderId,
              memo: row['メモ'] || null,
              updated_at: parseCsvDate(row['更新日時']) || new Date().toISOString(),
              alarm_at: alarmAt,
              alarm_message: alarmMessage,
              notification_id: null,
              barcode: row['バーコード番号'] || null,
              // image_uriは既存の値を保持するため更新しない
            }).where(eq(items.id, itemId)).run();
          } else {
            tx.insert(items).values({
              id: itemId,
              name: itemName,
              subtitle: subtitle,
              quantity: quantity,
              min_quantity: minQuantity,
              location_id: locationId,
              category_id: categoryId,
              folder_id: folderId,
              memo: row['メモ'] || null,
              updated_at: parseCsvDate(row['更新日時']) || new Date().toISOString(),
              alarm_at: alarmAt,
              alarm_message: alarmMessage,
              notification_id: null,
              barcode: row['バーコード番号'] || null,
              image_uri: null,
            }).run();
          }

          const prevSync = syncMap.get(itemId);
          const oldNotificationId = prevSync
            ? prevSync.oldNotificationId
            : (existingItem?.notification_id ?? null);

          syncMap.set(itemId, {
            itemId,
            name: itemName,
            alarmAt,
            alarmMessage: alarmMessage || '',
            oldNotificationId,
          });
        }

        return syncMap;
      });

      let failedAlarmCount = 0;
      for (const entry of alarmSyncMap.values()) {
        if (entry.oldNotificationId) {
          await cancelAlarm(entry.oldNotificationId);
        }
        if (entry.alarmAt && new Date(entry.alarmAt).getTime() > Date.now()) {
          try {
            const notificationId = await scheduleAlarm(
              new Date(entry.alarmAt),
              entry.alarmMessage,
              entry.name
            );
            db.update(items)
              .set({ notification_id: notificationId })
              .where(eq(items.id, entry.itemId))
              .run();
          } catch (e) {
            console.error('Failed to schedule alarm during CSV import:', e);
            failedAlarmCount++;
          }
        }
      }

      return { canceled: false, failedAlarmCount };
    },
    onSuccess: (result) => {
      if (result.canceled) return;
      queryClient.invalidateQueries({ queryKey: ['items'] });
      queryClient.invalidateQueries({ queryKey: ['item'] });
      queryClient.invalidateQueries({ queryKey: ['locations'] });
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      queryClient.invalidateQueries({ queryKey: ['folders'] });
      queryClient.invalidateQueries({ queryKey: ['folder'] });
      queryClient.invalidateQueries({ queryKey: ['logs'] });
      if (result.failedAlarmCount > 0) {
        onSuccessMessage?.(
          `CSVのインポートが完了しました（※${result.failedAlarmCount}件のアラーム通知の再登録に失敗しました）`
        );
      } else {
        onSuccessMessage?.('CSVのインポートが完了しました。');
      }
    },
    onError: (error) => {
      Alert.alert('エラー', 'CSVのインポートに失敗しました。\n' + error.message);
    }
  });
}
