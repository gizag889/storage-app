import React, { useState, useEffect, useRef } from 'react';
import { View, TextInput as RNTextInput, StyleSheet } from 'react-native';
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
  const textInputRef = useRef<RNTextInput>(null);
  const newCatNameRef = useRef('');

  useEffect(() => {
    if (dialogVisible) {
      newCatNameRef.current = '';
      const timer = setTimeout(() => {
        textInputRef.current?.clear();
        textInputRef.current?.focus();
      }, 150);
      return () => clearTimeout(timer);
    }
  }, [dialogVisible]);

  const saveCatMutation = useSaveCategory();

  const handleAddNewCat = async () => {
    const val = newCatNameRef.current.trim();
    if (!val) return;
    try {
      const newId = await saveCatMutation.mutateAsync({ id: null, name: val });
      onChange(newId);
      setDialogVisible(false);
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
            <View pointerEvents="none">
              <TextInput
                value={selectedCatName}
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
            <RNTextInput
              ref={textInputRef}
              placeholder="カテゴリーの名前"
              defaultValue=""
              onChangeText={(text) => {
                newCatNameRef.current = text;
              }}
              style={styles.standardInput}
              editable={!saveCatMutation.isPending}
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

const styles = StyleSheet.create({
  standardInput: {
    borderWidth: 1,
    borderColor: '#79747E', // theme outline color approx
    borderRadius: 4,
    padding: 12,
    fontSize: 16,
    color: '#000000',
    backgroundColor: '#fff',
  }
});
