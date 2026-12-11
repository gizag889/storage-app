import React, { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { List, Divider, ActivityIndicator, Snackbar, useTheme } from 'react-native-paper';
import { router } from 'expo-router';
import { useExportCsv, useImportCsv } from '../../src/hooks/useCsv';

export default function SettingsScreen() {
  const theme = useTheme();
  const [snackbarVisible, setSnackbarVisible] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');

  const showToast = (message: string) => {
    setSnackbarMessage(message);
    setSnackbarVisible(true);
  };

  const exportCsv = useExportCsv(showToast);
  const importCsv = useImportCsv(showToast);

  const isPending = exportCsv.isPending || importCsv.isPending;

  return (
    <View style={styles.container}>
      <List.Section>
        <List.Subheader>マスター管理</List.Subheader>
        <List.Item
          title="場所管理"
          description="アイテムの保管場所を追加・編集します"
          left={(props) => <List.Icon {...props} icon="map-marker" />}
          onPress={() => router.push('/settings/locations')}
        />
        <Divider />
        <List.Item
          title="カテゴリー管理"
          description="アイテムの分類を追加・編集します"
          left={(props) => <List.Icon {...props} icon="shape" />}
          onPress={() => router.push('/settings/categories')}
          disabled={isPending}
        />
      </List.Section>

      <List.Section>
        <List.Subheader>データ管理</List.Subheader>
        <List.Item
          title="CSVエクスポート"
          description="全データをCSVファイルとして共有します"
          left={(props) => <List.Icon {...props} icon="export" />}
          right={(props) => exportCsv.isPending ? <ActivityIndicator {...props} size="small" /> : null}
          onPress={() => exportCsv.mutate()}
          disabled={isPending}
        />
        <Divider />
        <List.Item
          title="CSVインポート"
          description="CSVファイルからデータを一括登録します"
          left={(props) => <List.Icon {...props} icon="import" />}
          right={(props) => importCsv.isPending ? <ActivityIndicator {...props} size="small" /> : null}
          onPress={() => importCsv.mutate()}
          disabled={isPending}
        />
      </List.Section>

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
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
});
