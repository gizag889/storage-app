import React, { useState, useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { TutorialOverlay } from '../src/components/TutorialOverlay';
import { FolderView } from '../src/components/FolderView';

export default function HomeScreen() {
  return <HomeScreenContent />;
}

function HomeScreenContent() {
  const { q } = useLocalSearchParams<{ q?: string }>();
  const [showTutorial, setShowTutorial] = useState(false);

  useEffect(() => {
    //useEffect の直下の関数自体を async にすることはReactの仕様上非推奨のため、内部で checkTutorial という async 関数を作って即座に呼び出しています。
    const checkTutorial = async () => {
      try {
        const hasSeen = await AsyncStorage.getItem('has_seen_tutorial');
        if (!hasSeen) {
          setShowTutorial(true);
        }
      } catch (err) {
        console.error('Failed to read tutorial status:', err);
      }
    };
    checkTutorial();
  }, []);

  const completeTutorial = async () => {
    setShowTutorial(false);
    try {
      await AsyncStorage.setItem('has_seen_tutorial', 'true');
    } catch (err) {
      console.error('Failed to save tutorial status:', err);
    }
  };

  const handleItemDelete = () => {
    if (showTutorial) {
      completeTutorial();
    }
  };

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
