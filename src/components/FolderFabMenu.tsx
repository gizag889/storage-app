import React from 'react';
import { Keyboard } from 'react-native';
import { FAB } from 'react-native-paper';
import { router } from 'expo-router';

export type FolderFabMenuProps = {
  open: boolean;
  onStateChange: (open: boolean) => void;
  onAddFolder: () => void;
  onQuickScan: () => void;
  folderId: string | null;
};

export function FolderFabMenu({
  open,
  onStateChange,
  onAddFolder,
  onQuickScan,
  folderId,
}: FolderFabMenuProps) {
  const handleAddFolder = () => {
    Keyboard.dismiss();
    onAddFolder();
  };

  const handleAddItem = () => {
    router.push(folderId ? `/item/add?folderId=${folderId}` : '/item/add');
  };

  return (
    <FAB.Group
      open={open}
      visible
      icon={open ? 'close' : 'menu'}
      actions={[
        { icon: 'history', label: 'ログを確認', onPress: () => router.push('/log') },
        { icon: 'cog', label: '設定', onPress: () => router.push('/settings') },
        { icon: 'folder-plus', label: 'フォルダ追加', onPress: handleAddFolder },
        { icon: 'plus', label: 'アイテム追加', onPress: handleAddItem },
        { icon: 'barcode-scan', label: 'クイックスキャン', onPress: onQuickScan },
      ]}
      onStateChange={({ open: newOpen }) => onStateChange(newOpen)}
    />
  );
}
