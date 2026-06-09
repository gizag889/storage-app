import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, TouchableWithoutFeedback } from 'react-native';
import { Text, Button, useTheme, List, Chip, IconButton } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';

interface TutorialOverlayProps {
  visible: boolean;
  onDismiss: () => void;
}

export function TutorialOverlay({ visible, onDismiss }: TutorialOverlayProps) {
  const theme = useTheme();

  // アニメーション用変数
  const overlayOpacity = useRef(new Animated.Value(0)).current;
  const fingerOpacity = useRef(new Animated.Value(0)).current;
  const fingerX = useRef(new Animated.Value(120)).current;
  const fingerY = useRef(new Animated.Value(-30)).current;
  const fingerScale = useRef(new Animated.Value(1)).current;
  
  const itemSlideX = useRef(new Animated.Value(0)).current;
  const itemOpacity = useRef(new Animated.Value(1)).current;
  
  const detailOpacity = useRef(new Animated.Value(0)).current;
  const detailHeight = useRef(new Animated.Value(0)).current;
  
  const step1TextOpacity = useRef(new Animated.Value(1)).current;
  const step2TextOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.timing(overlayOpacity, {
        toValue: 1,
        duration: 300,
        useNativeDriver: false,
      }).start();

      const loop = Animated.loop(
        Animated.sequence([
          // 1. 初期状態にリセット
          Animated.parallel([
            Animated.timing(fingerOpacity, { toValue: 0, duration: 0, useNativeDriver: false }),
            Animated.timing(fingerX, { toValue: 110, duration: 0, useNativeDriver: false }), // 右上のアイコン付近
            Animated.timing(fingerY, { toValue: -30, duration: 0, useNativeDriver: false }),
            Animated.timing(fingerScale, { toValue: 1, duration: 0, useNativeDriver: false }),
            Animated.timing(itemSlideX, { toValue: 0, duration: 0, useNativeDriver: false }),
            Animated.timing(itemOpacity, { toValue: 1, duration: 0, useNativeDriver: false }),
            Animated.timing(detailOpacity, { toValue: 0, duration: 0, useNativeDriver: false }),
            Animated.timing(detailHeight, { toValue: 0, duration: 0, useNativeDriver: false }),
            Animated.timing(step1TextOpacity, { toValue: 1, duration: 0, useNativeDriver: false }),
            Animated.timing(step2TextOpacity, { toValue: 0, duration: 0, useNativeDriver: false }),
          ]),
          Animated.delay(500),
          
          // --- ステップ1: 表示切り替え ---
          // 指がヘッダーのアイコンに移動
          Animated.parallel([
            Animated.timing(fingerOpacity, { toValue: 1, duration: 300, useNativeDriver: false }),
            Animated.timing(fingerY, { toValue: 0, duration: 500, useNativeDriver: false }),
          ]),
          // 指がタップ
          Animated.timing(fingerScale, { toValue: 0.8, duration: 150, useNativeDriver: false }),
          // 詳細情報が展開される
          Animated.parallel([
            Animated.timing(detailHeight, { toValue: 36, duration: 300, useNativeDriver: false }),
            Animated.timing(detailOpacity, { toValue: 1, duration: 300, useNativeDriver: false }),
            Animated.timing(fingerScale, { toValue: 1, duration: 150, useNativeDriver: false }), // 指が離れる
          ]),
          Animated.delay(1200), // 切り替わった結果を見る

          // --- テキストの切り替え ---
          Animated.parallel([
            Animated.timing(step1TextOpacity, { toValue: 0, duration: 300, useNativeDriver: false }),
            Animated.timing(step2TextOpacity, { toValue: 1, duration: 300, useNativeDriver: false }),
          ]),

          // --- ステップ2: 長押し削除 ---
          // 指がアイテムに移動
          Animated.parallel([
            Animated.timing(fingerX, { toValue: 0, duration: 600, useNativeDriver: false }),
            Animated.timing(fingerY, { toValue: 130, duration: 600, useNativeDriver: false }),
          ]),
          // 指が長押し
          Animated.timing(fingerScale, { toValue: 0.8, duration: 150, useNativeDriver: false }),
          Animated.delay(500),

          // アイテムが左にスライドし、ゴミ箱が見える
          Animated.timing(itemSlideX, { toValue: -70, duration: 250, useNativeDriver: false }),
          Animated.delay(1000),

          // アイテムが完全に左にスライドして消える
          Animated.parallel([
            Animated.timing(itemSlideX, { toValue: -400, duration: 300, useNativeDriver: false }),
            Animated.timing(fingerOpacity, { toValue: 0, duration: 300, useNativeDriver: false }),
          ]),

          // ダミーアイテム自体をフェードアウト
          Animated.timing(itemOpacity, { toValue: 0, duration: 300, useNativeDriver: false }),
          Animated.delay(1000),
        ])
      );
      loop.start();

      return () => loop.stop();
    } else {
      Animated.timing(overlayOpacity, {
        toValue: 0,
        duration: 300,
        useNativeDriver: false,
      }).start();
    }
  }, [visible]);

  if (!visible) return null;

  return (
    <Animated.View style={[styles.overlay, { opacity: overlayOpacity }]}>
      <TouchableWithoutFeedback onPress={onDismiss}>
        <View style={styles.container}>
          
          <View style={styles.contentWrapper}>
            
            {/* メッセージ表示エリア */}
            <View style={styles.messageContainer}>
              <Animated.View style={[styles.messageBox, { opacity: step1TextOpacity }]}>
                <Text style={styles.title}>1. 表示の切り替え</Text>
                <Text style={styles.text}>右上のボタンをタップすると、メモなどの詳細表示を切り替えられます。</Text>
              </Animated.View>
              <Animated.View style={[styles.messageBox, { opacity: step2TextOpacity, position: 'absolute', top: 0, width: '100%' }]}>
                <Text style={styles.title}>2. アイテムの削除</Text>
                <Text style={styles.text}>アイテムを長押しすると、削除メニューが表示されます。</Text>
              </Animated.View>
            </View>

            {/* ダミー画面エリア */}
            <View style={styles.dummyScreen}>
              {/* ダミーヘッダー */}
              <View style={styles.dummyHeader}>
                <Text style={styles.dummyHeaderTitle}>在庫一覧</Text>
                <View style={{ flexDirection: 'row' }}>
                  <IconButton icon="format-list-text" size={24} iconColor="#000" />
                  <IconButton icon="refresh" size={24} iconColor="#000" />
                </View>
              </View>

              {/* ダミーアイテム */}
              <Animated.View style={{ opacity: itemOpacity }}>
                <View style={[styles.itemRowContainer, { zIndex: 1 }]}>
                  <View style={styles.deleteBackground}>
                    <IconButton icon="delete" iconColor="red" size={24} />
                  </View>
                  
                  <Animated.View style={[styles.itemContent, { transform: [{ translateX: itemSlideX }] }]}>
                    <List.Item
                      title="トイレットペーパー"
                      description={() => (
                        <View style={{ flexDirection: 'column', marginTop: 4 }}>
                          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                            <Chip compact style={{ marginRight: 8 }} icon="shape">日用品</Chip>
                            <Chip compact style={{ marginRight: 8 }} icon="map-marker">洗面所</Chip>
                          </View>
                          {/* 詳細情報（アニメーションで展開） */}
                          <Animated.View style={{ height: detailHeight, opacity: detailOpacity, overflow: 'hidden' }}>
                            <View style={{ flexDirection: 'row', marginTop: 8, flexWrap: 'wrap' }}>
                              <Text variant="bodySmall" style={{ color: 'gray', marginRight: 8, marginTop: 4 }}>メモ: 12ロール入り</Text>
                              <Chip compact style={{ marginRight: 8 }} icon="barcode">4901234567890</Chip>
                            </View>
                          </Animated.View>
                        </View>
                      )}
                      left={() => (
                        <View style={styles.listItemImageContainer}>
                          <MaterialCommunityIcons name="paper-roll" size={30} color="#999" />
                        </View>
                      )}
                      right={() => (
                        <View style={{ justifyContent: 'center', marginRight: 8 }}>
                          <Text style={{ fontSize: 16, fontWeight: 'bold', color: theme.colors.primary }}>数量: 5</Text>
                        </View>
                      )}
                    />
                  </Animated.View>
                </View>
              </Animated.View>

              {/* アニメーションする指アイコン */}
              <Animated.View 
                style={[
                  styles.finger, 
                  { 
                    opacity: fingerOpacity, 
                    transform: [
                      { translateX: fingerX },
                      { translateY: fingerY },
                      { scale: fingerScale }
                    ] 
                  }
                ]}
              >
                <MaterialCommunityIcons name="cursor-pointer" size={48} color="#fff" style={styles.fingerShadow} />
              </Animated.View>
            </View>

            <Button 
              mode="contained" 
              onPress={onDismiss} 
              style={styles.button} 
              buttonColor="#fff" 
              textColor={theme.colors.primary}
            >
              わかった
            </Button>
          </View>
        </View>
      </TouchableWithoutFeedback>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.85)',
    zIndex: 1000,
    elevation: 1000,
  },
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  contentWrapper: {
    width: '90%',
    maxWidth: 400,
    alignItems: 'center',
  },
  messageContainer: {
    width: '100%',
    height: 100, // 高さを固定して切り替え時のガタつきを防ぐ
    marginBottom: 24,
    position: 'relative',
  },
  messageBox: {
    alignItems: 'center',
    width: '100%',
  },
  title: {
    color: '#fff',
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  text: {
    color: '#fff',
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 24,
  },
  dummyScreen: {
    width: '100%',
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 40,
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  dummyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingLeft: 16,
    paddingRight: 4,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    height: 56,
  },
  dummyHeaderTitle: {
    fontSize: 18,
    fontWeight: '500',
  },
  itemRowContainer: {
    position: 'relative',
    backgroundColor: '#ffebee',
  },
  itemContent: {
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
    zIndex: 2,
  },
  deleteBackground: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: 70,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
  },
  listItemImageContainer: { 
    width: 60, 
    height: 60, 
    borderRadius: 8, 
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8, 
    marginLeft: 8, 
    alignSelf: 'center' 
  },
  finger: {
    position: 'absolute',
    left: '50%', // 基準を中央に
    top: 0,
    zIndex: 10,
  },
  fingerShadow: {
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowOffset: { width: 0, height: 4 },
    textShadowRadius: 8,
  },
  button: {
    width: '100%',
    borderRadius: 8,
    paddingVertical: 4,
  }
});
