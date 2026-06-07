import { useMutation, useQueryClient } from '@tanstack/react-query';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import Papa from 'papaparse';
import { db } from '../db/client';
import { items, locations, categories, folders } from '../db/schema';
import { eq } from 'drizzle-orm';
import * as Crypto from 'expo-crypto';
import { Alert } from 'react-native';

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

export function useExportCsv() {
  return useMutation({
    mutationFn: async () => {
      const itemsData = await db.select({
        id: items.id,
        name: items.name,
        quantity: items.quantity,
        minQuantity: items.min_quantity,
        locationName: locations.name,
        categoryName: categories.name,
        folderId: items.folder_id,
        memo: items.memo,
        updatedAt: items.updated_at,
        alarmAt: items.alarm_at,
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
        '数量': item.quantity,
        '最低数': item.minQuantity,
        '場所': item.locationName,
        'カテゴリー': item.categoryName,
        'フォルダ': buildFolderPath(item.folderId),
        'メモ': item.memo,
        '更新日時': formatCsvDate(item.updatedAt),
        'アラーム': formatCsvDate(item.alarmAt),
        'バーコード番号': item.barcode,
      }));

      const csvString = Papa.unparse(formattedItems);

      const fileUri = `${FileSystem.documentDirectory}items_export.csv`;
      await FileSystem.writeAsStringAsync(fileUri, csvString, {
        encoding: FileSystem.EncodingType.UTF8,
      });

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(fileUri, {
          mimeType: 'text/csv',
          dialogTitle: 'CSVデータを共有',
          UTI: 'public.comma-separated-values-text',
        });
      } else {
        throw new Error('この端末では共有機能が利用できません');
      }
    },
    onError: (error) => {
      Alert.alert('エラー', 'CSVのエクスポートに失敗しました。\n' + error.message);
    }
  });
}

export function useImportCsv() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['text/csv', 'application/csv', 'text/comma-separated-values', '*/*'],
        copyToCacheDirectory: true,
      });

      if (result.canceled || !result.assets || result.assets.length === 0) {
        return;
      }

      const fileUri = result.assets[0].uri;
      const csvString = await FileSystem.readAsStringAsync(fileUri, {
        encoding: FileSystem.EncodingType.UTF8,
      });

      const parsed = Papa.parse<any>(csvString, { header: true, skipEmptyLines: true });
      if (parsed.errors.length > 0) {
        throw new Error('CSVの解析に失敗しました。');
      }

      const importedItems = parsed.data;
      if (!importedItems || importedItems.length === 0) {
        throw new Error('CSVファイルにデータがありません。');
      }

      const existingLocations = await db.select().from(locations);
      const existingCategories = await db.select().from(categories);
      const existingFolders = await db.select().from(folders);

      const locationMap = new Map(existingLocations.map(l => [l.name, l.id]));
      const categoryMap = new Map(existingCategories.map(c => [c.name, c.id]));
      const currentFolders = [...existingFolders];

      const getOrCreateFolder = async (pathStr: string | undefined): Promise<string | null> => {
        if (!pathStr || pathStr.trim() === '') return null;
        const parts = pathStr.split('/').map(p => p.trim()).filter(p => p.length > 0);
        if (parts.length === 0) return null;

        let currentParentId: string | null = null;
        for (const part of parts) {
          // メモリ上にキャッシュされているフォルダリスト（currentFolders）の中から、**「名前が一致し、かつ親フォルダIDが currentParentId と一致するフォルダ」**が存在するか探します。
          let folder = currentFolders.find(f => f.name === part && f.parent_id === currentParentId);
          // 該当するフォルダが見つからなかった場合、その階層のフォルダを新規作成
          if (!folder) {
            const newId = Crypto.randomUUID();
            const newFolder: { id: string, name: string, parent_id: string | null, created_at: string } = { id: newId, name: part, parent_id: currentParentId, created_at: new Date().toISOString() };
            // データベース（folders テーブル）に新しいフォルダデータを登録します。この時、親フォルダのIDとして currentParentId を設定します。
            await db.insert(folders).values(newFolder);
            // メモリ上のリスト（currentFolders）にも追加します。これにより、同じインポート処理中に別のアイテムで同じフォルダパスが登場した際、データベースへの二重登録を防ぐ（キャッシュから見つけられる）ことができます。
            currentFolders.push(newFolder);
            folder = newFolder;
          }
          currentParentId = folder!.id;
        }
        return currentParentId;
      };

      for (const row of importedItems) {
        let locationId = null;
        if (row['場所']) {
          if (locationMap.has(row['場所'])) {
            locationId = locationMap.get(row['場所']);
          } else {
            const newId = Crypto.randomUUID();
            await db.insert(locations).values({ id: newId, name: row['場所'] });
            locationMap.set(row['場所'], newId);
            locationId = newId;
          }
        }

        let categoryId = null;
        if (row['カテゴリー']) {
          if (categoryMap.has(row['カテゴリー'])) {
            categoryId = categoryMap.get(row['カテゴリー']);
          } else {
            const newId = Crypto.randomUUID();
            await db.insert(categories).values({ id: newId, name: row['カテゴリー'] });
            categoryMap.set(row['カテゴリー'], newId);
            categoryId = newId;
          }
        }

        const folderId = await getOrCreateFolder(row['フォルダ']);
        const itemId = row['個別id'] || Crypto.randomUUID();
        
        const existingItem = await db.select().from(items).where(eq(items.id, itemId));
        
        const parsedQuantity = parseInt(row['数量'], 10);
        const quantity = isNaN(parsedQuantity) ? 0 : parsedQuantity;
        
        const parsedMinQuantity = parseInt(row['最低数'], 10);
        const minQuantity = isNaN(parsedMinQuantity) ? 0 : parsedMinQuantity;

        if (existingItem.length > 0) {
          await db.update(items).set({
            name: row['名前'] || '名称未設定',
            quantity: quantity,
            min_quantity: minQuantity,
            location_id: locationId,
            category_id: categoryId,
            folder_id: folderId,
            memo: row['メモ'] || null,
            updated_at: parseCsvDate(row['更新日時']) || new Date().toISOString(),
            alarm_at: parseCsvDate(row['アラーム']),
            barcode: row['バーコード番号'] || null,
            // image_uriは既存の値を保持するため更新しない
          }).where(eq(items.id, itemId));
        } else {
          await db.insert(items).values({
            id: itemId,
            name: row['名前'] || '名称未設定',
            quantity: quantity,
            min_quantity: minQuantity,
            location_id: locationId,
            category_id: categoryId,
            folder_id: folderId,
            memo: row['メモ'] || null,
            updated_at: parseCsvDate(row['更新日時']) || new Date().toISOString(),
            alarm_at: parseCsvDate(row['アラーム']),
            alarm_message: null,
            notification_id: null,
            barcode: row['バーコード番号'] || null,
            image_uri: null,
          });
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['items'] });
      queryClient.invalidateQueries({ queryKey: ['locations'] });
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      queryClient.invalidateQueries({ queryKey: ['folders'] });
      Alert.alert('成功', 'CSVのインポートが完了しました。');
    },
    onError: (error) => {
      Alert.alert('エラー', 'CSVのインポートに失敗しました。\n' + error.message);
    }
  });
}
