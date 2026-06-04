import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { db } from '../db/client';
import { items, locations, categories, logs, folders } from '../db/schema';
import { eq, isNull } from 'drizzle-orm';
import * as Crypto from 'expo-crypto';
import { scheduleAlarm, cancelAlarm } from '../utils/notification';
import { ItemFormData, ItemWithRelations } from '../types';

// すべてのアイテムをRelation付きで取得
export function useItems(searchQuery?: string, folderId: string | null | undefined = undefined) {
  return useQuery({
    queryKey: ['items', folderId],
    queryFn: async () => {
      const baseQuery = db.select({
        id: items.id,
        name: items.name,
        quantity: items.quantity,
        minQuantity: items.min_quantity,
        locationName: locations.name,
        categoryName: categories.name,
        folderId: items.folder_id,
        folderName: folders.name,
        memo: items.memo,
        updatedAt: items.updated_at,
        alarmAt: items.alarm_at,
        barcode: items.barcode,
        imageUri: items.image_uri,
      }).from(items)
        .leftJoin(locations, eq(items.location_id, locations.id))
        .leftJoin(categories, eq(items.category_id, categories.id))
        .leftJoin(folders, eq(items.folder_id, folders.id));

      if (!searchQuery && folderId !== undefined) {
        if (folderId === null) {
          return await baseQuery.where(isNull(items.folder_id));
        } else {
          return await baseQuery.where(eq(items.folder_id, folderId));
        }
      }

      return await baseQuery;
    },
    select: (result) => {
      if (!searchQuery) return result;
      return result.filter(item => 
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
        (item.locationName && item.locationName.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (item.categoryName && item.categoryName.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (item.folderName && item.folderName.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (item.barcode && item.barcode.includes(searchQuery))
      );
    }
  });
}

// バーコードでアイテムをRelation付きで取得
export function useItemsByBarcode(barcode: string) {
  return useQuery({
    queryKey: ['items', 'barcode', barcode],
    queryFn: async () => {
      if (!barcode) return [];
      
      const query = db.select({
        id: items.id,
        name: items.name,
        quantity: items.quantity,
        minQuantity: items.min_quantity,
        locationName: locations.name,
        categoryName: categories.name,
        folderId: items.folder_id,
        folderName: folders.name,
        memo: items.memo,
        updatedAt: items.updated_at,
        alarmAt: items.alarm_at,
        barcode: items.barcode,
        imageUri: items.image_uri,
      }).from(items)
        .leftJoin(locations, eq(items.location_id, locations.id))
        .leftJoin(categories, eq(items.category_id, categories.id))
        .leftJoin(folders, eq(items.folder_id, folders.id))
        .where(eq(items.barcode, barcode));

      return await query;
    },
  });
}

// 特定のアイテムを取得
export function useItem(id: string) {
  return useQuery({
    queryKey: ['item', id],
    queryFn: async () => {
      const result = await db.select().from(items).where(eq(items.id, id));
      if (result.length === 0) {
        throw new Error('Item not found');
      }
      return result[0];
    },
  });
}

// アイテムの追加
export function useAddItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: ItemFormData) => {
      let notificationId: string | null = null;
      if (data.alarmAt) {
        notificationId = await scheduleAlarm(data.alarmAt, data.alarmMessage, data.name);
      }

      const newItemId = Crypto.randomUUID();
      await db.insert(items).values({
        id: newItemId,
        name: data.name,
        quantity: data.quantity,  
        min_quantity: data.minQuantity,
        location_id: data.locationId,
        category_id: data.categoryId,
        folder_id: data.folderId,
        memo: data.memo,
        barcode: data.barcode,
        updated_at: new Date().toISOString(),
        alarm_at: data.alarmAt ? data.alarmAt.toISOString() : null,
        alarm_message: data.alarmMessage.trim() || null,
        notification_id: notificationId,
        image_uri: data.imageUri,
      });

      await db.insert(logs).values({
        id: Crypto.randomUUID(),
        item_id: newItemId,
        log_type: 'create',
        message: 'アイテムを登録しました',
        created_at: new Date().toISOString(),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['items'] });
      queryClient.invalidateQueries({ queryKey: ['logs'] });
    },
  });
}

