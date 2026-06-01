import React, { useState } from 'react';
import { View, StyleSheet, FlatList, ActivityIndicator, RefreshControl, Alert } from 'react-native';
import { FAB, Searchbar, Text, useTheme, Snackbar, IconButton } from 'react-native-paper';
import { QuickScanModal } from '../src/components/QuickScanModal';
import * as Haptics from 'expo-haptics';
import { router, Stack } from 'expo-router';
import { ItemWithRelations } from '../src/types';
import { useItems, useUpdateItemQuantity, useDeleteItemGeneral } from '../src/hooks/useItems';
import { ItemRow } from '../src/components/ItemRow';
import { useQuickScan } from '../src/hooks/useQuickScan';

export default function HomeScreen() {
  const [searchQuery, setSearchQuery] = useState('');
  const theme = useTheme();
  const [fabOpen, setFabOpen] = useState(false);
  const [isDetailed, setIsDetailed] = useState(false);

  const { data, isPending, isError, isFetching, refetch } = useItems(searchQuery);
  const mutation = useUpdateItemQuantity();
  const deleteMutation = useDeleteItemGeneral();

  const {
    quickScanVisible,
    setQuickScanVisible,
    snackbarVisible,
    setSnackbarVisible,
    snackbarMessage,
    setSnackbarMessage,
    handleQuickScan,
  } = useQuickScan(data);

  const handleQuantityChange = (item: ItemWithRelations, newQuantity: number) => {
    mutation.mutate({ item, newQuantity });
  };

  const handleLongPressDelete = async (item: { id: string; name: string }) => {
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

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          headerRight: () => (
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <IconButton
                icon={isDetailed ? 'format-list-bulleted' : 'format-list-text'}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                  setIsDetailed(!isDetailed);
                }}
                accessibilityLabel={isDetailed ? "簡易表示に切り替え" : "詳細表示に切り替え"}
              />
              <IconButton
                icon="refresh"
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                  refetch();
                }}
                disabled={isFetching}
              />
            </View>
          ),
        }}
      />
      <View style={styles.header}>
        <Searchbar
          placeholder="アイテム名、場所、カテゴリー、バーコードで検索"
          onChangeText={setSearchQuery}
          value={searchQuery}
          style={styles.searchbar}
        />
        {isFetching && !isPending && (
          <ActivityIndicator 
            size="small" 
            color={theme.colors.primary} 
            style={styles.fetchingIndicator} 
          />
        )}
      </View>

      {isPending ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
        </View>
      ) : isError ? (
        <View style={styles.center}>
          <Text style={{ color: 'red' }}>データの読み込みに失敗しました</Text>
        </View>
      ) : (
        <FlatList
          data={data}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingBottom: 80 }}
          refreshControl={
            <RefreshControl
              refreshing={isFetching}
              onRefresh={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                refetch();
              }}
              colors={[theme.colors.primary]}
              tintColor={theme.colors.primary}
            />
          }
          renderItem={({ item }) => (
            <ItemRow
              item={item}
              isDetailed={isDetailed}
              onPress={() => router.push(`/item/${item.id}`)}
              onDelete={handleLongPressDelete}
              handleQuantityChange={handleQuantityChange}
            />
          )}
        />
      )}

      <FAB.Group
        open={fabOpen}
        visible
        icon={fabOpen ? 'close' : 'menu'}
        actions={[
          { icon: 'history', label: 'ログを確認', onPress: () => router.push('/log') },
          { icon: 'cog', label: '設定', onPress: () => router.push('/settings') },
          { icon: 'plus', label: 'アイテム追加', onPress: () => router.push('/item/add') },
          { icon: 'barcode-scan', label: 'クイックスキャン', onPress: () => setQuickScanVisible(true) },
        ]}
        onStateChange={({ open }) => setFabOpen(open)}
        onPress={() => {
          if (fabOpen) {
            // do something if the speed dial is open
          }
        }}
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
  header: { padding: 12, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#eee', position: 'relative' },
  searchbar: { elevation: 0, backgroundColor: '#f0f0f0' },
  fetchingIndicator: { position: 'absolute', right: 28, top: 28 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  fab: { position: 'absolute', margin: 16, right: 0, bottom: 0 },
});
