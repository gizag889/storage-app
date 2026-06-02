import React, { useRef, useEffect } from 'react';
import { View, StyleSheet, Alert, Animated } from 'react-native';
import { useDnD } from '../contexts/DnDContext';
import { List, Text, useTheme, IconButton } from 'react-native-paper';
import * as Haptics from 'expo-haptics';
import { formatDate } from '../utils/date';
import { Folder } from '../types';

interface FolderRowProps {
  folder: Folder;
  onPress: () => void;
  onDelete: (folder: { id: string; name: string }) => Promise<void>;
}

export function FolderRow({ folder, onPress, onDelete }: FolderRowProps) {
  const theme = useTheme();
  const slideAnim = useRef(new Animated.Value(0)).current;
  const viewRef = useRef<View>(null);
  const { activeFolderId, registerFolderLayout, unregisterFolderLayout } = useDnD();
  const isHovered = activeFolderId === folder.id;

  useEffect(() => {
    return () => {
      unregisterFolderLayout(folder.id);
    };
  }, [folder.id]);

  const handleLongPress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    
    Animated.timing(slideAnim, {
      toValue: -70,
      duration: 250,
      useNativeDriver: true,
    }).start();

    Alert.alert(
      'フォルダの削除',
      `「${folder.name}」を削除してもよろしいですか？`,
      [
        { 
          text: 'キャンセル', 
          style: 'cancel',
          onPress: () => {
            Animated.timing(slideAnim, {
              toValue: 0,
              duration: 200,
              useNativeDriver: true,
            }).start();
          }
        },
        { 
          text: '削除', 
          style: 'destructive',
          onPress: async () => {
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
          }
        }
      ],
      { cancelable: false }
    );
  };

  const measureLayout = () => {
    if (viewRef.current) {
      viewRef.current.measure((x, y, width, height, pageX, pageY) => {
        // registerFolderLayout takes (id, layout, absoluteY)
        registerFolderLayout(folder.id, { x, y, width, height }, pageY);
      });
    }
  };

  return (
    <View 
      style={styles.itemRowContainer} 
      ref={viewRef}
      onLayout={measureLayout}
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
      
      <Animated.View style={{ transform: [{ translateX: slideAnim }], backgroundColor: isHovered ? theme.colors.elevation.level3 : '#fff' }}>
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
          style={{ backgroundColor: isHovered ? theme.colors.elevation.level3 : '#fff', borderBottomWidth: 1, borderBottomColor: '#f0f0f0' }}
        />
      </Animated.View>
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
