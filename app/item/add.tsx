import React from 'react';
import { Alert } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useAddItem } from '../../src/hooks/useItems';
import { ItemForm } from '../../src/components/ItemForm';
import { ItemFormData } from '../../src/types';

export default function AddItemScreen() {
  const { barcode, folderId } = useLocalSearchParams<{ barcode?: string; folderId?: string }>();
  const addMutation = useAddItem();

  const handleSave = async (data: ItemFormData) => {
    try {
      await addMutation.mutateAsync(data);
      router.back();
    } catch (error) {
      const message = error instanceof Error ? error.message : '追加に失敗しました';
      Alert.alert('エラー', message || '追加に失敗しました');
      throw error;
    }
  };

  return (
    <ItemForm
      defaultValues={{
        quantity: 1,
        folderId: folderId || null,
        barcode: barcode || null,
      }}
      externalBarcode={barcode}
      enableBarcodeAutofill
      onSubmit={handleSave}
      isSubmitting={addMutation.isPending}
    />
  );
}
