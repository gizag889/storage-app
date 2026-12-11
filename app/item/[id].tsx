import React, { useEffect, useMemo } from 'react';
import { View, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import { Text, IconButton, useTheme } from 'react-native-paper';
import { router, useLocalSearchParams, Stack } from 'expo-router';
import { useItem, useUpdateItem, useDeleteItem } from '../../src/hooks/useItems';
import { useItemLogs } from '../../src/hooks/useLogs';
import { ItemForm } from '../../src/components/ItemForm';
import { formatDate } from '../../src/utils/date';
import { ItemFormData } from '../../src/types';

export default function EditItemScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();

  const { data: itemData, isPending, isError } = useItem(id || '');
  const { data: logsData } = useItemLogs(id || '');

  const displayLogs = useMemo(() => {
    if (!logsData) return [];
    const logsList = [...logsData];
    const hasCreateLog = logsList.some(log => log.log_type === 'create');
    if (!hasCreateLog && itemData) {
      const oldestLogTime = logsList.length > 0
        ? logsList[logsList.length - 1].created_at
        : itemData.updated_at;
      logsList.push({
        id: 'virtual-create',
        log_type: 'create',
        message: 'アイテムを登録しました',
        created_at: oldestLogTime,
      });
    }
    return logsList;
  }, [logsData, itemData]);

  const formValues = useMemo<ItemFormData | undefined>(() => {
    if (!itemData) return undefined;
    return {
      name: itemData.name,
      subtitle: itemData.subtitle || '',
      quantity: itemData.quantity,
      minQuantity: itemData.min_quantity,
      memo: itemData.memo || '',
      locationId: itemData.location_id,
      categoryId: itemData.category_id,
      folderId: itemData.folder_id,
      alarmAt: itemData.alarm_at ? new Date(itemData.alarm_at) : null,
      alarmMessage: itemData.alarm_message || '',
      barcode: itemData.barcode,
      imageUri: itemData.image_uri || null,
    };
  }, [itemData]);

  useEffect(() => {
    if (isError) {
      Alert.alert('エラー', 'アイテムが見つかりません');
      router.back();
    }
  }, [isError]);

  const saveMutation = useUpdateItem(id || '');
  const deleteMutation = useDeleteItem();

  const handleSave = async (data: ItemFormData) => {
    try {
      await saveMutation.mutateAsync(data);
      router.back();
    } catch (error) {
      const message = error instanceof Error ? error.message : '保存に失敗しました';
      Alert.alert('エラー', message || '保存に失敗しました');
      throw error;
    }
  };

  const handleDelete = () => {
    if (!id) return;
    Alert.alert('確認', 'このアイテムを削除しますか？', [
      { text: 'キャンセル', style: 'cancel' },
      {
        text: '削除',
        style: 'destructive',
        onPress: () =>
          deleteMutation.mutate(
            { id, notificationId: itemData?.notification_id },
            {
              onSuccess: () => {
                router.back();
              },
            }
          ),
      },
    ]);
  };

  if (isPending) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  return (
    <>
      <Stack.Screen
        options={{
          headerRight: () => (
            <IconButton
              icon="delete"
              iconColor="red"
              onPress={handleDelete}
              disabled={deleteMutation.isPending}
            />
          ),
        }}
      />
      <ItemForm
        values={formValues}
        onSubmit={handleSave}
        isSubmitting={saveMutation.isPending}
        beforeSubmit={
          itemData?.updated_at ? (
            <Text style={styles.updatedAtText}>
              最終更新日時: {formatDate(itemData.updated_at)}
            </Text>
          ) : null
        }
        afterSubmit={
          <View style={styles.historyContainer}>
            <Text variant="titleMedium" style={styles.historyTitle}>履歴（作成・更新）</Text>
            {displayLogs && displayLogs.length > 0 ? (
              displayLogs.map((log) => (
                <View key={log.id} style={styles.logItem}>
                  <Text style={styles.logDate}>{formatDate(log.created_at)}</Text>
                  <Text style={styles.logMessage}>{log.message}</Text>
                </View>
              ))
            ) : (
              <Text style={styles.noHistoryText}>履歴がありません</Text>
            )}
          </View>
        }
      />
    </>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff' },
  updatedAtText: { color: 'gray', fontSize: 13, marginBottom: 16, textAlign: 'right' },
  historyContainer: { marginBottom: 40, padding: 16, backgroundColor: '#f9f9f9', borderRadius: 8 },
  historyTitle: { marginBottom: 12, fontWeight: 'bold' },
  logItem: { marginBottom: 12, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: '#eee' },
  logDate: { fontSize: 12, color: '#666', marginBottom: 4 },
  logMessage: { fontSize: 14, color: '#333' },
  noHistoryText: { fontSize: 14, color: '#999', fontStyle: 'italic' },
});