// アイテムの更新
export function useUpdateItem(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: ItemFormData) => {
      const results = await db.select().from(items).where(eq(items.id, id));
      const currentItem = results[0];
      
      let newNotificationId = currentItem?.notification_id || null;
      
      if (currentItem?.notification_id) {
        await cancelAlarm(currentItem.notification_id);
        newNotificationId = null;
      }
      
      if (data.alarmAt) {
        newNotificationId = await scheduleAlarm(data.alarmAt, data.alarmMessage, data.name);
      }
      
      const now = new Date().toISOString();
      await db.update(items).set({
        name: data.name,
        quantity: data.quantity,
        min_quantity: data.minQuantity,
        location_id: data.locationId,
        category_id: data.categoryId,
        folder_id: data.folderId,
        memo: data.memo,
        barcode: data.barcode,
        updated_at: now,
        alarm_at: data.alarmAt ? data.alarmAt.toISOString() : null,
        alarm_message: data.alarmMessage.trim() || null,
        notification_id: newNotificationId,
        image_uri: data.imageUri,
      }).where(eq(items.id, id));

      if (currentItem) {
        if (currentItem.quantity !== data.quantity) {
          await db.insert(logs).values({
            id: Crypto.randomUUID(),
            item_id: id,
            log_type: 'update',
            message: `数量が更新されました: ${currentItem.quantity} → ${data.quantity}`,
            created_at: now,
          });
        } else {
          await db.insert(logs).values({
            id: Crypto.randomUUID(),
            item_id: id,
            log_type: 'update',
            message: 'アイテム情報が更新されました',
            created_at: now,
          });
        }

        if (currentItem.quantity >= currentItem.min_quantity && data.quantity < data.minQuantity) {
          await db.insert(logs).values({
            id: Crypto.randomUUID(),
            item_id: id,
            log_type: 'low_stock',
            message: `${data.name} の在庫が最低数（${data.minQuantity}）を下回りました。現在数: ${data.quantity}`,
            created_at: now,
          });
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['items'] });
      queryClient.invalidateQueries({ queryKey: ['item', id] });
      queryClient.invalidateQueries({ queryKey: ['logs', 'item', id] });
      queryClient.invalidateQueries({ queryKey: ['logs'] });
    },
  });
}

// アイテムの削除
export function useDeleteItem(id: string, currentNotificationId?: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      let notificationId = currentNotificationId;
      if (notificationId === undefined) {
        const results = await db.select().from(items).where(eq(items.id, id));
        notificationId = results[0]?.notification_id;
      }
      if (notificationId) {
        await cancelAlarm(notificationId);
      }
      await db.delete(items).where(eq(items.id, id));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['items'] });
      queryClient.invalidateQueries({ queryKey: ['logs'] });
    },
  });
}

// アイテムの削除（汎用）
export function useDeleteItemGeneral() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, notificationId }: { id: string; notificationId?: string | null }) => {
      let finalNotificationId = notificationId;
      if (finalNotificationId === undefined) {
        const results = await db.select().from(items).where(eq(items.id, id));
        finalNotificationId = results[0]?.notification_id;
      }
      if (finalNotificationId) {
        await cancelAlarm(finalNotificationId);
      }
      await db.delete(items).where(eq(items.id, id));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['items'] });
      queryClient.invalidateQueries({ queryKey: ['logs'] });
    },
  });
}

// アイテム数量の更新（楽観的更新付き）
export function useUpdateItemQuantity() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ item, newQuantity }: { item: ItemWithRelations; newQuantity: number }) => {
      const now = new Date().toISOString();
      await db.update(items)
        .set({ 
          quantity: newQuantity, 
          updated_at: now
        })
        .where(eq(items.id, item.id));

      await db.insert(logs).values({
        id: Crypto.randomUUID(),
        item_id: item.id,
        log_type: 'update',
        message: `数量が更新されました: ${item.quantity} → ${newQuantity}`,
        created_at: now,
      });

      if (item.quantity >= item.minQuantity && newQuantity < item.minQuantity) {
        await db.insert(logs).values({
          id: Crypto.randomUUID(),
          item_id: item.id,
          log_type: 'low_stock',
          message: `${item.name} の在庫が最低数（${item.minQuantity}）を下回りました。現在数: ${newQuantity}`,
          created_at: now,
        });
      }
    },
    onMutate: async ({ item, newQuantity }) => {
      await queryClient.cancelQueries({ queryKey: ['items'] });
      const previousItems = queryClient.getQueryData<ItemWithRelations[]>(['items']);
      
      if (previousItems) {
        queryClient.setQueryData<ItemWithRelations[]>(['items'], old => 
          old ? old.map(i => i.id === item.id ? { ...i, quantity: newQuantity } : i) : []
        );
      }
      return { previousItems };
    },
    onError: (err, newTodo, context) => {
      if (context?.previousItems) {
        queryClient.setQueryData(['items'], context.previousItems);
      }
    },
    onSettled: (data, error, variables) => {
      queryClient.invalidateQueries({ queryKey: ['items'] });
      queryClient.invalidateQueries({ queryKey: ['logs'] });
      if (variables?.item?.id) {
        queryClient.invalidateQueries({ queryKey: ['logs', 'item', variables.item.id] });
      }
    },
  });
}

// アイテムのフォルダ移動
export function useMoveItemToFolder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ itemId, newFolderId }: { itemId: string; newFolderId: string | null }) => {
      const now = new Date().toISOString();
      await db.update(items)
        .set({ 
          folder_id: newFolderId,
          updated_at: now 
        })
        .where(eq(items.id, itemId));
        
      await db.insert(logs).values({
        id: Crypto.randomUUID(),
        item_id: itemId,
        log_type: 'update',
        message: newFolderId === null ? 'ルートフォルダに移動されました' : '別のフォルダに移動されました',
        created_at: now,
      });
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['items'] });
      queryClient.invalidateQueries({ queryKey: ['folders'] });
      queryClient.invalidateQueries({ queryKey: ['logs'] });
      if (variables?.itemId) {
        queryClient.invalidateQueries({ queryKey: ['logs', 'item', variables.itemId] });
      }
    },
  });
}
