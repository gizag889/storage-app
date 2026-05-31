import React, { useState, useEffect, useRef } from 'react';
import { TextInput as RNTextInput } from 'react-native';
import { Menu, TouchableRipple, TextInput, Portal, Dialog, Button, useTheme } from 'react-native-paper';
import { useCategories, useSaveCategory } from '../hooks/useCategories';

interface CategorySelectProps {
  value: string | null;
  onChange: (value: string | null) => void;
}

export function CategorySelect({ value, onChange }: CategorySelectProps) {
  const theme = useTheme();
  const { data: cats = [] } = useCategories();
  const [menuVisible, setMenuVisible] = useState(false);
  const [dialogVisible, setDialogVisible] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const textInputRef = useRef<RNTextInput>(null);

  useEffect(() => {
    if (dialogVisible) {
      const timer = setTimeout(() => {
        textInputRef.current?.focus();
      }, 150);
      return () => clearTimeout(timer);
    }
  }, [dialogVisible]);

  const saveCatMutation = useSaveCategory();

  const handleAddNewCat = async () => {
    if (!newCatName.trim()) return;
    try {
      const newId = await saveCatMutation.mutateAsync({ id: null, name: newCatName });
      onChange(newId);
      setDialogVisible(false);
      setNewCatName('');
    } catch (e) {
      // Error handling is already covered by the hook (Alert.alert)
    }
  };

  const selectedCatName = cats.find(c => c.id === value)?.name || '選択してください';

  return (
    <>
      <Menu
        visible={menuVisible}
        onDismiss={() => setMenuVisible(false)}
        anchor={
          <TouchableRipple onPress={() => setMenuVisible(true)}>
            <TextInput
              value={selectedCatName}
              editable={false}
              mode="outlined"
              right={<TextInput.Icon icon="menu-down" />}
            />
          </TouchableRipple>
        }
      >
        <Menu.Item
          onPress={() => {
            onChange(null);
            setMenuVisible(false);
          }}
          title="未選択"
        />
        <Menu.Item
          onPress={() => {
            setMenuVisible(false);
            setDialogVisible(true);
          }}
          title="+ 新規追加"
          titleStyle={{ color: theme.colors.primary }}
        />
        {cats.map(c => (
          <Menu.Item
            key={c.id}
            onPress={() => {
              onChange(c.id);
              setMenuVisible(false);
            }}
            title={c.name}
          />
        ))}
      </Menu>

      <Portal>
        <Dialog visible={dialogVisible} onDismiss={() => setDialogVisible(false)}>
          <Dialog.Title>カテゴリーの追加</Dialog.Title>
          <Dialog.Content>
            <TextInput
              ref={textInputRef}
              label="カテゴリーの名前"
              value={newCatName}
              onChangeText={setNewCatName}
              mode="outlined"
              disabled={saveCatMutation.isPending}
            />
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setDialogVisible(false)} disabled={saveCatMutation.isPending}>
              キャンセル
            </Button>
            <Button
              onPress={handleAddNewCat}
              loading={saveCatMutation.isPending}
              disabled={saveCatMutation.isPending}
            >
              保存
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </>
  );
}
