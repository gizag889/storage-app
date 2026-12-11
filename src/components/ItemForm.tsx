import React, { useState, useEffect, useRef } from 'react';
import { View, StyleSheet, ScrollView, Alert, Platform } from 'react-native';
import { TextInput, Button, Text, IconButton, Snackbar } from 'react-native-paper';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useForm, Controller } from 'react-hook-form';
import { Image } from 'expo-image';
import { QuantityCounter } from './QuantityCounter';
import { BarcodeScannerModal } from './BarcodeScannerModal';
import { LocationSelect } from './LocationSelect';
import { CategorySelect } from './CategorySelect';
import { FolderSelect } from './FolderSelect';
import { pickImage, takePhoto, deleteImageFile, imageFileExists } from '../utils/image';
import { fetchLatestItemByBarcode } from '../hooks/useItems';
import { formatDate } from '../utils/date';
import { ItemFormData } from '../types';

export interface ItemFormProps {
  defaultValues?: Partial<ItemFormData>;
  values?: ItemFormData;
  onSubmit: (data: ItemFormData) => Promise<void>;
  isSubmitting: boolean;
  submitLabel?: string;
  beforeSubmit?: React.ReactNode;
  afterSubmit?: React.ReactNode;
  externalBarcode?: string;
  enableBarcodeAutofill?: boolean;
}

