import React from 'react';
import { View, StyleSheet, FlatList, ActivityIndicator, RefreshControl } from 'react-native';
import { Text, useTheme } from 'react-native-paper';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { FolderRow } from './FolderRow';
import { ItemRow } from './ItemRow';
import { Folder, ItemWithRelations, ItemDisplayMode } from '../types';

export type ListItem = { type: 'folder'; data: Folder } | { type: 'item'; data: ItemWithRelations };

export type FolderItemListProps = {
  data: ListItem[];
  isPending: boolean;
  isFetching: boolean;
  isError: boolean;
  displayMode: ItemDisplayMode;
  onRefresh: () => void;
  onFolderDelete: (folder: { id: string; name: string }) => Promise<void>;
  onItemDelete: (item: { id: string; name: string }) => Promise<void>;
  onQuantityChange: (item: ItemWithRelations, newQuantity: number) => void;
  emptyMessage?: string;
};

export function FolderItemList({
  data,
  isPending,
  isFetching,
  isError,
  displayMode,
  onRefresh,
  onFolderDelete,
  onItemDelete,
  onQuantityChange,
  emptyMessage,
}: FolderItemListProps) {
  const theme = useTheme();

  const handleRefresh = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    onRefresh();
  };

  if (isPending) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  if (isError) {
    return (
      <View style={styles.center}>
        <Text style={{ color: 'red' }}>データの読み込みに失敗しました</Text>
      </View>
    );
  }

  return (
    <FlatList
      data={data}
      keyExtractor={(item) => `${item.type}-${item.data.id}`}
      contentContainerStyle={
        data.length === 0 && emptyMessage ? styles.emptyContainer : { paddingBottom: 80 }
      }
      ListEmptyComponent={
        emptyMessage ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>{emptyMessage}</Text>
          </View>
        ) : null
      }
      scrollEventThrottle={16}
      refreshControl={
        <RefreshControl
          refreshing={isFetching}
          onRefresh={handleRefresh}
          colors={[theme.colors.primary]}
          tintColor={theme.colors.primary}
        />
      }
      renderItem={({ item }) => {
        if (item.type === 'folder') {
          return (
            <FolderRow
              folder={item.data}
              onPress={() => router.push(`/folder/${item.data.id}`)}
              onDelete={onFolderDelete}
            />
          );
        } else {
          return (
            <ItemRow
              item={item.data}
              displayMode={displayMode}
              onPress={() => router.push(`/item/${item.data.id}`)}
              onDelete={onItemDelete}
              handleQuantityChange={onQuantityChange}
            />
          );
        }
      }}
    />
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyContainer: { flexGrow: 1, paddingBottom: 80 },
  emptyBox: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 },
  emptyText: { color: '#666', fontSize: 15, textAlign: 'center' },
});
