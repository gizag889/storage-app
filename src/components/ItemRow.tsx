import React, { useRef, useState } from 'react';
import { View, StyleSheet, Animated } from 'react-native';
import { List, Chip, Text, useTheme, IconButton } from 'react-native-paper';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { formatDate } from '../utils/date';
import { ItemWithRelations, ItemDisplayMode } from '../types';
import { QuantityCounter } from './QuantityCounter';
import { router } from 'expo-router';
import { DeleteConfirmDialog } from './DeleteConfirmDialog';

interface ItemRowProps {
  item: ItemWithRelations;
  displayMode: ItemDisplayMode;
  onPress: () => void;
  onDelete: (item: { id: string; name: string }) => Promise<void>;
  handleQuantityChange: (item: ItemWithRelations, newQuantity: number) => void;
}

export function ItemRow({ item, displayMode, onPress, onDelete, handleQuantityChange }: ItemRowProps) {
  const isDetailed = displayMode === 'detailed';
  const isMinimal = displayMode === 'minimal';
  const theme = useTheme();
  const slideAnim = useRef(new Animated.Value(0)).current;
  const [deleteDialogVisible, setDeleteDialogVisible] = useState(false);

  const handleLongPress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    
    // Slide left to reveal delete icon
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
        await onDelete({ id: item.id, name: item.name });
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
    <View style={[styles.itemRowContainer, { zIndex: 1 }]}>
      {/* Background action area */}
      <View style={styles.deleteBackground}>
        <IconButton 
          icon="delete" 
          iconColor="red" 
          size={24}
          style={styles.deleteIconButton}
          onPress={handleLongPress}
        />
      </View>
      
      <Animated.View style={{ transform: [{ translateX: slideAnim }], backgroundColor: '#fff', zIndex: 2 }}>
        <List.Item
          title={item.name}
          left={
            isMinimal
              ? undefined
              : () => (
                  <View style={styles.listItemImageContainer}>
                    {item.imageUri ? (
                      <Image source={{ uri: item.imageUri }} style={styles.listItemImage} contentFit="cover" />
                    ) : (
                      <View style={styles.listItemNoImage}>
                        <Text style={{ color: '#999', fontSize: 10 }}>No Image</Text>
                      </View>
                    )}
                  </View>
                )
          }
          description={
            isMinimal
              ? item.subtitle
                ? () => (
                    <Text variant="bodySmall" numberOfLines={1} style={styles.subtitle}>
                      {item.subtitle}
                    </Text>
                  )
                : undefined
              : () => (
                  <View>
                    {item.subtitle ? (
                      <Text variant="bodySmall" numberOfLines={1} style={styles.subtitle}>
                        {item.subtitle}
                      </Text>
                    ) : null}
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4, flexWrap: 'wrap' }}>
                      {item.categoryName && (
                        <Chip 
                          compact 
                          style={{ marginRight: 8, marginBottom: 4 }} 
                          icon="shape"
                          onPress={() => router.push({ pathname: '/', params: { q: item.categoryName } })}
                        >
                          {item.categoryName}
                        </Chip>
                      )}
                      {item.locationName && (
                        <Chip 
                          compact 
                          style={{ marginRight: 8, marginBottom: 4 }} 
                          icon="map-marker"
                          onPress={() => router.push({ pathname: '/', params: { q: item.locationName } })}
                        >
                          {item.locationName}
                        </Chip>
                      )}
                      {isDetailed && item.memo && (
                        <Text variant="bodySmall" numberOfLines={1} style={{ color: 'gray', marginRight: 8, marginBottom: 4 }}>
                          {item.memo}
                        </Text>
                      )}
                      {item.alarmAt && (
                        <Chip compact style={{ marginRight: 8, marginBottom: 4, backgroundColor: '#fff3e0' }} icon="bell">
                          {formatDate(item.alarmAt)}
                        </Chip>
                      )}
                      {isDetailed && item.barcode && (
                        <Chip compact style={{ marginRight: 8, marginBottom: 4 }} icon="barcode">
                          {item.barcode}
                        </Chip>
                      )}
                      <Text variant="bodySmall" style={{ color: 'gray', fontSize: 11, marginBottom: 4 }}>
                        更新: {formatDate(item.updatedAt)}
                      </Text>
                    </View>
                  </View>
                )
          }
          right={() => (
            <QuantityCounter 
              value={item.quantity} 
              onChange={(val) => handleQuantityChange(item, val)} 
              isAlert={item.quantity < item.minQuantity}
              targetValue={item.minQuantity}
            />
          )}
          onPress={onPress}
          onLongPress={handleLongPress}
          style={{ backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#f0f0f0' }}
        />
      </Animated.View>
      <DeleteConfirmDialog
        visible={deleteDialogVisible}
        title="アイテムの削除"
        itemName={item.name}
        warningMessage="一度消すと元に戻せません。"
        onConfirm={handleConfirmDelete}
        onCancel={handleCancelDelete}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  listItemImageContainer: { width: 60, height: 60, borderRadius: 8, overflow: 'hidden', marginRight: 8, marginLeft: 8, alignSelf: 'center', backgroundColor: '#f0f0f0' },
  listItemImage: { width: '100%', height: '100%' },
  listItemNoImage: { width: '100%', height: '100%', justifyContent: 'center', alignItems: 'center' },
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
  subtitle: {
    color: '#555',
    marginTop: 2,
    marginBottom: 2,
  },
});
