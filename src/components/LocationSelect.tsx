import React, { useState, useEffect, useRef } from 'react';
import { View, TextInput as RNTextInput, StyleSheet } from 'react-native';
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
  const textInputRef = useRef<RNTextInput>(null);
  const newLocNameRef = useRef('');

  useEffect(() => {
    if (dialogVisible) {
      newLocNameRef.current = '';
      const timer = setTimeout(() => {
        textInputRef.current?.clear();
        textInputRef.current?.focus();
      }, 150);
      return () => clearTimeout(timer);
    }
  }, [dialogVisible]);

  const saveLocMutation = useSaveLocation();

  const handleAddNewLoc = async () => {
    const val = newLocNameRef.current.trim();
    if (!val) return;
    try {
      const newId = await saveLocMutation.mutateAsync({ id: null, name: val });
      onChange(newId);
      setDialogVisible(false);
    } catch (e) {
      // Error handling is already covered by the hook (Alert.alert)
    }
  };

  const selectedLocName = locs.find(l => l.id === value)?.name || '選択してください';

  return (
    <>
      {/* 最初のコード）**は、ドロップダウンメニューの外枠と、それを開くための選択フィールドの見た目を担当 */}
      <Menu
        visible={menuVisible}
        onDismiss={() => setMenuVisible(false)}
        anchor={
          <TouchableRipple onPress={() => setMenuVisible(true)}>
            <View pointerEvents="none">
              <TextInput
                value={selectedLocName}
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
        {/* メニューを開いたときに中に並ぶ、個別の保管場所の選択肢を担当 */}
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
            <RNTextInput
              ref={textInputRef}
              placeholder="場所の名前"
              defaultValue=""
              onChangeText={(text) => {
                newLocNameRef.current = text;
              }}
              style={styles.standardInput}
              editable={!saveLocMutation.isPending}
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
