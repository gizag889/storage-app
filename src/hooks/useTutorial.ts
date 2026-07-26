import { useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export function useTutorial() {
  const [showTutorial, setShowTutorial] = useState(false);

  useEffect(() => {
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

  //itemを削除するたびに呼ばれるが、パフォーマンス的には問題なし。
  const handleItemDelete = () => {
    if (showTutorial) {
      completeTutorial();
    }
  };

  return {
    showTutorial,
    completeTutorial,
    handleItemDelete,
  };
}
