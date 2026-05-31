import React, { useState, useEffect, useRef } from 'react';
import { TextInput as RNTextInput } from 'react-native';
import { Menu, TouchableRipple, TextInput, Portal, Dialog, Button, useTheme } from 'react-native-paper';
import { useLocations, useSaveLocation } from '../hooks/useLocations';

interface LocationSelectProps {
  value: string | null;
  onChange: (value: string | null) => void;
}

export function LocationSelect({ value, onChange }: LocationSelectProps) {
  const theme = useTheme();
  const { data: locs = [] } = useLocations();
  const [menuVisible, setMenuVisible] = useState(false);
  const [dialogVisible, setDialogVisible] = useState(false);
  const [newLocName, setNewLocName] = useState('');
  const textInputRef = useRef<RNTextInput>(null);

  useEffect(() => {
    if (dialogVisible) {
      const timer = setTimeout(() => {
        textInputRef.current?.focus();
      }, 150);
      return () => clearTimeout(timer);
    }
  }, [dialogVisible]);

  const saveLocMutation = useSaveLocation();

  const handleAddNewLoc = async () => {
    if (!newLocName.trim()) return;
    try {
      const newId = await saveLocMutation.mutateAsync({ id: null, name: newLocName });
      onChange(newId);
      setDialogVisible(false);
      setNewLocName('');
    } catch (e) {
      // Error handling is already covered by the hook (Alert.alert)
    }
  };

  const selectedLocName = locs.find(l => l.id === value)?.name || '選択してください';

  return (
    <>
      <Menu
        visible={menuVisible}
        onDismiss={() => setMenuVisible(false)}
        anchor={
          <TouchableRipple onPress={() => setMenuVisible(true)}>
            <TextInput
              value={selectedLocName}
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
        {locs.map(l => (
          <Menu.Item
            key={l.id}
            onPress={() => {
              onChange(l.id);
              setMenuVisible(false);
            }}
            title={l.name}
          />
        ))}
      </Menu>

      <Portal>
        <Dialog visible={dialogVisible} onDismiss={() => setDialogVisible(false)}>
          <Dialog.Title>保管場所の追加</Dialog.Title>
          <Dialog.Content>
            <TextInput
              ref={textInputRef}
              label="場所の名前"
              value={newLocName}
              onChangeText={setNewLocName}
              mode="outlined"
              disabled={saveLocMutation.isPending}
            />
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setDialogVisible(false)} disabled={saveLocMutation.isPending}>
              キャンセル
            </Button>
            <Button
              onPress={handleAddNewLoc}
              loading={saveLocMutation.isPending}
              disabled={saveLocMutation.isPending}
            >
              保存
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </>
  );
}
