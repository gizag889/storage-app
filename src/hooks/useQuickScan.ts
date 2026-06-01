import { useState } from 'react';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useUpdateItemQuantity } from './useItems';
import { ItemWithRelations } from '../types';

export function useQuickScan(data: ItemWithRelations[] | undefined) {
  const [quickScanVisible, setQuickScanVisible] = useState(false);
  const [snackbarVisible, setSnackbarVisible] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');

  const updateQuantityMutation = useUpdateItemQuantity();

  const handleQuickScan = (barcode: string, mode: 'add' | 'remove') => {
    const matchedItems = data?.filter(i => i.barcode === barcode) || [];
    
    if (matchedItems.length === 0) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      setQuickScanVisible(false);
      router.push(`/item/add?barcode=${barcode}`);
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
      router.push(`/item/select?barcode=${barcode}&mode=${mode}`);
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