export function ItemForm({
  defaultValues,
  values,
  onSubmit,
  isSubmitting,
  submitLabel = '保存する',
  beforeSubmit,
  afterSubmit,
  externalBarcode,
  enableBarcodeAutofill = false,
}: ItemFormProps) {
  const { control, handleSubmit, watch, setValue, getValues } = useForm<ItemFormData>({
    defaultValues: {
      name: '',
      subtitle: '',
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
      ...defaultValues,
    },
    values,
  });

  useEffect(() => {
    if (externalBarcode) {
      setValue('barcode', externalBarcode);
    }
  }, [externalBarcode, setValue]);

  const [scannerVisible, setScannerVisible] = useState(false);
  const [showPicker, setShowPicker] = useState(false);
  const [pickerMode, setPickerMode] = useState<'date' | 'time'>('date');
  const [snackbarVisible, setSnackbarVisible] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');

  const tempImageUrisRef = useRef<Set<string>>(new Set());
  const isSavedRef = useRef(false);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (!isSavedRef.current) {
        for (const tempUri of tempImageUrisRef.current) {
          deleteImageFile(tempUri);
        }
        tempImageUrisRef.current.clear();
      }
    };
  }, []);

  const handlePickOrCaptureImage = async (
    pickerFn: () => Promise<string | null>,
    currentValue: string | null,
    onChange: (uri: string | null) => void
  ) => {
    const newUri = await pickerFn();
    if (!newUri) return;

    if (!isMountedRef.current) {
      deleteImageFile(newUri);
      return;
    }

    tempImageUrisRef.current.add(newUri);
    if (currentValue && currentValue !== newUri && tempImageUrisRef.current.has(currentValue)) {
      deleteImageFile(currentValue);
      tempImageUrisRef.current.delete(currentValue);
    }
    onChange(newUri);
  };

  const handleRemoveImage = (
    currentValue: string | null,
    onChange: (uri: string | null) => void
  ) => {
    if (currentValue && tempImageUrisRef.current.has(currentValue)) {
      deleteImageFile(currentValue);
      tempImageUrisRef.current.delete(currentValue);
    }
    onChange(null);
  };

  const handleSave = async (data: ItemFormData) => {
    if (!data.name.trim()) {
      Alert.alert('エラー', 'アイテム名を入力してください');
      return;
    }
    try {
      await onSubmit(data);
      isSavedRef.current = true;
      for (const tempUri of tempImageUrisRef.current) {
        if (tempUri !== data.imageUri) {
          deleteImageFile(tempUri);
        }
      }
      tempImageUrisRef.current.clear();
    } catch {
      // エラー通知は呼び出し元の onSubmit で行う
    }
  };

  const handleBarcodeScan = async (code: string) => {
    setValue('barcode', code);
    if (!enableBarcodeAutofill) return;

    try {
      const matched = await fetchLatestItemByBarcode(code);
      if (!matched || !isMountedRef.current) return;

      const templateImageUri = imageFileExists(matched.image_uri) ? matched.image_uri : null;

      const applyAutofill = () => {
        setValue('name', matched.name);
        setValue('subtitle', matched.subtitle || '');
        setValue('categoryId', matched.category_id);

        const currentImageUri = getValues('imageUri');
        if (templateImageUri) {
          if (
            currentImageUri &&
            currentImageUri !== templateImageUri &&
            tempImageUrisRef.current.has(currentImageUri)
          ) {
            deleteImageFile(currentImageUri);
            tempImageUrisRef.current.delete(currentImageUri);
          }
          setValue('imageUri', templateImageUri);
        }

        setSnackbarMessage(`「${matched.name}」の情報を自動入力しました`);
        setSnackbarVisible(true);
      };

      const hasExistingInput =
        Boolean(getValues('name').trim()) ||
        Boolean(getValues('subtitle').trim()) ||
        Boolean(getValues('categoryId')) ||
        Boolean(getValues('imageUri'));

      if (!hasExistingInput) {
        applyAutofill();
      } else {
        Alert.alert(
          '既存の商品を検出',
          `「${matched.name}」の商品名・サブタイトル・カテゴリー・画像を反映しますか？`,
          [
            { text: 'バーコードのみ', style: 'cancel' },
            { text: '反映する', onPress: applyAutofill },
          ]
        );
      }
    } catch (e) {
      console.error('Failed to autofill from barcode:', e);
    }
  };

  const alarmAtValue = watch('alarmAt');

  return (
    <View style={styles.wrapper}>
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
                  onPress={() => handleRemoveImage(value, onChange)}
                />
              </View>
            ) : (
              <View style={styles.imageButtons}>
                <Button
                  icon="camera"
                  mode="outlined"
                  onPress={() => handlePickOrCaptureImage(() => takePhoto(), value, onChange)}
                  style={styles.imgBtn}
                >
                  写真を撮る
                </Button>
                <Button
                  icon="image"
                  mode="outlined"
                  onPress={() => handlePickOrCaptureImage(() => pickImage(), value, onChange)}
                  style={styles.imgBtn}
                >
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
        name="subtitle"
        render={({ field: { onChange, value } }) => (
          <TextInput
            label="サブタイトル (任意)"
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
                  onPress={() => {
                    if (Platform.OS === 'ios') {
                      if (!value) {
                        onChange(new Date(Date.now() + 60 * 60 * 1000));
                      }
                      setShowPicker((prev) => !prev);
                    } else {
                      setPickerMode('date');
                      setShowPicker(true);
                    }
                  }}
                  style={{ flex: 1, marginRight: 8 }}
                >
                  {value ? formatDate(value) : '日時を設定'}
                </Button>
                {value && (
                  <IconButton
                    icon="close"
                    onPress={() => {
                      onChange(null);
                      setShowPicker(false);
                    }}
                  />
                )}
              </View>

              {showPicker && (
                <View>
                  <DateTimePicker
                    value={value || new Date(Date.now() + 60 * 60 * 1000)}
                    mode={Platform.OS === 'ios' ? 'datetime' : pickerMode}
                    is24Hour={true}
                    display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                    onChange={(event, selectedDate) => {
                      if (Platform.OS === 'android') {
                        setShowPicker(false);
                        if (event.type === 'set' && selectedDate) {
                          onChange(selectedDate);
                          if (pickerMode === 'date') {
                            setPickerMode('time');
                            setShowPicker(true);
                          }
                        }
                      } else if (selectedDate) {
                        onChange(selectedDate);
                      }
                    }}
                  />
                  {Platform.OS === 'ios' && (
                    <Button mode="text" onPress={() => setShowPicker(false)} style={styles.iosPickerDoneBtn}>
                      完了
                    </Button>
                  )}
                </View>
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

      {beforeSubmit}

      <Button
        mode="contained"
        onPress={handleSubmit(handleSave)}
        style={styles.button}
        loading={isSubmitting}
        disabled={isSubmitting}
      >
        {submitLabel}
      </Button>

      {afterSubmit}
      </ScrollView>

      <BarcodeScannerModal
        visible={scannerVisible}
        onDismiss={() => setScannerVisible(false)}
        onScan={handleBarcodeScan}
      />

      <Snackbar
        visible={snackbarVisible}
        onDismiss={() => setSnackbarVisible(false)}
        duration={3000}
      >
        {snackbarMessage}
      </Snackbar>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { flex: 1, backgroundColor: '#fff' },
  container: { flex: 1, padding: 16, backgroundColor: '#fff' },
  imageSection: { marginBottom: 16, alignItems: 'center' },
  imageButtons: { flexDirection: 'row', gap: 16 },
  imgBtn: { flex: 1 },
  imagePreviewContainer: { position: 'relative', width: 200, height: 200, borderRadius: 12, overflow: 'hidden' },
  previewImage: { width: '100%', height: '100%' },
  removeImageBtn: { position: 'absolute', top: 4, right: 4, backgroundColor: 'rgba(0,0,0,0.5)', margin: 0 },
  input: { marginBottom: 16 },
  label: { marginBottom: 8 },
  dropdownContainer: { marginBottom: 16 },
  counterContainer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, paddingVertical: 8 },
  button: { marginTop: 16, marginBottom: 40, paddingVertical: 8 },
  iosPickerDoneBtn: { alignSelf: 'flex-end', marginTop: 4 },
});
