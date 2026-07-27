import React from 'react';
import { StyleSheet, TextInput as RNTextInput } from 'react-native';
import { Portal, Dialog, Button } from 'react-native-paper';

export type AddFolderDialogProps = {
  visible: boolean;
  onDismiss: () => void;
  onSubmit: () => void;
  isSubmitting?: boolean;
  inputRef?: React.RefObject<any>;
  onChangeFolderName: (text: string) => void;
};

export function AddFolderDialog({
  visible,
  onDismiss,
  onSubmit,
  isSubmitting = false,
  inputRef,
  onChangeFolderName,
}: AddFolderDialogProps) {
  return (
    <Portal>
      <Dialog visible={visible} onDismiss={onDismiss}>
        <Dialog.Title>新しいフォルダ</Dialog.Title>
        <Dialog.Content>
          <RNTextInput
            ref={inputRef}
            placeholder="フォルダ名"
            defaultValue=""
            onChangeText={onChangeFolderName}
            style={styles.standardInput}
          />
        </Dialog.Content>
        <Dialog.Actions>
          <Button onPress={onDismiss}>キャンセル</Button>
          <Button onPress={onSubmit} disabled={isSubmitting} loading={isSubmitting}>
            作成
          </Button>
        </Dialog.Actions>
      </Dialog>
    </Portal>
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
    marginTop: 8,
  },
});
