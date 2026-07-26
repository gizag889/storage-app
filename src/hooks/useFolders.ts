import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { db } from '../db/client';
import { folders } from '../db/schema';
import { eq, isNull } from 'drizzle-orm';
import * as Crypto from 'expo-crypto';
import { Folder } from '../types';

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
    },
  });
}

export function useDeleteFolder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await db.delete(folders).where(eq(folders.id, id));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['folders'] });
    },
  });
}
