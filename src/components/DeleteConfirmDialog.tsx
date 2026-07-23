import React from 'react';
import { StyleSheet } from 'react-native';
import { Portal, Dialog, Text, Button, useTheme } from 'react-native-paper';

interface DeleteConfirmDialogProps {
  visible: boolean;
  title?: string;
  itemName: string;
  warningMessage?: string;
  onConfirm: () => void;
  onCancel: () => void;
  loading?: boolean;
}

export function DeleteConfirmDialog({
  visible,
  title = '削除の確認',
  itemName,
  warningMessage = 'フォルダ内すべてのアイテムが削除されます。',
  onConfirm,
  onCancel,
  loading = false,
}: DeleteConfirmDialogProps) {
  const theme = useTheme();

  return (
    <Portal>
      <Dialog visible={visible} onDismiss={onCancel} style={styles.dialog}>
        <Dialog.Title>{title}</Dialog.Title>
        <Dialog.Content>
          <Text variant="bodyMedium">
            「{itemName}」を削除してもよろしいですか？
          </Text>
          {warningMessage ? (
            <Text variant="bodySmall" style={styles.warningText}>
              ※{warningMessage}
            </Text>
          ) : null}
        </Dialog.Content>
        <Dialog.Actions>
          <Button onPress={onCancel} disabled={loading}>
            キャンセル
          </Button>
          <Button
            mode="contained"
            buttonColor={theme.colors.error || '#B00020'}
            textColor="#ffffff"
            onPress={onConfirm}
            loading={loading}
            disabled={loading}
            style={styles.deleteButton}
          >
            削除
          </Button>
        </Dialog.Actions>
      </Dialog>
    </Portal>
  );
}

const styles = StyleSheet.create({
  dialog: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
  },
  warningText: {
    color: '#B00020',
    fontWeight: 'bold',
    marginTop: 12,
  },
  deleteButton: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginLeft: 8,
  },
});
