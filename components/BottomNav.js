import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';

const TABS = [
  { key: 'game', label: 'Play', icon: '♠' },
  { key: 'account', label: 'Account', icon: '◍' },
  { key: 'settings', label: 'Opponent', icon: '⚙' },
  { key: 'lab', label: 'Test Lab', icon: '▦' },
  { key: 'howto', label: 'How to Play', icon: '?' },
];

export default function BottomNav({ active, onChange }) {
  return (
    <View style={styles.wrap}>
      {TABS.map(tab => {
        const isActive = active === tab.key;
        return (
          <Pressable key={tab.key} style={styles.tab} onPress={() => onChange(tab.key)}>
            <Text style={[styles.icon, isActive && styles.iconActive]}>{tab.icon}</Text>
            <Text style={[styles.label, isActive && styles.labelActive]}>{tab.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: '#1a1a1a',
    backgroundColor: '#000',
    paddingBottom: 22,
    paddingTop: 8,
  },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 4 },
  icon: { color: '#555', fontSize: 18, marginBottom: 2 },
  iconActive: { color: '#fff' },
  label: { color: '#555', fontSize: 10, fontWeight: '600', letterSpacing: 0.3 },
  labelActive: { color: '#fff' },
});
