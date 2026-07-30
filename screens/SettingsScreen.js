import React from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet } from 'react-native';
import { AI_ARCHETYPES } from '../engine/flankEngine';

const HAND_SIZE_MIN = 3, HAND_SIZE_MAX = 10;
const MIN_WIDTH_MIN = 1, MIN_WIDTH_MAX = 6;
const RANGE_CAP_MIN = 4, RANGE_CAP_MAX = 12;
const POINTS_TO_WIN_MIN = 3, POINTS_TO_WIN_MAX = 25;

export default function SettingsScreen({ aiKey, onChange, rules, onRulesChange }) {
  function updateRule(key, value) {
    const next = { ...rules, [key]: value };
    // Keep the floor/ceiling from ever inverting on each other.
    if (next.minWidth > next.rangeCap) {
      if (key === 'minWidth') next.rangeCap = next.minWidth;
      else next.minWidth = next.rangeCap;
    }
    onRulesChange(next);
  }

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

      <Text style={styles.sectionTitle}>GAME RULES</Text>
      <Text style={styles.subtitle}>Tune the core rules. Changes apply to new games and to the Test Lab matrix.</Text>

      <View style={styles.rulesCard}>
        <RuleStepper
          label="Hand size" desc="Cards dealt to each side at the start."
          value={rules.handSize} min={HAND_SIZE_MIN} max={HAND_SIZE_MAX}
          onChange={(v) => updateRule('handSize', v)}
        />
        <RuleStepper
          label="Min range width" desc="Narrowest legal gap between two range cards."
          value={rules.minWidth} min={MIN_WIDTH_MIN} max={MIN_WIDTH_MAX}
          onChange={(v) => updateRule('minWidth', v)}
        />
        <RuleStepper
          label="Max range width" desc="Widest legal gap between two range cards."
          value={rules.rangeCap} min={RANGE_CAP_MIN} max={RANGE_CAP_MAX}
          onChange={(v) => updateRule('rangeCap', v)}
        />
        <RuleStepper
          label="Points to win" desc="Score Attack mode only — first side to reach this wins."
          value={rules.pointsToWin} min={POINTS_TO_WIN_MIN} max={POINTS_TO_WIN_MAX}
          onChange={(v) => updateRule('pointsToWin', v)}
        />
      </View>
    </ScrollView>
  );
}

function RuleStepper({ label, desc, value, min, max, onChange }) {
  return (
    <View style={styles.stepperRow}>
      <View style={{ flex: 1 }}>
        <Text style={styles.stepperLabel}>{label}</Text>
        <Text style={styles.stepperDesc}>{desc}</Text>
      </View>
      <View style={styles.stepperControls}>
        <Pressable
          style={[styles.stepperBtn, value <= min && styles.stepperBtnDisabled]}
          disabled={value <= min}
          onPress={() => onChange(value - 1)}
        >
          <Text style={styles.stepperBtnText}>−</Text>
        </Pressable>
        <Text style={styles.stepperValue}>{value}</Text>
        <Pressable
          style={[styles.stepperBtn, value >= max && styles.stepperBtnDisabled]}
          disabled={value >= max}
          onPress={() => onChange(value + 1)}
        >
          <Text style={styles.stepperBtnText}>+</Text>
        </Pressable>
      </View>
    </View>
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
  sectionTitle: {
    color: '#fff', fontSize: 18, fontWeight: '800', letterSpacing: 2, textAlign: 'center',
    marginTop: 24, marginBottom: 6,
  },
  rulesCard: {
    backgroundColor: '#0d0d0d', borderRadius: 12, padding: 14, borderWidth: 1, borderColor: '#1a1a1a',
  },
  stepperRow: {
    flexDirection: 'row', alignItems: 'center', paddingVertical: 10,
    borderBottomWidth: 1, borderBottomColor: '#1a1a1a',
  },
  stepperLabel: { color: '#ccc', fontSize: 14, fontWeight: '700' },
  stepperDesc: { color: '#777', fontSize: 11, marginTop: 2, lineHeight: 15 },
  stepperControls: { flexDirection: 'row', alignItems: 'center', gap: 10, marginLeft: 10 },
  stepperBtn: {
    width: 30, height: 30, borderRadius: 8, backgroundColor: '#1a1a1a',
    alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#333',
  },
  stepperBtnDisabled: { opacity: 0.35 },
  stepperBtnText: { color: '#fff', fontSize: 16, fontWeight: '800' },
  stepperValue: { color: '#fff', fontSize: 15, fontWeight: '800', minWidth: 20, textAlign: 'center' },
});
