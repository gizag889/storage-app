import { useState, useRef, useEffect } from 'react';
import { Alert } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useFolders, useAddFolder, useDeleteFolder } from './useFolders';

export function useFolderOperations(
  folderId: string | null,
  showToast?: (message: string) => void
) {
  const {
    data: folders,
    isPending: isFoldersPending,
    isFetching: isFoldersFetching,
    refetch: refetchFolders,
  } = useFolders(folderId);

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

  const handleFolderDelete = async (folder: { id: string; name: string }) => {
    try {
      await deleteFolderMutation.mutateAsync(folder.id);
      showToast?.(`「${folder.name}」を削除しました。`);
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
      await addFolderMutation.mutateAsync({ name: val, parentId: folderId });
      newFolderNameRef.current = '';
      folderInputRef.current?.clear();
      setIsAddFolderVisible(false);
      showToast?.('フォルダを作成しました。');
    } catch (error) {
      Alert.alert('エラー', 'フォルダの作成に失敗しました。');
    }
  };

  return {
    folders,
    isFoldersPending,
    isFoldersFetching,
    refetchFolders,
    isAddFolderVisible,
    setIsAddFolderVisible,
    newFolderNameRef,
    folderInputRef,
    handleFolderDelete,
    handleAddFolder,
    isAddingFolder: addFolderMutation.isPending,
  };
}
