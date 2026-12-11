import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Alert } from 'react-native';
import { Snackbar } from 'react-native-paper';
import { QuickScanModal } from './QuickScanModal';
import * as Haptics from 'expo-haptics';
import { ItemWithRelations, ItemSortOption, ItemDisplayMode } from '../types';
import { useItems, useUpdateItemQuantity, useDeleteItem } from '../hooks/useItems';
import { useFolder } from '../hooks/useFolders';
import { useFolderOperations } from '../hooks/useFolderOperations';
import { useQuickScan } from '../hooks/useQuickScan';
import { FolderBreadcrumbs } from './FolderBreadcrumbs';
import { ItemSearchBar } from './ItemSearchBar';
import { ItemFilterBar } from './ItemFilterBar';
import { FolderHeader } from './FolderHeader';
import { FolderItemList, ListItem } from './FolderItemList';
import { AddFolderDialog } from './AddFolderDialog';
import { FolderFabMenu } from './FolderFabMenu';

export type FolderViewProps = {
  folderId: string | null;
  initialSearchQuery?: string;
  onItemDeleteCallback?: () => void;
};

export function FolderView({ folderId, initialSearchQuery = '', onItemDeleteCallback }: FolderViewProps) {
  const [searchQuery, setSearchQuery] = useState(initialSearchQuery);
  
  useEffect(() => {
    if (initialSearchQuery) {
      setSearchQuery(initialSearchQuery);
    }
  }, [initialSearchQuery]);

  const [fabOpen, setFabOpen] = useState(false);
  const [displayMode, setDisplayMode] = useState<ItemDisplayMode>('compact');
  const [sortBy, setSortBy] = useState<ItemSortOption>('updated_desc');
  const [onlyLowStock, setOnlyLowStock] = useState(false);

  const { data: currentFolder } = useFolder(folderId);

  const showToast = (msg: string) => {
    setSnackbarMessage(msg);
    setSnackbarVisible(true);
  };

  // Folders logic
  const {
    folders,
    isFoldersPending,
    isFoldersFetching,
    refetchFolders,
    isAddFolderVisible,
    setIsAddFolderVisible,
    newFolderNameRef,
    folderInputRef,
    handleFolderDelete,
    handleAddFolder,
    isAddingFolder,
  } = useFolderOperations(folderId, showToast);

  // Items logic
  const isGlobalFilter = Boolean(searchQuery || onlyLowStock);
  const { data: items, isPending: isItemsPending, isError, isFetching: isItemsFetching, refetch: refetchItems } = useItems(
    searchQuery,
    isGlobalFilter ? undefined : folderId,
    { sortBy, onlyLowStock }
  );
  const mutation = useUpdateItemQuantity();
  const deleteMutation = useDeleteItem();

  const isPending = isFoldersPending || isItemsPending;
  const isFetching = isFoldersFetching || isItemsFetching;

  const refetchAll = () => {
    refetchFolders();
    refetchItems();
  };

  const {
    quickScanVisible,
    setQuickScanVisible,
    snackbarVisible,
    setSnackbarVisible,
    snackbarMessage,
    setSnackbarMessage,
    handleQuickScan,
  } = useQuickScan(folderId);

  const handleQuantityChange = (item: ItemWithRelations, newQuantity: number) => {
    mutation.mutate({ item, newQuantity });
  };

  const handleLongPressDelete = async (item: { id: string; name: string }) => {
    if (onItemDeleteCallback) {
      onItemDeleteCallback();
    }
    try {
      await deleteMutation.mutateAsync({ id: item.id });
      setSnackbarMessage(`「${item.name}」を削除しました。`);
      setSnackbarVisible(true);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } catch (error) {
      Alert.alert('エラー', 'アイテムの削除に失敗しました。');
      throw error;
    }
  };

  const listData: ListItem[] = [
    ...(isGlobalFilter ? [] : (folders || []).map(f => ({ type: 'folder' as const, data: f }))),
    ...(items || []).map(i => ({ type: 'item' as const, data: i }))
  ];

  const emptyMessage = searchQuery
    ? '一致するアイテムが見つかりません'
    : onlyLowStock
      ? '在庫不足のアイテムはありません'
      : undefined;

  const handleCycleDisplayMode = () => {
    const nextModeMap: Record<ItemDisplayMode, ItemDisplayMode> = {
      compact: 'detailed',
      detailed: 'minimal',
      minimal: 'compact',
    };
    const labelMap: Record<ItemDisplayMode, string> = {
      detailed: '詳細表示に切り替えました',
      minimal: '最小表示に切り替えました',
      compact: '簡易表示に切り替えました',
    };
    const nextMode = nextModeMap[displayMode];
    setDisplayMode(nextMode);
    showToast(labelMap[nextMode]);
  };

  return (
    <View style={styles.container}>
      <FolderHeader
        folderId={folderId}
        folderName={currentFolder?.name}
        displayMode={displayMode}
        onCycleDisplayMode={handleCycleDisplayMode}
        onRefresh={refetchAll}
        isFetching={isFetching}
      />
      <FolderBreadcrumbs currentFolderId={folderId} />
      <ItemSearchBar
        value={searchQuery}
        onChangeText={setSearchQuery}
        hideInput={isAddFolderVisible || quickScanVisible}
        isFetching={isFetching}
        isPending={isPending}
      />
      <ItemFilterBar
        sortBy={sortBy}
        onChangeSortBy={setSortBy}
        onlyLowStock={onlyLowStock}
        onToggleLowStock={() => setOnlyLowStock((prev) => !prev)}
      />

      <FolderItemList
        data={listData}
        isPending={isPending}
        isFetching={isFetching}
        isError={isError}
        displayMode={displayMode}
        onRefresh={refetchAll}
        onFolderDelete={handleFolderDelete}
        onItemDelete={handleLongPressDelete}
        onQuantityChange={handleQuantityChange}
        emptyMessage={emptyMessage}
      />

      <AddFolderDialog
        visible={isAddFolderVisible}
        onDismiss={() => setIsAddFolderVisible(false)}
        onSubmit={handleAddFolder}
        isSubmitting={isAddingFolder}
        inputRef={folderInputRef}
        onChangeFolderName={(text) => {
          newFolderNameRef.current = text;
        }}
      />

      <FolderFabMenu
        open={fabOpen}
        onStateChange={setFabOpen}
        onAddFolder={() => setIsAddFolderVisible(true)}
        onQuickScan={() => setQuickScanVisible(true)}
        folderId={folderId}
      />
      
      <QuickScanModal
        visible={quickScanVisible}
        onDismiss={() => setQuickScanVisible(false)}
        onScan={handleQuickScan}
      />

      <Snackbar
        visible={snackbarVisible}
        onDismiss={() => setSnackbarVisible(false)}
        duration={3000}
        style={{ bottom: 80 }}
      >
        {snackbarMessage}
      </Snackbar>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8f9fa' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
});
