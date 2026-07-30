import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, Alert } from 'react-native';
import { loadStats, resetStats } from '../engine/storage';

export default function AccountScreen({ focusKey }) {
  const [stats, setStats] = useState(null);

  const refresh = useCallback(() => { loadStats().then(setStats); }, []);
  useEffect(() => { refresh(); }, [focusKey, refresh]);

  if (!stats) {
    return <View style={styles.container}><Text style={styles.loading}>Loading…</Text></View>;
  }

  const winRate = stats.gamesPlayed > 0 ? Math.round((stats.wins / stats.gamesPlayed) * 100) : 0;
  const avgRounds = stats.gamesPlayed > 0 ? (stats.roundsPlayed / stats.gamesPlayed).toFixed(1) : '0';
  const totalPlays = stats.widePlays + stats.narrowPlays + stats.midPlays;
  const pct = (n) => totalPlays > 0 ? Math.round((n / totalPlays) * 100) : 0;
  const pierceRate = stats.pierceAttempts > 0 ? Math.round((stats.pierceHits / stats.pierceAttempts) * 100) : 0;

  let styleLabel = 'Balanced';
  if (totalPlays >= 5) {
    if (pct(stats.widePlays) >= 45) styleLabel = 'Wide Player';
    else if (pct(stats.narrowPlays) >= 45) styleLabel = 'Cautious / Narrow';
    else styleLabel = 'Balanced';
  }

  function handleReset() {
    Alert.alert('Reset stats?', 'This clears your win/loss record and play-style history.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Reset', style: 'destructive', onPress: async () => setStats(await resetStats()) },
    ]);
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>ACCOUNT</Text>

      <View style={styles.bigStatRow}>
        <BigStat value={stats.wins} label="Wins" color="#5a8f7b" />
        <BigStat value={stats.losses} label="Losses" color="#c0392b" />
        <BigStat value={stats.draws} label="Draws" color="#888" />
      </View>

      <View style={styles.card}>
        <Row label="Games played" value={stats.gamesPlayed} />
        <Row label="Win rate" value={`${winRate}%`} />
        <Row label="Avg rounds / game" value={avgRounds} />
      </View>

      <Text style={styles.sectionLabel}>Play Style</Text>
      <View style={styles.card}>
        <Text style={styles.styleTag}>{styleLabel}</Text>
        <BarRow label="Wide plays (7+)" pct={pct(stats.widePlays)} count={stats.widePlays} />
        <BarRow label="Mid plays (4-6)" pct={pct(stats.midPlays)} count={stats.midPlays} />
        <BarRow label="Narrow plays (2-3)" pct={pct(stats.narrowPlays)} count={stats.narrowPlays} />
      </View>

      <Text style={styles.sectionLabel}>Gambits</Text>
      <View style={styles.card}>
        <Row label="Pierce attempts" value={stats.pierceAttempts} />
        <Row label="Pierce hit rate" value={stats.pierceAttempts > 0 ? `${pierceRate}%` : '—'} />
        <Row label="Suit bonuses earned" value={stats.suitBonusesEarned} />
      </View>

      <Pressable style={styles.resetBtn} onPress={handleReset}>
        <Text style={styles.resetBtnText}>Reset Stats</Text>
      </Pressable>
    </ScrollView>
  );
}

function BigStat({ value, label, color }) {
  return (
    <View style={styles.bigStat}>
      <Text style={[styles.bigStatValue, { color }]}>{value}</Text>
      <Text style={styles.bigStatLabel}>{label}</Text>
    </View>
  );
}
function Row({ label, value }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}
function BarRow({ label, pct, count }) {
  return (
    <View style={styles.barRowWrap}>
      <View style={styles.barRowHeader}>
        <Text style={styles.rowLabel}>{label}</Text>
        <Text style={styles.rowValue}>{count}</Text>
      </View>
      <View style={styles.barTrack}>
        <View style={[styles.barFill, { width: `${pct}%` }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  content: { padding: 16, paddingBottom: 40 },
  loading: { color: '#666', textAlign: 'center', marginTop: 40 },
  title: { color: '#fff', fontSize: 26, fontWeight: '800', letterSpacing: 3, textAlign: 'center', marginBottom: 18 },
  bigStatRow: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: 18 },
  bigStat: { alignItems: 'center' },
  bigStatValue: { fontSize: 32, fontWeight: '800' },
  bigStatLabel: { color: '#888', fontSize: 11, letterSpacing: 0.5, marginTop: 2 },
  sectionLabel: { color: '#888', fontSize: 11, letterSpacing: 1, textTransform: 'uppercase', marginTop: 16, marginBottom: 6 },
  card: { backgroundColor: '#0d0d0d', borderRadius: 12, padding: 14, borderWidth: 1, borderColor: '#1a1a1a' },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 },
  rowLabel: { color: '#aaa', fontSize: 13 },
  rowValue: { color: '#fff', fontSize: 13, fontWeight: '700' },
  styleTag: {
    color: '#000', backgroundColor: '#fff', alignSelf: 'flex-start', paddingHorizontal: 10,
    paddingVertical: 4, borderRadius: 12, fontSize: 12, fontWeight: '800', marginBottom: 10,
  },
  barRowWrap: { marginTop: 8 },
  barRowHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  barTrack: { height: 6, backgroundColor: '#1a1a1a', borderRadius: 3, overflow: 'hidden' },
  barFill: { height: 6, backgroundColor: '#fff', borderRadius: 3 },
  resetBtn: { marginTop: 24, alignItems: 'center', paddingVertical: 10 },
  resetBtnText: { color: '#555', fontSize: 12, fontWeight: '600', letterSpacing: 0.5 },
});
