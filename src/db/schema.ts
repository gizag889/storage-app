import { sqliteTable, text, integer, AnySQLiteColumn, index } from 'drizzle-orm/sqlite-core';

export const locations = sqliteTable('locations', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
});

export const categories = sqliteTable('categories', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
});

export const folders = sqliteTable(
  'folders',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    parent_id: text('parent_id').references((): AnySQLiteColumn => folders.id, { onDelete: 'cascade' }),
    created_at: text('created_at').notNull(),
  },
  (table) => [index('folders_parent_id_idx').on(table.parent_id)]
);

export const items = sqliteTable(
  'items',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    subtitle: text('subtitle'),
    quantity: integer('quantity').notNull().default(0),
    min_quantity: integer('min_quantity').notNull().default(0),
    location_id: text('location_id').references(() => locations.id, { onDelete: 'set null' }),
    category_id: text('category_id').references(() => categories.id, { onDelete: 'set null' }),
    folder_id: text('folder_id').references(() => folders.id, { onDelete: 'cascade' }),
    memo: text('memo'),
    updated_at: text('updated_at').notNull(),
    alarm_at: text('alarm_at'),
    alarm_message: text('alarm_message'),
    notification_id: text('notification_id'),
    image_uri: text('image_uri'),
    barcode: text('barcode'),
  },
  (table) => [
    index('items_folder_id_idx').on(table.folder_id),
    index('items_barcode_idx').on(table.barcode),
    index('items_location_id_idx').on(table.location_id),
    index('items_category_id_idx').on(table.category_id),
    index('items_alarm_at_idx').on(table.alarm_at),
  ]
);

export const logs = sqliteTable(
  'logs',
  {
    id: text('id').primaryKey(),
    item_id: text('item_id').references(() => items.id, { onDelete: 'cascade' }),
    log_type: text('log_type').notNull(),
    message: text('message').notNull(),
    created_at: text('created_at').notNull(),
  },
  (table) => [
    index('logs_item_id_idx').on(table.item_id),
    index('logs_created_at_idx').on(table.created_at),
  ]
);
