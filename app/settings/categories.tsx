import React, { useState, useEffect, useRef } from 'react';
import { View, StyleSheet, FlatList, Alert, ActivityIndicator, TextInput as RNTextInput } from 'react-native';
import { List, FAB, Dialog, Portal, Button, TextInput, IconButton, useTheme } from 'react-native-paper';
import { useCategories, useSaveCategory, useDeleteCategory } from '../../src/hooks/useCategories';

export default function CategoriesScreen() {
  const theme = useTheme();
  const [visible, setVisible] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const nameRef = useRef('');
  const categoryInputRef = useRef<any>(null);

  useEffect(() => {
    if (visible) {
      const timer = setTimeout(() => {
        categoryInputRef.current?.focus();
      }, 150);
      return () => clearTimeout(timer);
    }
  }, [visible]);

  // --- Queries ---
  const { data: categoriesData = [], isPending } = useCategories();

  // --- Mutations ---
  const saveMutation = useSaveCategory(() => hideDialog());
  const deleteMutation = useDeleteCategory();

  const showDialog = (id?: string, currentName?: string) => {
    if (id) {
      setEditId(id);
      nameRef.current = currentName || '';
    } else {
      setEditId(null);
      nameRef.current = '';
    }
    setVisible(true);
  };

  const hideDialog = () => {
    setVisible(false);
    nameRef.current = '';
    categoryInputRef.current?.clear();
    setEditId(null);
  };

  const handleSave = () => {
    const val = nameRef.current.trim();
    if (!val) return;
    saveMutation.mutate({ id: editId, name: val });
  };

  const handleDelete = (id: string) => {
    Alert.alert('確認', 'このカテゴリーを削除しますか？', [
      { text: 'キャンセル', style: 'cancel' },
      { 
        text: '削除', 
        style: 'destructive',
        onPress: () => deleteMutation.mutate(id)
      }
    ]);
  };

  return (
    <View style={styles.container}>
      {isPending ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
        </View>
      ) : (
        <FlatList
          data={categoriesData}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <List.Item
              title={item.name}
              left={props => <List.Icon {...props} icon="shape" />}
              right={props => (
                <View style={{ flexDirection: 'row' }}>
                  <IconButton 
                    icon="pencil" 
                    onPress={() => showDialog(item.id, item.name)} 
                    disabled={deleteMutation.isPending || saveMutation.isPending}
                  />
                  <IconButton 
                    icon="delete" 
                    iconColor="red" 
                    onPress={() => handleDelete(item.id)} 
                    disabled={deleteMutation.isPending || saveMutation.isPending}
                  />
                </View>
              )}
            />
          )}
        />
      )}
      <FAB
        style={styles.fab}
        icon="plus"
        onPress={() => showDialog()}
        disabled={deleteMutation.isPending || saveMutation.isPending}
      />
      <Portal>
        <Dialog visible={visible} onDismiss={hideDialog}>
          <Dialog.Title>{editId ? 'カテゴリーを編集' : 'カテゴリーを追加'}</Dialog.Title>
          <Dialog.Content>
            <RNTextInput
              ref={categoryInputRef}
              placeholder="カテゴリー名"
              defaultValue={nameRef.current}
              onChangeText={(text) => {
                nameRef.current = text;
              }}
              style={styles.standardInput}
              editable={!saveMutation.isPending}
            />
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={hideDialog} disabled={saveMutation.isPending}>キャンセル</Button>
            <Button onPress={handleSave} loading={saveMutation.isPending} disabled={saveMutation.isPending}>保存</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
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
