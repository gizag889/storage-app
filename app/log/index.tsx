import React from 'react';
import { View, StyleSheet, FlatList, ActivityIndicator, Alert } from 'react-native';
import { List, Text, useTheme, IconButton } from 'react-native-paper';
import { formatDate } from '../../src/utils/date';
import { useLogs, useDeleteLog, useDeleteAllLogs } from '../../src/hooks/useLogs';
import { Stack } from 'expo-router';
import * as Haptics from 'expo-haptics';

export default function LogScreen() {
  const theme = useTheme();

  const { data, isPending, isError } = useLogs();
  const deleteLogMutation = useDeleteLog();
  const deleteAllLogsMutation = useDeleteAllLogs();

  const handleLongPress = (logId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    Alert.alert(
      'ログの削除',
      'このログを削除しますか？',
      [
        { text: 'キャンセル', style: 'cancel' },
        { 
          text: '削除', 
          style: 'destructive', 
          onPress: () => deleteLogMutation.mutate(logId) 
        }
      ]
    );
  };

  const handleClearAll = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    Alert.alert(
      '全ログの削除',
      'すべてのログを削除してもよろしいですか？\n※各アイテムの個別履歴は削除されません。',
      [
        { text: 'キャンセル', style: 'cancel' },
        { 
          text: 'すべて削除', 
          style: 'destructive', 
          onPress: () => deleteAllLogsMutation.mutate() 
        }
      ]
    );
  };

  if (isPending) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  if (isError) {
    return (
      <View style={styles.center}>
        <Text style={{ color: 'red' }}>データの読み込みに失敗しました</Text>
      </View>
    );
  }

  return (
    <>
      <Stack.Screen 
        options={{
          headerRight: () => (
            data && data.length > 0 ? (
              <IconButton 
                icon="delete-sweep" 
                iconColor={theme.colors.error} 
                onPress={handleClearAll}
                disabled={deleteAllLogsMutation.isPending}
              />
            ) : null
          )
        }}
      />
      <View style={styles.container}>
        {!data || data.length === 0 ? (
          <View style={styles.center}>
            <Text>記録されたログはありません。</Text>
          </View>
        ) : (
          <FlatList
            data={data}
            keyExtractor={item => item.id}
            renderItem={({ item }) => (
              <List.Item
                title={item.message}
                titleNumberOfLines={3}
                description={formatDate(item.created_at)}
                left={props => (
                  <List.Icon 
                    {...props} 
                    icon={item.log_type === 'low_stock' ? 'alert-circle' : 'bell-ring'} 
                    color={item.log_type === 'low_stock' ? theme.colors.error : theme.colors.primary} 
                  />
                )}
                onLongPress={() => handleLongPress(item.id)}
                style={styles.listItem}
              />
            )}
          />
        )}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8f9fa' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  listItem: {
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
});
