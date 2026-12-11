export type ItemFormData = {
  name: string;
  subtitle: string;
  quantity: number;
  minQuantity: number;
  memo: string;
  locationId: string | null;
  categoryId: string | null;
  folderId: string | null;
  alarmAt: Date | null;
  alarmMessage: string;
  barcode: string | null;
  imageUri: string | null;
};

export type ItemWithRelations = {
  id: string;
  name: string;
  subtitle: string | null;
  quantity: number;
  minQuantity: number;
  locationName: string | null;
  categoryName: string | null;
  folderId: string | null;
  folderName: string | null;
  memo: string | null;
  updatedAt: string;
  alarmAt: string | null;
  barcode: string | null;
  imageUri: string | null;
};

export type ItemSortOption = 'updated_desc' | 'name_asc' | 'quantity_asc';

export type ItemDisplayMode = 'minimal' | 'compact' | 'detailed';

export type Folder = {
  id: string;
  name: string;
  parentId: string | null;
  createdAt: string;
};
