import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { db } from '../db/client';
import { eq, isNull, inArray } from 'drizzle-orm';
import * as Crypto from 'expo-crypto';
import { Folder } from '../types';
import { folders, items } from '../db/schema';
import { cancelAlarm } from '../utils/notification';
import { deleteImageIfUnused } from './useItems';

export function useAllFolders() {
  return useQuery({
    queryKey: ['folders', 'all'],
    queryFn: async () => {
      const results = await db.select().from(folders);
      return results.map((row) => ({
        id: row.id,
        name: row.name,
        parentId: row.parent_id,
        createdAt: row.created_at,
      } as Folder));
    },
  });
}

export function useFolders(parentId: string | null = null) {
  return useQuery({
    queryKey: ['folders', parentId],
    queryFn: async () => {
      let results;
      if (parentId) {
        results = await db.select().from(folders).where(eq(folders.parent_id, parentId));
      } else {
        results = await db.select().from(folders).where(isNull(folders.parent_id));
      }
      return results.map((row) => ({
        id: row.id,
        name: row.name,
        parentId: row.parent_id,
        createdAt: row.created_at,
      } as Folder));
    },
  });
}

export function useFolder(id: string | null) {
  return useQuery({
    queryKey: ['folder', id],
    queryFn: async () => {
      if (!id) return null;
      const results = await db.select().from(folders).where(eq(folders.id, id));
      if (results.length === 0) throw new Error('Folder not found');
      const row = results[0];
      return {
        id: row.id,
        name: row.name,
        parentId: row.parent_id,
        createdAt: row.created_at,
      } as Folder;
    },
    enabled: !!id,
  });
}

export function useAddFolder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: { name: string; parentId: string | null }) => {
      await db.insert(folders).values({
        id: Crypto.randomUUID(),
        name: data.name,
        parent_id: data.parentId,
        created_at: new Date().toISOString(),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['folders'] });
    },
  });
}

export function useUpdateFolder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, name }: { id: string; name: string }) => {
      await db.update(folders).set({ name }).where(eq(folders.id, id));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['folders'] });
      queryClient.invalidateQueries({ queryKey: ['folder'] });
      queryClient.invalidateQueries({ queryKey: ['items'] });
    },
  });
}

function collectDescendantFolderIds(
  rootId: string,
  allFolders: { id: string; parent_id: string | null }[]
): string[] {
  const childrenByParent = new Map<string, string[]>();
  for (const folder of allFolders) {
    if (!folder.parent_id) continue;
    const list = childrenByParent.get(folder.parent_id);
    if (list) {
      list.push(folder.id);
    } else {
      childrenByParent.set(folder.parent_id, [folder.id]);
    }
  }

  const visited = new Set<string>([rootId]);
  const queue: string[] = [rootId];

  while (queue.length > 0) {
    const currentId = queue.shift()!;
    const children = childrenByParent.get(currentId) || [];
    for (const childId of children) {
      if (!visited.has(childId)) {
        visited.add(childId);
        queue.push(childId);
      }
    }
  }

  return Array.from(visited);
}

export function useDeleteFolder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const allFolders = db
        .select({ id: folders.id, parent_id: folders.parent_id })
        .from(folders)
        .all();
      const folderIdsToDelete = collectDescendantFolderIds(id, allFolders);

      const itemsToClean = db
        .select({ notification_id: items.notification_id, image_uri: items.image_uri })
        .from(items)
        .where(
          inArray(items.folder_id, folderIdsToDelete)
        )
        .all();

      for (const row of itemsToClean) {
        if (row.notification_id) {
          try {
            await cancelAlarm(row.notification_id);
          } catch (e) {
            console.error('Failed to cancel alarm during folder delete:', e);
          }
        }
      }

      db.transaction((tx) => {
        tx.delete(items).where(inArray(items.folder_id, folderIdsToDelete)).run();
        tx.delete(folders).where(inArray(folders.id, folderIdsToDelete)).run();
      });

      const candidateImageUris = new Set<string>();
      for (const row of itemsToClean) {
        if (row.image_uri) {
          candidateImageUris.add(row.image_uri);
        }
      }
      for (const imageUri of candidateImageUris) {
        deleteImageIfUnused(imageUri);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['folders'] });
      queryClient.invalidateQueries({ queryKey: ['folder'] });
      queryClient.invalidateQueries({ queryKey: ['items'] });
      queryClient.invalidateQueries({ queryKey: ['logs'] });
    },
  });
}
