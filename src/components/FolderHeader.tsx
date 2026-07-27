import React from 'react';
import { View } from 'react-native';
import { IconButton } from 'react-native-paper';
import { Stack } from 'expo-router';
import * as Haptics from 'expo-haptics';

export type FolderHeaderProps = {
  folderId: string | null;
  folderName?: string;
  isDetailed: boolean;
  onToggleDetailed: () => void;
  onRefresh: () => void;
  isFetching?: boolean;
};

export function FolderHeader({
  folderId,
  folderName,
  isDetailed,
  onToggleDetailed,
  onRefresh,
  isFetching = false,
}: FolderHeaderProps) {
  const handleToggleDetailed = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    onToggleDetailed();
  };

  const handleRefresh = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    onRefresh();
  };

  return (
    <Stack.Screen
      options={{
        ...(folderId ? { title: folderName || 'フォルダ' } : {}),
        headerRight: () => (
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <IconButton
              icon={isDetailed ? 'format-list-bulleted' : 'format-list-text'}
              onPress={handleToggleDetailed}
              accessibilityLabel={isDetailed ? "簡易表示に切り替え" : "詳細表示に切り替え"}
            />
            <IconButton
              icon="refresh"
              onPress={handleRefresh}
              disabled={isFetching}
            />
          </View>
        ),
      }}
    />
  );
}
