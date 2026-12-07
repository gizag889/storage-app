import { useState } from 'react';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { fetchItemsByBarcode, useUpdateItemQuantity } from './useItems';

export function useQuickScan(folderId?: string | null) {
  const [quickScanVisible, setQuickScanVisible] = useState(false);
  const [snackbarVisible, setSnackbarVisible] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');

  const updateQuantityMutation = useUpdateItemQuantity();

  const handleQuickScan = async (barcode: string, mode: 'add' | 'remove') => {
    try {
      const matchedItems = await fetchItemsByBarcode(barcode);

      if (matchedItems.length === 0) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
        setQuickScanVisible(false);
        router.push({
          pathname: '/item/add',
          params: folderId ? { barcode, folderId } : { barcode },
        });
      } else if (matchedItems.length === 1) {
        const item = matchedItems[0];
        const newQuantity = mode === 'add' ? item.quantity + 1 : Math.max(0, item.quantity - 1);

        updateQuantityMutation.mutate({ item, newQuantity });

        setSnackbarMessage(`${item.name}の在庫を${mode === 'add' ? '+1' : '-1'}しました。`);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        setQuickScanVisible(false);
        setSnackbarVisible(true);
      } else {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        setQuickScanVisible(false);
        router.push({
          pathname: '/item/select',
          params: { barcode, mode },
        });
      }
    } catch (error) {
      console.error('Failed to search items by barcode:', error);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      setQuickScanVisible(false);
      setSnackbarMessage('バーコードの検索に失敗しました。');
      setSnackbarVisible(true);
    }
  };

  return {
    quickScanVisible,
    setQuickScanVisible,
    snackbarVisible,
    setSnackbarVisible,
    snackbarMessage,
    setSnackbarMessage,
    handleQuickScan,
  };
}
