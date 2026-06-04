import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, Alert, Platform, ActivityIndicator } from 'react-native';
import { TextInput, Button, Text, IconButton, useTheme } from 'react-native-paper';
import { router, useLocalSearchParams, Stack } from 'expo-router';
import { QuantityCounter } from '../../src/components/QuantityCounter';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useItem, useUpdateItem, useDeleteItem } from '../../src/hooks/useItems';
import { useItemLogs } from '../../src/hooks/useLogs';
import { useForm, Controller } from 'react-hook-form';
import { BarcodeScannerModal } from '../../src/components/BarcodeScannerModal';
import { LocationSelect } from '../../src/components/LocationSelect';
import { CategorySelect } from '../../src/components/CategorySelect';
import { FolderSelect } from '../../src/components/FolderSelect';
import { Image } from 'expo-image';
import { pickImage, takePhoto } from '../../src/utils/image';
import { formatDate } from '../../src/utils/date';
import { ItemFormData as FormData } from '../../src/types';

export default function EditItemScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();

  
  // --- Queries ---
  const { data: itemData, isPending, isError } = useItem(id || '');
  const { data: logsData } = useItemLogs(id || '');

  const displayLogs = React.useMemo(() => {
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

  const { control, handleSubmit, watch, setValue } = useForm<FormData>({
    defaultValues: {
      name: '',
      quantity: 0,
      minQuantity: 0,
      memo: '',
      locationId: null,
      categoryId: null,
      folderId: null,
      alarmAt: null,
      alarmMessage: '',
      barcode: null,
      imageUri: null,
    },
    values: itemData ? {
      name: itemData.name,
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
    } : undefined
  });

  const [scannerVisible, setScannerVisible] = useState(false);

  const [showPicker, setShowPicker] = useState(false);
  const [pickerMode, setPickerMode] = useState<'date' | 'time'>('date');
  


  // Handle item not found error
  useEffect(() => {
    if (isError) {
      Alert.alert('エラー', 'アイテムが見つかりません');
      router.back();
    }
  }, [isError]);


  // --- Mutations ---
  const saveMutation = useUpdateItem(id || '');
  const deleteMutation = useDeleteItem(id || '', itemData?.notification_id);

  const handleSave = (data: FormData) => {
    if (!data.name.trim()) {
      Alert.alert('エラー', 'アイテム名を入力してください');
      return;
    }
    saveMutation.mutate(data, {
      onSuccess: () => {
        router.back();
      },
      onError: (error: Error) => {
        Alert.alert('エラー', error.message || '保存に失敗しました');
      }
    });
  };

  const handleDelete = () => {
    Alert.alert('確認', 'このアイテムを削除しますか？', [
      { text: 'キャンセル', style: 'cancel' },
      { 
        text: '削除', 
        style: 'destructive',
        onPress: () => deleteMutation.mutate(undefined, {
          onSuccess: () => {
            router.back();
          }
        })
      }
    ]);
  };

  const alarmAtValue = watch('alarmAt');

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
          )
        }} 
      />
      <ScrollView style={styles.container}>
        <Controller
          control={control}
          name="imageUri"
          render={({ field: { onChange, value } }) => (
            <View style={styles.imageSection}>
              {value ? (
                <View style={styles.imagePreviewContainer}>
                  <Image source={{ uri: value }} style={styles.previewImage} contentFit="cover" />
                  <IconButton 
                    icon="close-circle" 
                    size={24} 
                    iconColor="white"
                    style={styles.removeImageBtn} 
                    onPress={() => onChange(null)} 
                  />
                </View>
              ) : (
                <View style={styles.imageButtons}>
                  <Button icon="camera" mode="outlined" onPress={() => takePhoto(onChange)} style={styles.imgBtn}>
                    写真を撮る
                  </Button>
                  <Button icon="image" mode="outlined" onPress={() => pickImage(onChange)} style={styles.imgBtn}>
                    ライブラリ
                  </Button>
                </View>
              )}
            </View>
          )}
        />

        <Controller
          control={control}
          name="name"
          render={({ field: { onChange, value } }) => (
            <TextInput
              label="アイテム名 (必須)"
              value={value}
              onChangeText={onChange}
              mode="outlined"
              style={styles.input}
            />
          )}
        />
        
        <Controller
          control={control}
          name="barcode"
          render={({ field: { onChange, value } }) => (
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
              <TextInput
                label="バーコード"
                value={value || ''}
                onChangeText={onChange}
                mode="outlined"
                style={{ flex: 1, marginRight: 8 }}
              />
              <Button mode="contained-tonal" onPress={() => setScannerVisible(true)} icon="barcode-scan">
                スキャン
              </Button>
            </View>
          )}
        />
        
        <View style={styles.counterContainer}>
          <Text variant="titleMedium">数量</Text>
          <Controller
            control={control}
            name="quantity"
            render={({ field: { onChange, value } }) => (
              <QuantityCounter value={value} onChange={onChange} min={0} />
            )}
          />
        </View>

        <View style={styles.counterContainer}>
          <Text variant="titleMedium">最低在庫数 (警告のしきい値)</Text>
          <Controller
            control={control}
            name="minQuantity"
            render={({ field: { onChange, value } }) => (
              <QuantityCounter value={value} onChange={onChange} min={0} />
            )}
          />
        </View>
        
        <View style={styles.dropdownContainer}>
          <Text variant="titleMedium" style={styles.label}>保管場所</Text>
          <Controller
            control={control}
            name="locationId"
            render={({ field: { onChange, value } }) => (
              <LocationSelect value={value} onChange={onChange} />
            )}
          />
        </View>
        
        <View style={styles.dropdownContainer}>
          <Text variant="titleMedium" style={styles.label}>カテゴリー</Text>
          <Controller
            control={control}
            name="categoryId"
            render={({ field: { onChange, value } }) => (
              <CategorySelect value={value} onChange={onChange} />
            )}
          />
        </View>

        <View style={styles.dropdownContainer}>
          <Text variant="titleMedium" style={styles.label}>フォルダ</Text>
          <Controller
            control={control}
            name="folderId"
            render={({ field: { onChange, value } }) => (
              <FolderSelect value={value} onChange={onChange} />
            )}
          />
        </View>
        
        <View style={styles.dropdownContainer}>
          <Text variant="titleMedium" style={styles.label}>アラーム（通知）</Text>
          <Controller
            control={control}
            name="alarmAt"
            render={({ field: { onChange, value } }) => (
              <>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Button 
                    mode="outlined" 
                    onPress={() => { setPickerMode('date'); setShowPicker(true); }}
                    style={{ flex: 1, marginRight: 8 }}
                  >
                    {value ? formatDate(value.toISOString()) : '日時を設定'}
                  </Button>
                  {value && (
                    <IconButton icon="close" onPress={() => onChange(null)} />
                  )}
                </View>
                
                {showPicker && (
                  <DateTimePicker
                    value={value || new Date(Date.now() + 60 * 60 * 1000)}
                    mode={pickerMode}
                    is24Hour={true}
                    display="default"
                    onChange={(event, selectedDate) => {
                      if (Platform.OS === 'android') {
                        setShowPicker(false);
                      }
                      if (event.type === 'set' && selectedDate) {
                        onChange(selectedDate);
                        if (pickerMode === 'date' && Platform.OS === 'android') {
                          setPickerMode('time');
                          setShowPicker(true);
                        }
                      } else if (event.type === 'dismissed') {
                        setShowPicker(false);
                      }
                    }}
                  />
                )}
              </>
            )}
          />
        </View>

        {alarmAtValue && (
          <Controller
            control={control}
            name="alarmMessage"
            render={({ field: { onChange, value } }) => (
              <TextInput
                label="アラームのメッセージ (任意)"
                value={value}
                onChangeText={onChange}
                mode="outlined"
                style={styles.input}
              />
            )}
          />
        )}

        <Controller
          control={control}
          name="memo"
          render={({ field: { onChange, value } }) => (
            <TextInput
              label="メモ"
              value={value}
              onChangeText={onChange}
              mode="outlined"
              multiline
              numberOfLines={4}
              style={styles.input}
            />
          )}
        />
        
        {itemData?.updated_at ? (
          <Text style={styles.updatedAtText}>
            最終更新日時: {formatDate(itemData.updated_at)}
          </Text>
        ) : null}
        
        <Button 
          mode="contained" 
          onPress={handleSubmit(handleSave)} 
          style={styles.button}
          loading={saveMutation.isPending}
          disabled={saveMutation.isPending}
        >
          保存する
        </Button>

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

        <BarcodeScannerModal
          visible={scannerVisible}
          onDismiss={() => setScannerVisible(false)}
          onScan={(code) => {
            setValue('barcode', code);
          }}
        />


      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: '#fff' },
  imageSection: { marginBottom: 16, alignItems: 'center' },
  imageButtons: { flexDirection: 'row', gap: 16 },
  imgBtn: { flex: 1 },
  imagePreviewContainer: { position: 'relative', width: 200, height: 200, borderRadius: 12, overflow: 'hidden' },
  previewImage: { width: '100%', height: '100%' },
  removeImageBtn: { position: 'absolute', top: 4, right: 4, backgroundColor: 'rgba(0,0,0,0.5)', margin: 0 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff' },
  input: { marginBottom: 16 },
  label: { marginBottom: 8 },
  dropdownContainer: { marginBottom: 16 },
  counterContainer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, paddingVertical: 8 },
  button: { marginTop: 16, marginBottom: 24, paddingVertical: 8 },
  updatedAtText: { color: 'gray', fontSize: 13, marginBottom: 16, textAlign: 'right' },
  historyContainer: { marginTop: 16, marginBottom: 40, padding: 16, backgroundColor: '#f9f9f9', borderRadius: 8 },
  historyTitle: { marginBottom: 12, fontWeight: 'bold' },
  logItem: { marginBottom: 12, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: '#eee' },
  logDate: { fontSize: 12, color: '#666', marginBottom: 4 },
  logMessage: { fontSize: 14, color: '#333' },
  noHistoryText: { fontSize: 14, color: '#999', fontStyle: 'italic' },
});
