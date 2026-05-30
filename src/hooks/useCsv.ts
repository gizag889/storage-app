import { useMutation, useQueryClient } from '@tanstack/react-query';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import Papa from 'papaparse';
import { db } from '../db/client';
import { items, locations, categories } from '../db/schema';
import { eq } from 'drizzle-orm';
import * as Crypto from 'expo-crypto';
import { Alert } from 'react-native';

export function useExportCsv() {
  return useMutation({
    mutationFn: async () => {
      const allItems = await db.select({
        id: items.id,
        name: items.name,
        quantity: items.quantity,
        minQuantity: items.min_quantity,
        locationName: locations.name,
        categoryName: categories.name,
        memo: items.memo,
        updatedAt: items.updated_at,
        alarmAt: items.alarm_at,
        barcode: items.barcode,
        imageUri: items.image_uri,
      }).from(items)
        .leftJoin(locations, eq(items.location_id, locations.id))
        .leftJoin(categories, eq(items.category_id, categories.id));

      const csvString = Papa.unparse(allItems);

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

      const locationMap = new Map(existingLocations.map(l => [l.name, l.id]));
      const categoryMap = new Map(existingCategories.map(c => [c.name, c.id]));

      for (const row of importedItems) {
        let locationId = null;
        if (row.locationName) {
          if (locationMap.has(row.locationName)) {
            locationId = locationMap.get(row.locationName);
          } else {
            const newId = Crypto.randomUUID();
            await db.insert(locations).values({ id: newId, name: row.locationName });
            locationMap.set(row.locationName, newId);
            locationId = newId;
          }
        }

        let categoryId = null;
        if (row.categoryName) {
          if (categoryMap.has(row.categoryName)) {
            categoryId = categoryMap.get(row.categoryName);
          } else {
            const newId = Crypto.randomUUID();
            await db.insert(categories).values({ id: newId, name: row.categoryName });
            categoryMap.set(row.categoryName, newId);
            categoryId = newId;
          }
        }

        const itemId = row.id || Crypto.randomUUID();
        
        const existingItem = await db.select().from(items).where(eq(items.id, itemId));
        
        const parsedQuantity = parseInt(row.quantity, 10);
        const quantity = isNaN(parsedQuantity) ? 0 : parsedQuantity;
        
        const parsedMinQuantity = parseInt(row.minQuantity, 10);
        const minQuantity = isNaN(parsedMinQuantity) ? 0 : parsedMinQuantity;

        if (existingItem.length > 0) {
          await db.update(items).set({
            name: row.name || '名称未設定',
            quantity: quantity,
            min_quantity: minQuantity,
            location_id: locationId,
            category_id: categoryId,
            memo: row.memo || null,
            updated_at: row.updatedAt || new Date().toISOString(),
            alarm_at: row.alarmAt || null,
            barcode: row.barcode || null,
            image_uri: row.imageUri || null,
          }).where(eq(items.id, itemId));
        } else {
          await db.insert(items).values({
            id: itemId,
            name: row.name || '名称未設定',
            quantity: quantity,
            min_quantity: minQuantity,
            location_id: locationId,
            category_id: categoryId,
            memo: row.memo || null,
            updated_at: row.updatedAt || new Date().toISOString(),
            alarm_at: row.alarmAt || null,
            alarm_message: null,
            notification_id: null,
            barcode: row.barcode || null,
            image_uri: row.imageUri || null,
          });
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['items'] });
      queryClient.invalidateQueries({ queryKey: ['locations'] });
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      Alert.alert('成功', 'CSVのインポートが完了しました。');
    },
    onError: (error) => {
      Alert.alert('エラー', 'CSVのインポートに失敗しました。\n' + error.message);
    }
  });
}
