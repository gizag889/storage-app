import React, { useMemo } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Text, useTheme, Icon } from 'react-native-paper';
import { router } from 'expo-router';
import { useAllFolders } from '../hooks/useFolders';

interface FolderBreadcrumbsProps {
  currentFolderId: string | null;
}

export function FolderBreadcrumbs({ currentFolderId }: FolderBreadcrumbsProps) {
  const theme = useTheme();
  const { data: allFolders, isPending } = useAllFolders();

  const path = useMemo(() => {
    if (!allFolders) return [{ id: null, name: 'ホーム' }];

    const folderMap = new Map(allFolders.map(f => [f.id, f]));
    const currentPath: { id: string | null; name: string }[] = [];

    let currentId = currentFolderId;
    while (currentId) {
      const folder = folderMap.get(currentId);
      if (folder) {
        currentPath.unshift({ id: folder.id, name: folder.name });
        currentId = folder.parentId;
      } else {
        break;
      }
    }

    currentPath.unshift({ id: null, name: 'ホーム' });
    return currentPath;
  }, [allFolders, currentFolderId]);

  if (isPending) {
    return <View style={styles.container} />; // 読み込み中は空枠を表示
  }

  return (
    <View style={styles.container}>
      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {path.map((segment, index) => {
          const isLast = index === path.length - 1;
          return (
            <View key={segment.id || 'home'} style={styles.segment}>
              <TouchableOpacity
                onPress={() => {
                  if (isLast) return;
                  if (segment.id === null) {
                    router.dismissTo('/');
                  } else {
                    router.dismissTo({
                      pathname: '/folder/[id]',
                      params: { id: segment.id },
                    });
                  }
                }}
                style={styles.touchable}
                disabled={isLast}
              >
                <Text 
                  style={[
                    styles.text,
                    { color: isLast ? theme.colors.onSurface : theme.colors.primary },
                    isLast && styles.lastText
                  ]}
                  numberOfLines={1}
                >
                  {segment.name}
                </Text>
              </TouchableOpacity>
              {!isLast && (
                <Icon source="chevron-right" size={16} color={theme.colors.outline} />
              )}
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 40,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    justifyContent: 'center',
  },
  scrollContent: {
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  segment: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  touchable: {
    paddingVertical: 4,
    paddingHorizontal: 4,
  },
  text: {
    fontSize: 14,
  },
  lastText: {
    fontWeight: 'bold',
  }
});
