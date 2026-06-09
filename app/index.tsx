import React, { useState, useEffect, useRef } from 'react';
import { View, StyleSheet, FlatList, ActivityIndicator, RefreshControl, Alert, TextInput as RNTextInput, Keyboard } from 'react-native';
import { FAB, Searchbar, Text, useTheme, Snackbar, IconButton, Portal, Dialog, TextInput, Button } from 'react-native-paper';
import { QuickScanModal } from '../src/components/QuickScanModal';
import * as Haptics from 'expo-haptics';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { ItemWithRelations, Folder } from '../src/types';
import { useItems, useUpdateItemQuantity, useDeleteItemGeneral } from '../src/hooks/useItems';
import { useFolders, useAddFolder, useDeleteFolder } from '../src/hooks/useFolders';
import { ItemRow } from '../src/components/ItemRow';
import { FolderRow } from '../src/components/FolderRow';
import { useQuickScan } from '../src/hooks/useQuickScan';
import { FolderBreadcrumbs } from '../src/components/FolderBreadcrumbs';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { TutorialOverlay } from '../src/components/TutorialOverlay';

export default function HomeScreen() {
  return <HomeScreenContent />;
}

function HomeScreenContent() {
  const { q } = useLocalSearchParams<{ q?: string }>();
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (q) {
      setSearchQuery(q);
    }
  }, [q]);
  const theme = useTheme();
  const [fabOpen, setFabOpen] = useState(false);
  const [isDetailed, setIsDetailed] = useState(false);
  const [showTutorial, setShowTutorial] = useState(false);

  useEffect(() => {
    const checkTutorial = async () => {
      try {
        const hasSeen = await AsyncStorage.getItem('has_seen_tutorial');
        if (!hasSeen) {
          setShowTutorial(true);
        }
      } catch (err) {
        console.error('Failed to read tutorial status:', err);
      }
    };
    checkTutorial();
  }, []);

  const completeTutorial = async () => {
    setShowTutorial(false);
    try {
      await AsyncStorage.setItem('has_seen_tutorial', 'true');
    } catch (err) {
      console.error('Failed to save tutorial status:', err);
    }
  };

  // Folders logic
  const { data: folders, isPending: isFoldersPending, isFetching: isFoldersFetching, refetch: refetchFolders } = useFolders(null);
  const addFolderMutation = useAddFolder();
  const deleteFolderMutation = useDeleteFolder();
  const [isAddFolderVisible, setIsAddFolderVisible] = useState(false);
  const newFolderNameRef = useRef('');
  const folderInputRef = useRef<any>(null);
  


  useEffect(() => {
    if (isAddFolderVisible) {
      newFolderNameRef.current = '';
      folderInputRef.current?.clear();
      const timer = setTimeout(() => {
        folderInputRef.current?.focus();
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [isAddFolderVisible]);

  // Items logic (fetch root items if no search query, else fetch matching items)
  const { data: items, isPending: isItemsPending, isError, isFetching: isItemsFetching, refetch: refetchItems } = useItems(searchQuery, searchQuery ? undefined : null);
  const mutation = useUpdateItemQuantity();
  const deleteMutation = useDeleteItemGeneral();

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
  } = useQuickScan(items);

  const handleQuantityChange = (item: ItemWithRelations, newQuantity: number) => {
    mutation.mutate({ item, newQuantity });
  };

  const handleLongPressDelete = async (item: { id: string; name: string }) => {
    if (showTutorial) {
      completeTutorial();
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

  const handleFolderDelete = async (folder: { id: string; name: string }) => {
    try {
      await deleteFolderMutation.mutateAsync(folder.id);
      setSnackbarMessage(`「${folder.name}」を削除しました。`);
      setSnackbarVisible(true);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } catch (error) {
      Alert.alert('エラー', 'フォルダの削除に失敗しました。中にアイテムがある可能性があります。');
      throw error;
    }
  };

  const handleAddFolder = async () => {
    const val = newFolderNameRef.current.trim();
    if (!val) return;
    try {
      await addFolderMutation.mutateAsync({ name: val, parentId: null });
      newFolderNameRef.current = '';
      folderInputRef.current?.clear();
      setIsAddFolderVisible(false);
      setSnackbarMessage(`フォルダを作成しました。`);
      setSnackbarVisible(true);
    } catch (error) {
      Alert.alert('エラー', 'フォルダの作成に失敗しました。');
    }
  };

  type ListItem = { type: 'folder'; data: Folder } | { type: 'item'; data: ItemWithRelations };
  
  const listData: ListItem[] = [
    ...(searchQuery ? [] : (folders || []).map(f => ({ type: 'folder' as const, data: f }))),
    ...(items || []).map(i => ({ type: 'item' as const, data: i }))
  ];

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
                  refetchAll();
                }}
                disabled={isFetching}
              />
            </View>
          ),
        }}
      />
      <FolderBreadcrumbs currentFolderId={null} />
      <View style={styles.header}>
        {isAddFolderVisible || quickScanVisible ? (
          <View style={[styles.searchbar, { height: 56, backgroundColor: '#f0f0f0', borderRadius: 28 }]} />
        ) : (
          <Searchbar
            placeholder="アイテム名、場所、カテゴリー、バーコードで検索"
            onChangeText={setSearchQuery}
            value={searchQuery}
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
          data={listData}
          keyExtractor={(item) => `${item.type}-${item.data.id}`}
          contentContainerStyle={{ paddingBottom: 80 }}
          scrollEventThrottle={16}
          refreshControl={
            <RefreshControl
              refreshing={isFetching}
              onRefresh={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                refetchAll();
              }}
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
                  onDelete={handleFolderDelete}
                />
              );
            } else {
              return (
                <ItemRow
                  item={item.data}
                  isDetailed={isDetailed}
                  onPress={() => router.push(`/item/${item.data.id}`)}
                  onDelete={handleLongPressDelete}
                  handleQuantityChange={handleQuantityChange}
                />
              );
            }
          }}
        />
      )}

      <Portal>
        <Dialog visible={isAddFolderVisible} onDismiss={() => setIsAddFolderVisible(false)}>
          <Dialog.Title>新しいフォルダ</Dialog.Title>
          <Dialog.Content>
            <RNTextInput
              ref={folderInputRef}
              placeholder="フォルダ名"
              defaultValue=""
              onChangeText={(text) => {
                newFolderNameRef.current = text;
              }}
              style={styles.standardInput}
            />
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setIsAddFolderVisible(false)}>キャンセル</Button>
            <Button onPress={handleAddFolder} disabled={addFolderMutation.isPending} loading={addFolderMutation.isPending}>作成</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>

      <FAB.Group
        open={fabOpen}
        visible
        icon={fabOpen ? 'close' : 'menu'}
        actions={[
          { icon: 'history', label: 'ログを確認', onPress: () => router.push('/log') },
          { icon: 'cog', label: '設定', onPress: () => router.push('/settings') },
          { icon: 'folder-plus', label: 'フォルダ追加', onPress: () => {
            Keyboard.dismiss();
            setIsAddFolderVisible(true);
          } },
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

      <TutorialOverlay 
        visible={showTutorial} 
        onDismiss={completeTutorial} 
      />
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
  standardInput: {
    borderWidth: 1,
    borderColor: '#79747E',
    borderRadius: 4,
    padding: 12,
    fontSize: 16,
    color: '#000000',
    backgroundColor: '#fff',
    marginTop: 8,
  }
});
