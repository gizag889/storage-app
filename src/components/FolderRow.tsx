import React, { useRef, useState } from 'react';
import { View, StyleSheet, Animated } from 'react-native';

import { List, Text, useTheme, IconButton } from 'react-native-paper';
import * as Haptics from 'expo-haptics';
import { formatDate } from '../utils/date';
import { Folder } from '../types';
import { DeleteConfirmDialog } from './DeleteConfirmDialog';

interface FolderRowProps {
  folder: Folder;
  onPress: () => void;
  onDelete: (folder: { id: string; name: string }) => Promise<void>;
}

export function FolderRow({ folder, onPress, onDelete }: FolderRowProps) {
  const theme = useTheme();
  const slideAnim = useRef(new Animated.Value(0)).current;
  const [deleteDialogVisible, setDeleteDialogVisible] = useState(false);

  const handleLongPress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    
    Animated.timing(slideAnim, {
      toValue: -70,
      duration: 250,
      useNativeDriver: true,
    }).start();

    setDeleteDialogVisible(true);
  };

  const handleCancelDelete = () => {
    setDeleteDialogVisible(false);
    Animated.timing(slideAnim, {
      toValue: 0,
      duration: 200,
      useNativeDriver: true,
    }).start();
  };

  const handleConfirmDelete = async () => {
    setDeleteDialogVisible(false);
    Animated.timing(slideAnim, {
      toValue: -500,
      duration: 200,
      useNativeDriver: true,
    }).start(async () => {
      try {
        await onDelete({ id: folder.id, name: folder.name });
      } catch (error) {
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }).start();
      }
    });
  };

  return (
    <View 
      style={styles.itemRowContainer} 
    >
      <View style={styles.deleteBackground}>
        <IconButton 
          icon="delete" 
          iconColor="red" 
          size={24}
          style={styles.deleteIconButton}
          onPress={handleLongPress}
        />
      </View>
      
      <Animated.View style={{ transform: [{ translateX: slideAnim }], backgroundColor: '#fff' }}>
        <List.Item
          title={folder.name}
          left={(props) => <List.Icon {...props} icon="folder" color={theme.colors.primary} />}
          description={() => (
            <Text variant="bodySmall" style={{ color: 'gray', fontSize: 11 }}>
              作成日: {formatDate(folder.createdAt)}
            </Text>
          )}
          right={(props) => <List.Icon {...props} icon="chevron-right" />}
          onPress={onPress}
          onLongPress={handleLongPress}
          style={{ backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#f0f0f0' }}
        />
      </Animated.View>
      <DeleteConfirmDialog
        visible={deleteDialogVisible}
        title="フォルダの削除"
        itemName={folder.name}
        warningMessage="このフォルダ内すべてのアイテムが削除されます。"
        onConfirm={handleConfirmDelete}
        onCancel={handleCancelDelete}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  itemRowContainer: {
    position: 'relative',
    backgroundColor: '#ffebee',
  },
  deleteBackground: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: 70,
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteIconButton: {
    margin: 0,
  },
});
