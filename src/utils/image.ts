import * as ImagePicker from 'expo-image-picker';
import { File, Directory, Paths } from 'expo-file-system';
import * as Crypto from 'expo-crypto';
import { Alert } from 'react-native';

export const saveImage = async (
  uri: string,
  onChange?: (uri: string) => void
): Promise<string | null> => {
  try {
    const imagesDir = new Directory(Paths.document, 'images');
    imagesDir.create({ intermediates: true, idempotent: true });

    const sourceFile = new File(uri);
    const rawExt = sourceFile.extension;
    const ext = /^\.[a-zA-Z0-9]{1,10}$/.test(rawExt) ? rawExt.toLowerCase() : '.jpg';
    const destFile = new File(imagesDir, `${Crypto.randomUUID()}${ext}`);

    sourceFile.copy(destFile);
    onChange?.(destFile.uri);
    return destFile.uri;
  } catch (e) {
    console.error('Failed to save image:', e);
    Alert.alert('エラー', '画像の保存に失敗しました');
    return null;
  }
};

export const imageFileExists = (uri: string | null | undefined): boolean => {
  if (!uri) return false;
  try {
    const file = new File(uri);
    return file.exists;
  } catch {
    return false;
  }
};

export const deleteImageFile = (uri: string | null | undefined): void => {
  if (!uri) return;
  try {
    const docUri = Paths.document.uri.endsWith('/')
      ? Paths.document.uri
      : `${Paths.document.uri}/`;
    if (!uri.startsWith(docUri)) return;

    const file = new File(uri);
    if (file.exists) {
      file.delete();
    }
  } catch (e) {
    console.error('Failed to delete image:', e);
  }
};

export const pickImage = async (
  onChange?: (uri: string) => void
): Promise<string | null> => {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    quality: 0.8,
  });
  if (!result.canceled && result.assets && result.assets.length > 0) {
    return await saveImage(result.assets[0].uri, onChange);
  }
  return null;
};

export const takePhoto = async (
  onChange?: (uri: string) => void
): Promise<string | null> => {
  const { status } = await ImagePicker.requestCameraPermissionsAsync();
  if (status !== 'granted') {
    Alert.alert('権限エラー', 'カメラへのアクセス許可が必要です');
    return null;
  }
  const result = await ImagePicker.launchCameraAsync({
    allowsEditing: true,
    quality: 0.8,
  });
  if (!result.canceled && result.assets && result.assets.length > 0) {
    return await saveImage(result.assets[0].uri, onChange);
  }
  return null;
};
