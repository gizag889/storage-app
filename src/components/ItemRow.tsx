import React, { useRef } from 'react';
import { View, StyleSheet, Alert, Animated } from 'react-native';
import { List, Chip, Text, useTheme, IconButton } from 'react-native-paper';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { formatDate } from '../utils/date';
import { ItemWithRelations } from '../types';
import { QuantityCounter } from './QuantityCounter';
import { router } from 'expo-router';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Reanimated, { useSharedValue, useAnimatedStyle, withSpring, runOnJS, withTiming } from 'react-native-reanimated';
import { useDnD } from '../contexts/DnDContext';
import { useMoveItemToFolder } from '../hooks/useItems';

interface ItemRowProps {
  item: ItemWithRelations;
  isDetailed: boolean;
  onPress: () => void;
  onDelete: (item: { id: string; name: string }) => Promise<void>;
  handleQuantityChange: (item: ItemWithRelations, newQuantity: number) => void;
}

export function ItemRow({ item, isDetailed, onPress, onDelete, handleQuantityChange }: ItemRowProps) {
  const theme = useTheme();
  const slideAnim = useRef(new Animated.Value(0)).current;
  const { folderLayouts, setActiveFolderId, activeFolderId, scrollY } = useDnD();
  const moveItemMutation = useMoveItemToFolder();

  const isDragging = useSharedValue(false);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const startY = useSharedValue(0);

  const checkHoverFolder = (y: number) => {
    let hoveredId: string | null = null;
    folderLayouts.current.forEach((folder) => {
      // flatlist の Y座標 + スクロール量で絶対Yを推定するか、
      // 登録時の absoluteY を使います
      const top = folder.absoluteY;
      const bottom = top + folder.layout.height;
      if (y >= top && y <= bottom) {
        hoveredId = folder.id;
      }
    });
    setActiveFolderId(hoveredId);
    return hoveredId;
  };

  const finalizeDrop = (hoveredId: string | null) => {
    setActiveFolderId(null);
    if (hoveredId) {
      moveItemMutation.mutate({ itemId: item.id, newFolderId: hoveredId });
    }
  };

  const panGesture = Gesture.Pan()
    .activateAfterLongPress(300)
    .onStart((e) => {
      isDragging.value = true;
      startY.value = e.absoluteY;
    })
    .onUpdate((e) => {
      translateX.value = e.translationX;
      translateY.value = e.translationY;
      runOnJS(checkHoverFolder)(e.absoluteY);
    })
    .onEnd((e) => {
      isDragging.value = false;
      translateX.value = withSpring(0);
      translateY.value = withSpring(0);
      const hoveredId = runOnJS(checkHoverFolder)(e.absoluteY) as unknown as string | null;
      runOnJS(finalizeDrop)(hoveredId);
    });

  const animatedStyle = useAnimatedStyle(() => {
    return {
      transform: [
        { translateX: translateX.value },
        { translateY: translateY.value },
      ],
      zIndex: isDragging.value ? 1000 : 1,
      elevation: isDragging.value ? 10 : 0,
      opacity: isDragging.value ? 0.7 : 1,
    };
  });

  const handleLongPress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    
    // Slide left to reveal delete icon
    Animated.timing(slideAnim, {
      toValue: -70,
      duration: 250,
      useNativeDriver: true,
    }).start();

    Alert.alert(
      'アイテムの削除',
      `「${item.name}」を削除してもよろしいですか？`,
      [
        { 
          text: 'キャンセル', 
          style: 'cancel',
          onPress: () => {
            // Slide back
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
            // Slide completely off-screen first for a smooth animation
            Animated.timing(slideAnim, {
              toValue: -500,
              duration: 200,
              useNativeDriver: true,
            }).start(async () => {
              try {
                await onDelete({ id: item.id, name: item.name });
              } catch (error) {
                // If deletion fails, slide back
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
      
      {/* Foreground sliding container */}
      <Animated.View style={{ transform: [{ translateX: slideAnim }], backgroundColor: '#fff', zIndex: 2 }}>
        <GestureDetector gesture={panGesture}>
          <Reanimated.View style={animatedStyle}>
            <List.Item
          title={item.name}
          left={() => (
            <View style={styles.listItemImageContainer}>
              {item.imageUri ? (
                <Image source={{ uri: item.imageUri }} style={styles.listItemImage} contentFit="cover" />
              ) : (
                <View style={styles.listItemNoImage}>
                  <Text style={{color: '#999', fontSize: 10}}>No Image</Text>
                </View>
              )}
            </View>
          )}
          description={() => (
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
          )}
          right={() => (
            <QuantityCounter 
              value={item.quantity} 
              onChange={(val) => handleQuantityChange(item, val)} 
              isAlert={item.quantity < item.minQuantity}
              targetValue={item.minQuantity}
            />
          )}
          onPress={onPress}
          style={{ backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#f0f0f0' }}
        />
          </Reanimated.View>
        </GestureDetector>
      </Animated.View>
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
});
