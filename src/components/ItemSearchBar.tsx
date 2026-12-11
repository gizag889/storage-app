import React from 'react';
import { View, StyleSheet, ActivityIndicator } from 'react-native';
import { Searchbar, useTheme } from 'react-native-paper';

export type ItemSearchBarProps = {
  value: string;
  onChangeText: (text: string) => void;
  hideInput?: boolean;
  isFetching?: boolean;
  isPending?: boolean;
  placeholder?: string;
};

export function ItemSearchBar({
  value,
  onChangeText,
  hideInput = false,
  isFetching = false,
  isPending = false,
  placeholder = "アイテム名、サブタイトル、場所、カテゴリー、バーコードで検索",
}: ItemSearchBarProps) {
  const theme = useTheme();

  return (
    <View style={styles.header}>
      {hideInput ? (
        <View style={[styles.searchbar, styles.placeholderView]} />
      ) : (
        <Searchbar
          placeholder={placeholder}
          onChangeText={onChangeText}
          value={value}
          style={styles.searchbar}
        />
      )}
      {isFetching && !isPending && (
        <ActivityIndicator 
          size="small" 
          color={theme.colors.primary} 
          style={styles.fetchingIndicator} 
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    padding: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    position: 'relative',
  },
  searchbar: {
    elevation: 0,
    backgroundColor: '#f0f0f0',
  },
  placeholderView: {
    height: 56,
    backgroundColor: '#f0f0f0',
    borderRadius: 28,
  },
  fetchingIndicator: {
    position: 'absolute',
    right: 28,
    top: 28,
  },
});
