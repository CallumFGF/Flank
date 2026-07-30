import React, { useState, useEffect } from 'react';
import { View, StyleSheet, SafeAreaView, StatusBar } from 'react-native';
import BottomNav from './components/BottomNav';
import GameScreen from './screens/GameScreen';
import AccountScreen from './screens/AccountScreen';
import SettingsScreen from './screens/SettingsScreen';
import HowToPlayScreen from './screens/HowToPlayScreen';
import TestLabScreen from './screens/TestLabScreen';
import { loadSettings, saveSettings } from './engine/storage';

export default function App() {
  const [screen, setScreen] = useState('game');
  const [aiKey, setAiKey] = useState('pair_hunter');
  const [rules, setRules] = useState({ handSize: 6, minWidth: 2, rangeCap: 10, pointsToWin: 10 });
  const [ready, setReady] = useState(false);

  useEffect(() => {
    loadSettings().then(s => {
      setAiKey(s.aiArchetype);
      setRules({ handSize: s.handSize, minWidth: s.minWidth, rangeCap: s.rangeCap, pointsToWin: s.pointsToWin });
      setReady(true);
    });
  }, []);

  function handleAiChange(key) {
    setAiKey(key);
    saveSettings({ aiArchetype: key, ...rules });
  }

  function handleRulesChange(nextRules) {
    setRules(nextRules);
    saveSettings({ aiArchetype: aiKey, ...nextRules });
  }

  if (!ready) {
    return <View style={styles.root} />;
  }

  return (
    <SafeAreaView style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor="#000" />
      <View style={styles.screenArea}>
        {screen === 'game' && <GameScreen aiKey={aiKey} rules={rules} />}
        {screen === 'account' && <AccountScreen focusKey={screen} />}
        {screen === 'settings' && (
          <SettingsScreen aiKey={aiKey} onChange={handleAiChange} rules={rules} onRulesChange={handleRulesChange} />
        )}
        {screen === 'lab' && <TestLabScreen rules={rules} />}
        {screen === 'howto' && <HowToPlayScreen />}
      </View>
      <BottomNav active={screen} onChange={setScreen} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000' },
  screenArea: { flex: 1 },
});
