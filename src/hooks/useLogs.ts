import { useQuery } from '@tanstack/react-query';
import { db } from '../db/client';
import { logs, items } from '../db/schema';
import { desc, eq, ne, and } from 'drizzle-orm';

export function useLogs() {
  return useQuery({
    queryKey: ['logs'],
    queryFn: async () => {
      return await db.select({
        id: logs.id,
        log_type: logs.log_type,
        message: logs.message,
        created_at: logs.created_at,
        itemName: items.name,
      })
      .from(logs)
      .leftJoin(items, eq(logs.item_id, items.id))
      .where(and(ne(logs.log_type, 'create'), ne(logs.log_type, 'update')))
      .orderBy(desc(logs.created_at));
    },
  });
}

export function useItemLogs(itemId: string) {
  return useQuery({
    queryKey: ['logs', 'item', itemId],
    queryFn: async () => {
      if (!itemId) return [];
      return await db.select({
        id: logs.id,
        log_type: logs.log_type,
        message: logs.message,
        created_at: logs.created_at,
      })
      .from(logs)
      .where(eq(logs.item_id, itemId))
      .orderBy(desc(logs.created_at));
    },
  });
}
