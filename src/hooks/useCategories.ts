import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { db } from '../db/client';
import { categories } from '../db/schema';
import { eq } from 'drizzle-orm';
import * as Crypto from 'expo-crypto';
import { Alert } from 'react-native';

export function useCategories() {
  return useQuery({
    queryKey: ['categories'],
    queryFn: async () => await db.select().from(categories),
  });
}

export function useSaveCategory(onSuccessCallback?: () => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, name }: { id: string | null; name: string }) => {
      let finalId = id;
      if (id) {
        await db.update(categories).set({ name }).where(eq(categories.id, id));
      } else {
        finalId = Crypto.randomUUID();
        await db.insert(categories).values({ id: finalId, name });
      }
      return finalId;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      queryClient.invalidateQueries({ queryKey: ['items'] });
      queryClient.invalidateQueries({ queryKey: ['item'] });
      if (onSuccessCallback) onSuccessCallback();
    },
    onError: () => {
      Alert.alert('エラー', '保存に失敗しました');
    }
  });
}

export function useDeleteCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await db.delete(categories).where(eq(categories.id, id));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      queryClient.invalidateQueries({ queryKey: ['items'] });
      queryClient.invalidateQueries({ queryKey: ['item'] });
    },
    onError: () => {
      Alert.alert('エラー', '削除に失敗しました');
    }
  });
}
