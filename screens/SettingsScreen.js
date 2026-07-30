import React from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet } from 'react-native';
import { AI_ARCHETYPES } from '../engine/flankEngine';

export default function SettingsScreen({ aiKey, onChange }) {
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>OPPONENT</Text>
      <Text style={styles.subtitle}>Choose who you're playing against. "Optimised" is the strongest tested opponent.</Text>

      {Object.entries(AI_ARCHETYPES).map(([key, info]) => {
        const active = aiKey === key;
        return (
          <Pressable
            key={key}
            style={[styles.option, active && styles.optionActive]}
            onPress={() => onChange(key)}
          >
            <View style={{ flex: 1 }}>
              <View style={styles.optionHeader}>
                <Text style={[styles.optionLabel, active && styles.optionLabelActive]}>{info.label}</Text>
                {key === 'pair_hunter' && <Text style={styles.recommended}>RECOMMENDED</Text>}
              </View>
              <Text style={styles.optionDesc}>{info.desc}</Text>
            </View>
            <View style={[styles.radio, active && styles.radioActive]}>
              {active && <View style={styles.radioDot} />}
            </View>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  content: { padding: 16, paddingBottom: 40 },
  title: { color: '#fff', fontSize: 26, fontWeight: '800', letterSpacing: 3, textAlign: 'center', marginBottom: 6 },
  subtitle: { color: '#888', fontSize: 12, textAlign: 'center', marginBottom: 20, paddingHorizontal: 10, lineHeight: 17 },
  option: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#0d0d0d', borderRadius: 12,
    padding: 14, marginBottom: 10, borderWidth: 1, borderColor: '#1a1a1a',
  },
  optionActive: { borderColor: '#fff' },
  optionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  optionLabel: { color: '#ccc', fontSize: 15, fontWeight: '700' },
  optionLabelActive: { color: '#fff' },
  recommended: { color: '#d9a441', fontSize: 9, fontWeight: '800', letterSpacing: 0.5 },
  optionDesc: { color: '#777', fontSize: 12, marginTop: 3, lineHeight: 16 },
  radio: {
    width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: '#444',
    alignItems: 'center', justifyContent: 'center', marginLeft: 10,
  },
  radioActive: { borderColor: '#fff' },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#fff' },
});
