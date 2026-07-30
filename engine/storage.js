import AsyncStorage from '@react-native-async-storage/async-storage';

const STATS_KEY = '@flank_stats_v1';
const SETTINGS_KEY = '@flank_settings_v1';

const DEFAULT_STATS = {
  gamesPlayed: 0,
  wins: 0,
  losses: 0,
  draws: 0,
  roundsPlayed: 0,
  // play-style tallies (counts of each kind of play the user has made)
  widePlays: 0,      // width >= 7
  narrowPlays: 0,    // width 2-3
  midPlays: 0,       // width 4-6
  pierceAttempts: 0,
  pierceHits: 0,
  suitBonusesEarned: 0,
};

export async function loadStats() {
  try {
    const raw = await AsyncStorage.getItem(STATS_KEY);
    if (!raw) return { ...DEFAULT_STATS };
    return { ...DEFAULT_STATS, ...JSON.parse(raw) };
  } catch (e) {
    return { ...DEFAULT_STATS };
  }
}

export async function saveStats(stats) {
  try {
    await AsyncStorage.setItem(STATS_KEY, JSON.stringify(stats));
  } catch (e) {
    // ignore write failures - stats are non-critical
  }
}

export async function resetStats() {
  await saveStats({ ...DEFAULT_STATS });
  return { ...DEFAULT_STATS };
}

const DEFAULT_SETTINGS = {
  aiArchetype: 'pair_hunter',
  handSize: 6,
  minWidth: 2,
  rangeCap: 10,
  pointsToWin: 10,
};

export async function loadSettings() {
  try {
    const raw = await AsyncStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch (e) {
    return { ...DEFAULT_SETTINGS };
  }
}

export async function saveSettings(settings) {
  try {
    await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch (e) {
    // ignore
  }
}

// Classify a play's width into a play-style bucket, and update running stats in place.
export function recordPlayStyle(stats, spread) {
  if (!spread || spread.length !== 2) return;
  if (spread[0].rank === spread[1].rank) {
    stats.pierceAttempts += 1;
    return;
  }
  const w = Math.abs(spread[0].rank - spread[1].rank);
  if (w >= 7) stats.widePlays += 1;
  else if (w <= 3) stats.narrowPlays += 1;
  else stats.midPlays += 1;
}
