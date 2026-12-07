import React, { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { Chip, Menu, useTheme } from 'react-native-paper';
import * as Haptics from 'expo-haptics';
import { ItemSortOption } from '../types';

export type ItemFilterBarProps = {
  sortBy: ItemSortOption;
  onChangeSortBy: (sort: ItemSortOption) => void;
  onlyLowStock: boolean;
  onToggleLowStock: () => void;
};

const SORT_OPTIONS: { value: ItemSortOption; label: string }[] = [
  { value: 'updated_desc', label: '更新日時順' },
  { value: 'name_asc', label: '名前順' },
  { value: 'quantity_asc', label: '数量が少ない順' },
];

export function ItemFilterBar({
  sortBy,
  onChangeSortBy,
  onlyLowStock,
  onToggleLowStock,
}: ItemFilterBarProps) {
  const theme = useTheme();
  const [menuVisible, setMenuVisible] = useState(false);

  const currentSortLabel =
    SORT_OPTIONS.find((opt) => opt.value === sortBy)?.label || '更新日時順';

  const handleToggleLowStock = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    onToggleLowStock();
  };

  const handleSelectSort = (option: ItemSortOption) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setMenuVisible(false);
    onChangeSortBy(option);
  };

  return (
    <View style={styles.container}>
      <Chip
        compact
        selected={onlyLowStock}
        showSelectedCheck={false}
        icon={onlyLowStock ? 'alert-circle' : 'alert-circle-outline'}
        onPress={handleToggleLowStock}
        style={[
          styles.chip,
          onlyLowStock
            ? { backgroundColor: theme.colors.errorContainer }
            : styles.defaultChip,
        ]}
        textStyle={
          onlyLowStock ? { color: theme.colors.onErrorContainer } : undefined
        }
      >
        在庫不足のみ
      </Chip>

      <Menu
        visible={menuVisible}
        onDismiss={() => setMenuVisible(false)}
        anchor={
          <Chip
            compact
            icon="sort"
            onPress={() => setMenuVisible(true)}
            style={[styles.chip, styles.defaultChip]}
          >
            {currentSortLabel}
          </Chip>
        }
      >
        {SORT_OPTIONS.map((option) => (
          <Menu.Item
            key={option.value}
            title={option.label}
            leadingIcon={sortBy === option.value ? 'check' : undefined}
            onPress={() => handleSelectSort(option.value)}
          />
        ))}
      </Menu>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  chip: {
    height: 32,
  },
  defaultChip: {
    backgroundColor: '#f0f2f5',
  },
});
