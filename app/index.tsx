import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useTutorial } from '../src/hooks/useTutorial';
import { TutorialOverlay } from '../src/components/TutorialOverlay';
import { FolderView } from '../src/components/FolderView';

export default function HomeScreen() {
  return <HomeScreenContent />;
}

function HomeScreenContent() {
  const { q } = useLocalSearchParams<{ q?: string }>();
  const { showTutorial, completeTutorial, handleItemDelete } = useTutorial();

  return (
    <View style={styles.container}>
      <FolderView 
        folderId={null} 
        initialSearchQuery={q} 
        onItemDeleteCallback={handleItemDelete} 
      />
      <TutorialOverlay 
        visible={showTutorial} 
        onDismiss={completeTutorial} 
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8f9fa' }
});
