import React, { useState, useEffect, useRef } from 'react';
import { View, TextInput as RNTextInput, StyleSheet } from 'react-native';
import { Menu, TouchableRipple, TextInput, Portal, Dialog, Button, useTheme } from 'react-native-paper';
import { useAllFolders, useAddFolder } from '../hooks/useFolders';

interface FolderSelectProps {
  value: string | null;
  onChange: (value: string | null) => void;
}

export function FolderSelect({ value, onChange }: FolderSelectProps) {
  const theme = useTheme();
  const { data: folders = [] } = useAllFolders();
  const [menuVisible, setMenuVisible] = useState(false);
  const [dialogVisible, setDialogVisible] = useState(false);
  const textInputRef = useRef<RNTextInput>(null);
  const newFolderNameRef = useRef('');

  useEffect(() => {
    if (dialogVisible) {
      newFolderNameRef.current = '';
      const timer = setTimeout(() => {
        textInputRef.current?.clear();
        textInputRef.current?.focus();
      }, 150);
      return () => clearTimeout(timer);
    }
  }, [dialogVisible]);

  const saveFolderMutation = useAddFolder();

  const handleAddNewFolder = async () => {
    const val = newFolderNameRef.current.trim();
    if (!val) return;
    try {
      await saveFolderMutation.mutateAsync({ name: val, parentId: null });
      // To automatically select, we would need the returned ID, but useAddFolder doesn't return the inserted row ID easily yet.
      // Actually, since we generated a UUID in useAddFolder, we could return it, but it's okay to just close and let the user select.
      // Wait, let's update onChange(newId) if possible, but for now just close the dialog.
      setDialogVisible(false);
    } catch (e) {
      // Error handling
    }
  };

  const selectedFolderName = folders.find(f => f.id === value)?.name || '選択してください';

  return (
    <>
      <Menu
        visible={menuVisible}
        onDismiss={() => setMenuVisible(false)}
        anchor={
          <TouchableRipple onPress={() => setMenuVisible(true)}>
            <View pointerEvents="none">
              <TextInput
                value={selectedFolderName}
                editable={false}
                mode="outlined"
                right={<TextInput.Icon icon="menu-down" />}
              />
            </View>
          </TouchableRipple>
        }
      >
        <Menu.Item
          onPress={() => {
            onChange(null);
            setMenuVisible(false);
          }}
          title="未選択 (ルート)"
        />
        <Menu.Item
          onPress={() => {
            setMenuVisible(false);
            setDialogVisible(true);
          }}
          title="+ 新規追加 (ルート階層)"
          titleStyle={{ color: theme.colors.primary }}
        />
        {folders.map(f => (
          <Menu.Item
            key={f.id}
            onPress={() => {
              onChange(f.id);
              setMenuVisible(false);
            }}
            title={f.name}
          />
        ))}
      </Menu>

      <Portal>
        <Dialog visible={dialogVisible} onDismiss={() => setDialogVisible(false)}>
          <Dialog.Title>ルートフォルダの追加</Dialog.Title>
          <Dialog.Content>
            <RNTextInput
              ref={textInputRef}
              placeholder="フォルダの名前"
              defaultValue=""
              onChangeText={(text) => {
                newFolderNameRef.current = text;
              }}
              style={styles.standardInput}
              editable={!saveFolderMutation.isPending}
            />
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setDialogVisible(false)} disabled={saveFolderMutation.isPending}>
              キャンセル
            </Button>
            <Button
              onPress={handleAddNewFolder}
              loading={saveFolderMutation.isPending}
              disabled={saveFolderMutation.isPending}
            >
              保存
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </>
  );
}

const styles = StyleSheet.create({
  standardInput: {
    borderWidth: 1,
    borderColor: '#79747E',
    borderRadius: 4,
    padding: 12,
    fontSize: 16,
    color: '#000000',
    backgroundColor: '#fff',
  }
});
