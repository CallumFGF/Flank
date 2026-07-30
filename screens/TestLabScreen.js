import React, { useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet } from 'react-native';
import { AI_ARCHETYPES, simulateMatchup, simulateScoreMatchup, DEFAULT_RULES } from '../engine/flankEngine';

const ARCHETYPE_KEYS = Object.keys(AI_ARCHETYPES);
const GAMES_PER_MATCHUP = 40;
const RULESETS = {
  classic: { label: 'Classic', run: simulateMatchup },
  score: { label: 'Score Attack', run: simulateScoreMatchup },
};

// Interpolates between two colors for a 0..1 value.
function lerpColor(c1, c2, t) {
  const r = Math.round(c1[0] + (c2[0] - c1[0]) * t);
  const g = Math.round(c1[1] + (c2[1] - c1[1]) * t);
  const b = Math.round(c1[2] + (c2[2] - c1[2]) * t);
  return `rgb(${r},${g},${b})`;
}

// Win rate: 50% is a neutral gray-blue midpoint, drifting to red the further either row wins
// too much or too little (both extremes indicate a balance problem for that matchup).
function winRateColor(rate) {
  const dist = Math.abs(rate - 0.5) * 2; // 0 at 50%, 1 at 0% or 100%
  const good = [58, 74, 66];   // muted green
  const mid = [40, 40, 48];    // neutral panel gray
  const bad = [150, 45, 40];   // red
  if (dist < 0.5) return lerpColor(good, mid, dist * 2);
  return lerpColor(mid, bad, (dist - 0.5) * 2);
}

// Game length: color by distance from a "typical" band — very short or very long games (relative
// to the observed min/max in this run) are flagged, everything in the middle reads as neutral.
function lengthColor(rounds, min, max) {
  if (max <= min) return 'rgb(40,40,48)';
  const t = (rounds - min) / (max - min); // 0 = shortest, 1 = longest in this run
  const dist = Math.abs(t - 0.5) * 2;
  const mid = [40, 40, 48];
  const flag = [150, 110, 40]; // amber — flags outliers in either direction
  return lerpColor(mid, flag, Math.pow(dist, 1.5));
}

