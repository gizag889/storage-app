import React from 'react';
import { View, StyleSheet, FlatList, ActivityIndicator, RefreshControl } from 'react-native';
import { Text, useTheme } from 'react-native-paper';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { FolderRow } from './FolderRow';
import { ItemRow } from './ItemRow';
import { Folder, ItemWithRelations } from '../types';

export type ListItem = { type: 'folder'; data: Folder } | { type: 'item'; data: ItemWithRelations };

export type FolderItemListProps = {
  data: ListItem[];
  isPending: boolean;
  isFetching: boolean;
  isError: boolean;
  isDetailed: boolean;
  onRefresh: () => void;
  onFolderDelete: (folder: { id: string; name: string }) => Promise<void>;
  onItemDelete: (item: { id: string; name: string }) => Promise<void>;
  onQuantityChange: (item: ItemWithRelations, newQuantity: number) => void;
};

export function FolderItemList({
  data,
  isPending,
  isFetching,
  isError,
  isDetailed,
  onRefresh,
  onFolderDelete,
  onItemDelete,
  onQuantityChange,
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
      contentContainerStyle={{ paddingBottom: 80 }}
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
              isDetailed={isDetailed}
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
});
