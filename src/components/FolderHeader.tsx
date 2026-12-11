import React from 'react';
import { View } from 'react-native';
import { IconButton } from 'react-native-paper';
import { Stack } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { ItemDisplayMode } from '../types';

export type FolderHeaderProps = {
  folderId: string | null;
  folderName?: string;
  displayMode: ItemDisplayMode;
  onCycleDisplayMode: () => void;
  onRefresh: () => void;
  isFetching?: boolean;
};

const DISPLAY_MODE_ICON: Record<ItemDisplayMode, string> = {
  detailed: 'format-list-text',
  compact: 'format-list-bulleted',
  minimal: 'view-headline',
};

const NEXT_DISPLAY_MODE_LABEL: Record<ItemDisplayMode, string> = {
  compact: '詳細表示に切り替え',
  detailed: '最小表示に切り替え',
  minimal: '簡易表示に切り替え',
};

export function FolderHeader({
  folderId,
  folderName,
  displayMode,
  onCycleDisplayMode,
  onRefresh,
  isFetching = false,
}: FolderHeaderProps) {
  const handleCycleDisplayMode = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    onCycleDisplayMode();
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
              icon={DISPLAY_MODE_ICON[displayMode]}
              onPress={handleCycleDisplayMode}
              accessibilityLabel={NEXT_DISPLAY_MODE_LABEL[displayMode]}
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