export default function TestLabScreen({ rules = DEFAULT_RULES }) {
  const [ruleset, setRuleset] = useState('classic');
  const [results, setResults] = useState(null); // { [aKey]: { [bKey]: matchupResult } }
  const [running, setRunning] = useState(false);

  function changeRuleset(next) {
    if (next === ruleset) return;
    setRuleset(next);
    setResults(null);
  }

  function runMatrix() {
    setRunning(true);
    const simulate = RULESETS[ruleset].run;
    // Defer to let the "Running..." state paint before the synchronous crunch below.
    setTimeout(() => {
      const matrix = {};
      for (const a of ARCHETYPE_KEYS) {
        matrix[a] = {};
        for (const b of ARCHETYPE_KEYS) {
          matrix[a][b] = simulate(a, b, GAMES_PER_MATCHUP, rules);
        }
      }
      setResults(matrix);
      setRunning(false);
    }, 30);
  }

  let minRounds = Infinity, maxRounds = -Infinity;
  if (results) {
    for (const a of ARCHETYPE_KEYS) for (const b of ARCHETYPE_KEYS) {
      const r = results[a][b].avgRounds;
      if (r < minRounds) minRounds = r;
      if (r > maxRounds) maxRounds = r;
    }
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>TEST LAB</Text>
      <Text style={styles.subtitle}>
        Simulate every archetype against every other (including mirror matches) under the current
        rules — hand size {rules.handSize}, range {rules.minWidth}-{rules.rangeCap}
        {ruleset === 'score' ? `, first to ${rules.pointsToWin} points` : ''}. {GAMES_PER_MATCHUP} games per matchup.
      </Text>

      <View style={styles.rulesetRow}>
        {Object.entries(RULESETS).map(([key, info]) => (
          <Pressable
            key={key}
            style={[styles.rulesetBtn, ruleset === key && styles.rulesetBtnActive]}
            onPress={() => changeRuleset(key)}
          >
            <Text style={[styles.rulesetBtnText, ruleset === key && styles.rulesetBtnTextActive]}>{info.label}</Text>
          </Pressable>
        ))}
      </View>

      <Pressable style={styles.runBtn} onPress={runMatrix} disabled={running}>
        <Text style={styles.runBtnText}>{running ? 'Running…' : results ? 'Re-run Matrix' : 'Run Matrix'}</Text>
      </Pressable>

      {results && (
        <>
          <Text style={styles.sectionLabel}>Win Rate (row's win % vs column)</Text>
          <Text style={styles.sectionHint}>Green ≈ balanced (~50%). Red = lopsided in either direction.</Text>
          <Matrix
            results={results}
            cellColor={(a, b) => winRateColor(results[a][b].aWinRate)}
            cellText={(a, b) => `${Math.round(results[a][b].aWinRate * 100)}`}
          />

          <Text style={styles.sectionLabel}>Avg Game Length (rounds)</Text>
          <Text style={styles.sectionHint}>Amber = unusually short or long relative to the rest of this matrix.</Text>
          <Matrix
            results={results}
            cellColor={(a, b) => lengthColor(results[a][b].avgRounds, minRounds, maxRounds)}
            cellText={(a, b) => results[a][b].avgRounds.toFixed(1)}
          />
        </>
      )}
    </ScrollView>
  );
}

function Matrix({ results, cellColor, cellText }) {
  return (
    <View style={styles.matrixWrap}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View>
          <View style={styles.matrixRow}>
            <View style={styles.headerCorner} />
            {ARCHETYPE_KEYS.map(b => (
              <View key={b} style={styles.headerCell}>
                <Text style={styles.headerText}>{AI_ARCHETYPES[b].label}</Text>
              </View>
            ))}
          </View>
          {ARCHETYPE_KEYS.map(a => (
            <View key={a} style={styles.matrixRow}>
              <View style={styles.rowHeaderCell}>
                <Text style={styles.headerText}>{AI_ARCHETYPES[a].label}</Text>
              </View>
              {ARCHETYPE_KEYS.map(b => (
                <View key={b} style={[styles.cell, { backgroundColor: cellColor(a, b) }]}>
                  <Text style={styles.cellText}>{cellText(a, b)}</Text>
                </View>
              ))}
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  content: { padding: 16, paddingBottom: 40 },
  title: { color: '#fff', fontSize: 26, fontWeight: '800', letterSpacing: 3, textAlign: 'center', marginBottom: 6 },
  subtitle: { color: '#888', fontSize: 12, textAlign: 'center', marginBottom: 16, paddingHorizontal: 4, lineHeight: 17 },
  rulesetRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  rulesetBtn: {
    flex: 1, paddingVertical: 8, borderRadius: 10, alignItems: 'center',
    backgroundColor: '#0d0d0d', borderWidth: 1, borderColor: '#1a1a1a',
  },
  rulesetBtnActive: { backgroundColor: '#fff', borderColor: '#fff' },
  rulesetBtnText: { color: '#888', fontSize: 12, fontWeight: '700' },
  rulesetBtnTextActive: { color: '#000' },
  runBtn: { backgroundColor: '#fff', borderRadius: 12, paddingVertical: 14, alignItems: 'center', marginBottom: 20 },
  runBtnText: { color: '#000', fontSize: 14, fontWeight: '800', letterSpacing: 1, textTransform: 'uppercase' },
  sectionLabel: { color: '#fff', fontSize: 13, fontWeight: '800', letterSpacing: 0.5, marginTop: 8, marginBottom: 2 },
  sectionHint: { color: '#777', fontSize: 11, marginBottom: 8 },
  matrixWrap: { marginBottom: 20, borderRadius: 10, overflow: 'hidden', borderWidth: 1, borderColor: '#1a1a1a' },
  matrixRow: { flexDirection: 'row' },
  headerCorner: { width: 90, height: 44, backgroundColor: '#0d0d0d', borderRightWidth: 1, borderBottomWidth: 1, borderColor: '#1a1a1a' },
  headerCell: {
    width: 62, height: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0d0d0d',
    borderRightWidth: 1, borderBottomWidth: 1, borderColor: '#1a1a1a', paddingHorizontal: 2,
  },
  rowHeaderCell: {
    width: 90, height: 44, alignItems: 'flex-start', justifyContent: 'center', backgroundColor: '#0d0d0d',
    borderRightWidth: 1, borderBottomWidth: 1, borderColor: '#1a1a1a', paddingHorizontal: 8,
  },
  headerText: { color: '#aaa', fontSize: 9, fontWeight: '700', textAlign: 'center' },
  cell: {
    width: 62, height: 44, alignItems: 'center', justifyContent: 'center',
    borderRightWidth: 1, borderBottomWidth: 1, borderColor: '#1a1a1a',
  },
  cellText: { color: '#fff', fontSize: 12, fontWeight: '700' },
});
