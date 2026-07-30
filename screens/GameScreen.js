import React, { useState, useEffect, useRef } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, Animated } from 'react-native';
import PlayingCard from '../components/PlayingCard';
import RoundTable from '../components/RoundTable';
import {
  makeDeck, shuffle, cardEq, isLegalPlay, resolveRound, resolveScoreRound, refillHand,
  AI_ARCHETYPES, DEFAULT_RULES, OUTCOME_MESSAGES, SCORE_OUTCOME_MESSAGES, rankLabel,
} from '../engine/flankEngine';
import { loadStats, saveStats, recordPlayStyle } from '../engine/storage';

function newGameState(mode, rules) {
  const deck = shuffle(makeDeck());
  if (mode === 'deck') {
    return {
      mode,
      playerHand: deck.slice(0, rules.handSize),
      botHand: [],
      drawDeck: deck.slice(rules.handSize),
      discardPile: [],
      selected: [],
      round: 0,
      lastResult: null,
      gameOver: null,
    };
  }
  if (mode === 'score') {
    return {
      mode,
      playerHand: deck.slice(0, rules.handSize),
      botHand: deck.slice(rules.handSize, rules.handSize * 2),
      drawDeck: deck.slice(rules.handSize * 2),
      discardPile: [],
      selected: [],
      round: 0,
      pPoints: 0,
      bPoints: 0,
      lastResult: null,
      gameOver: null,
    };
  }
  return {
    mode: 'bot',
    playerHand: deck.slice(0, rules.handSize),
    botHand: deck.slice(rules.handSize, rules.handSize * 2),
    drawDeck: deck.slice(rules.handSize * 2),
    discardPile: [],
    selected: [],
    round: 0,
    lastResult: null,
    gameOver: null,
  };
}

export default function GameScreen({ aiKey, rules = DEFAULT_RULES }) {
  const [mode, setMode] = useState('bot');
  const [state, setState] = useState(newGameState('bot', rules));
  const [showHint, setShowHint] = useState(null);
  const shakeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => { setState(newGameState(mode, rules)); }, [rules.handSize, rules.minWidth, rules.rangeCap, rules.pointsToWin]);

  function changeMode(nextMode) {
    if (nextMode === mode) return;
    setMode(nextMode);
    setState(newGameState(nextMode, rules));
  }

  function drawOneFrom(gs) {
    if (gs.drawDeck.length === 0) {
      // Play the Deck never reshuffles — running out is the win condition.
      if (gs.mode === 'deck' || gs.discardPile.length === 0) return null;
      gs.drawDeck = shuffle(gs.discardPile);
      gs.discardPile = [];
    }
    return gs.drawDeck.length ? gs.drawDeck.pop() : null;
  }

  function toggleSelect(card) {
    setState(s => {
      if (s.gameOver) return s;
      const idx = s.selected.findIndex(c => cardEq(c, card));
      let selected;
      if (idx >= 0) selected = s.selected.filter((_, i) => i !== idx);
      else if (s.selected.length < 2 && s.playerHand.length >= 2) selected = [...s.selected, card];
      else selected = s.selected;
      return { ...s, selected };
    });
  }

  function triggerShake() {
    shakeAnim.setValue(0);
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 1, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -1, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 1, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 60, useNativeDriver: true }),
    ]).start();
  }

  async function playTurn() {
    const gs = {
      mode: state.mode,
      playerHand: [...state.playerHand],
      botHand: [...state.botHand],
      drawDeck: [...state.drawDeck],
      discardPile: [...state.discardPile],
    };
    const isDeckMode = state.mode === 'deck';
    const isScoreMode = state.mode === 'score';

    const pClutch = gs.playerHand.length === 1;
    let pPlay;
    if (pClutch) {
      pPlay = [gs.playerHand[0]];
    } else {
      if (state.selected.length !== 2) return;
      const legal = isLegalPlay(state.selected[0], state.selected[1], gs.playerHand.length, rules);
      if (!legal) {
        triggerShake();
        setShowHint(`That range needs to span ${rules.minWidth}-${rules.rangeCap} ranks (or be a matching pair).`);
        setTimeout(() => setShowHint(null), 2200);
        return;
      }
      pPlay = [...state.selected];
    }
    pPlay.forEach(c => { const i = gs.playerHand.findIndex(x => cardEq(x, c)); gs.playerHand.splice(i, 1); });

    let bClutch, bPlay, botScratch;
    if (isDeckMode) {
      // The deck itself is the "opponent" — it just flips its own top two cards each round.
      bClutch = false;
      bPlay = gs.drawDeck.length >= 2 ? [gs.drawDeck.pop(), gs.drawDeck.pop()] : gs.drawDeck.splice(0, gs.drawDeck.length);
      botScratch = []; // the deck never keeps or draws back a hand
    } else {
      bClutch = !isScoreMode && gs.botHand.length === 1;
      const aiFn = AI_ARCHETYPES[aiKey] ? AI_ARCHETYPES[aiKey].fn : AI_ARCHETYPES.pair_hunter.fn;
      bPlay = bClutch ? [gs.botHand[0]] : aiFn(gs.botHand, rules);
      bPlay.forEach(c => { const i = gs.botHand.findIndex(x => cardEq(x, c)); gs.botHand.splice(i, 1); });
      botScratch = gs.botHand;
    }

    const result = isScoreMode
      ? resolveScoreRound({ pSpread: pPlay, bSpread: bPlay })
      : resolveRound({
          pSpread: pPlay, bSpread: bPlay, pClutch, bClutch,
          playerHand: gs.playerHand, botHand: botScratch,
          drawOne: () => drawOneFrom(gs),
          rules,
        });
    if (isDeckMode) gs.botHand = [];
    gs.discardPile.push(...result.pSpread, ...result.bSpread);

    let gameOver = null;
    let pPoints = state.pPoints, bPoints = state.bPoints;
    if (isScoreMode) {
      refillHand(gs.playerHand, rules.handSize, () => drawOneFrom(gs));
      refillHand(gs.botHand, rules.handSize, () => drawOneFrom(gs));
      pPoints = state.pPoints + result.pPoints;
      bPoints = state.bPoints + result.bPoints;
      if (pPoints >= rules.pointsToWin && bPoints >= rules.pointsToWin) gameOver = 'draw';
      else if (pPoints >= rules.pointsToWin) gameOver = 'win';
      else if (bPoints >= rules.pointsToWin) gameOver = 'loss';
    } else if (isDeckMode) {
      if (gs.playerHand.length === 0) gameOver = 'loss';
      else if (gs.drawDeck.length === 0) gameOver = 'win';
    } else {
      if (gs.playerHand.length === 0 && gs.botHand.length === 0) gameOver = 'draw';
      else if (gs.playerHand.length === 0) gameOver = 'loss';
      else if (gs.botHand.length === 0) gameOver = 'win';
    }

    if (gameOver) {
      const stats = await loadStats();
      stats.gamesPlayed += 1;
      stats.roundsPlayed += state.round + 1;
      if (gameOver === 'win') stats.wins += 1;
      else if (gameOver === 'loss') stats.losses += 1;
      else stats.draws += 1;
      recordPlayStyle(stats, pPlay.length === 2 ? pPlay : null);
      if (result.pierce && (result.type === 'pierce_hit_p' || result.type === 'pierce_miss_p')) {
        stats.pierceHits += result.type === 'pierce_hit_p' ? 1 : 0;
      }
      if (result.suitBonusP) stats.suitBonusesEarned += 1;
      await saveStats(stats);
    } else {
      // still track play style / pierce / suit stats mid-game too
      loadStats().then(stats => {
        recordPlayStyle(stats, pPlay.length === 2 ? pPlay : null);
        if (result.type === 'pierce_hit_p' || result.type === 'pierce_miss_p') {
          stats.pierceHits += result.type === 'pierce_hit_p' ? 1 : 0;
        }
        if (result.suitBonusP) stats.suitBonusesEarned += 1;
        saveStats(stats);
      });
    }

    setState({
      ...gs,
      selected: [],
      round: state.round + 1,
      pPoints,
      bPoints,
      lastResult: result,
      gameOver,
    });
  }

  const sortedHand = [...state.playerHand].sort((a, b) => a.rank - b.rank);
  const canPlay = state.playerHand.length === 1 ? true : state.selected.length === 2;
  const aiInfo = AI_ARCHETYPES[aiKey] || AI_ARCHETYPES.pair_hunter;
  const isDeckMode = state.mode === 'deck';
  const isScoreMode = state.mode === 'score';
  const opponentLabel = isDeckMode ? 'Deck' : 'Bot';

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={styles.title}>FLANK</Text>
        <Text style={styles.subtitle}>
          {isDeckMode ? 'Play the Deck — survive to the last card'
            : isScoreMode ? `Score Attack — first to ${rules.pointsToWin} vs ${aiInfo.label}`
            : `vs ${aiInfo.label}`}
        </Text>

        <View style={styles.modeRow}>
          <Pressable style={[styles.modeBtn, mode === 'bot' && styles.modeBtnActive]} onPress={() => changeMode('bot')}>
            <Text style={[styles.modeBtnText, mode === 'bot' && styles.modeBtnTextActive]}>vs Bot</Text>
          </Pressable>
          <Pressable style={[styles.modeBtn, mode === 'deck' && styles.modeBtnActive]} onPress={() => changeMode('deck')}>
            <Text style={[styles.modeBtnText, mode === 'deck' && styles.modeBtnTextActive]}>Play the Deck</Text>
          </Pressable>
          <Pressable style={[styles.modeBtn, mode === 'score' && styles.modeBtnActive]} onPress={() => changeMode('score')}>
            <Text style={[styles.modeBtnText, mode === 'score' && styles.modeBtnTextActive]}>Score Attack</Text>
          </Pressable>
        </View>

        <View style={styles.statusBar}>
          <StatusItem label="Round" value={state.round} />
          {isScoreMode ? (
            <>
              <StatusItem label="You" value={state.pPoints} />
              <StatusItem label="Bot" value={state.bPoints} />
              <StatusItem label="Target" value={rules.pointsToWin} />
            </>
          ) : (
            <>
              <StatusItem label="You" pips={state.playerHand.length} />
              {!isDeckMode && <StatusItem label="Bot" pips={state.botHand.length} />}
              <StatusItem label="Deck" value={state.drawDeck.length} />
            </>
          )}
        </View>

        {state.lastResult ? (
          <>
            <Text style={styles.sectionLabel}>Last Round</Text>
            <RoundTable
              pSpread={state.lastResult.pSpread}
              bSpread={state.lastResult.bSpread}
              pCaught={state.lastResult.pCaught}
              bCaught={state.lastResult.bCaught}
              animate
            />
            <View style={[styles.resultBanner, resultStyle(state.lastResult)]}>
              <Text style={styles.resultText}>
                {isScoreMode
                  ? (SCORE_OUTCOME_MESSAGES[state.lastResult.type] || 'Round resolved.')
                  : outcomeMessage(state.lastResult.type, isDeckMode)}
              </Text>
              <Text style={[styles.resultSub, (state.lastResult.suitBonusP || state.lastResult.suitBonusB) && styles.resultSubBonus]}>
                {isScoreMode ? (
                  <>
                    {pointSummary('You', state.lastResult.pPoints, state.lastResult.suitBonusP)}
                    {'   ·   '}
                    {pointSummary('Bot', state.lastResult.bPoints, state.lastResult.suitBonusB)}
                  </>
                ) : (
                  <>
                    {drawSummary('You', state.lastResult.pDraw, state.lastResult.pActualDraw, state.lastResult.suitBonusP)}
                    {'   ·   '}
                    {drawSummary(opponentLabel, state.lastResult.bDraw, state.lastResult.bActualDraw, state.lastResult.suitBonusB)}
                  </>
                )}
              </Text>
            </View>
          </>
        ) : (
          <View style={[styles.resultBanner, styles.resultInfo]}>
            <Text style={styles.resultText}>
              {isDeckMode
                ? `Pick 2 cards — a range of ${rules.minWidth}-${rules.rangeCap}, or a matching pair to pierce. The deck flips its own top two each round.`
                : isScoreMode
                ? `Pick 2 cards — a range of ${rules.minWidth}-${rules.rangeCap}, or a matching pair to pierce. Catches score points; hands refill to ${rules.handSize} every round.`
                : `Pick 2 cards — a range of ${rules.minWidth}-${rules.rangeCap}, or a matching pair to pierce.`}
            </Text>
          </View>
        )}

        {showHint && (
          <Animated.View style={[styles.hintBanner, { transform: [{ translateX: shakeAnim.interpolate({ inputRange: [-1, 1], outputRange: [-8, 8] }) }] }]}>
            <Text style={styles.hintText}>{showHint}</Text>
          </Animated.View>
        )}

        <Text style={styles.sectionLabel}>
          {state.playerHand.length === 1 ? 'Your hand — clutch! last card' :
           state.playerHand.length === 2 ? 'Your hand — only 2 left, must play both' :
           'Your hand'}
        </Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.handScroll}>
          <View style={styles.handRow}>
            {sortedHand.map((card, i) => (
              <Pressable key={card.rank + card.suit} onPress={() => toggleSelect(card)}>
                <PlayingCard
                  card={card}
                  selected={state.selected.some(c => cardEq(c, card))}
                />
              </Pressable>
            ))}
          </View>
        </ScrollView>

        <Pressable
          style={[styles.playBtn, !canPlay && styles.playBtnDisabled]}
          disabled={!canPlay || !!state.gameOver}
          onPress={playTurn}
        >
          <Text style={styles.playBtnText}>
            {state.playerHand.length === 1 ? 'Play Last Card' : `Play Selected (${state.selected.length}/2)`}
          </Text>
        </Pressable>

        <Pressable style={styles.restartBtn} onPress={() => setState(newGameState(mode, rules))}>
          <Text style={styles.restartBtnText}>New Game</Text>
        </Pressable>
      </ScrollView>

      {state.gameOver && (
        <View style={styles.overlay}>
          <Text style={styles.overlayEmoji}>
            {state.gameOver === 'win' ? '🏆' : state.gameOver === 'draw' ? '🤝' : '💀'}
          </Text>
          <Text style={styles.overlayTitle}>
            {state.gameOver === 'win' ? 'Victory' : state.gameOver === 'draw' ? 'Draw' : 'Defeat'}
          </Text>
          <Text style={styles.overlaySub}>
            {isDeckMode
              ? (state.gameOver === 'win' ? 'You made it through the whole deck.' : 'You ran out of cards before the deck did.')
              : isScoreMode
              ? (state.gameOver === 'win' ? `You reached ${rules.pointsToWin} points first (${state.pPoints}-${state.bPoints}).`
                 : state.gameOver === 'draw' ? `Both sides crossed ${rules.pointsToWin} in the same round (${state.pPoints}-${state.bPoints}).`
                 : `The bot reached ${rules.pointsToWin} points first (${state.bPoints}-${state.pPoints}).`)
              : (state.gameOver === 'win' ? 'You cleaned out the bot.' :
                 state.gameOver === 'draw' ? 'Both hands hit zero at once.' :
                 'You ran out of cards.')}
          </Text>
          <Pressable style={styles.overlayBtn} onPress={() => setState(newGameState(mode, rules))}>
            <Text style={styles.overlayBtnText}>Play Again</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

function StatusItem({ label, value, pips }) {
  return (
    <View style={styles.statusItem}>
      {pips !== undefined ? <HandPips count={pips} /> : <Text style={styles.statusValue}>{value}</Text>}
      <Text style={styles.statusLabel}>{label}</Text>
    </View>
  );
}

function HandPips({ count }) {
  if (count === 0) return <Text style={styles.statusValue}>0</Text>;
  return (
    <View style={styles.pipsRow}>
      {Array.from({ length: count }).map((_, i) => (
        <View key={i} style={[styles.pip, i > 0 && styles.pipOverlap]} />
      ))}
    </View>
  );
}

function pointSummary(who, points, hadSuitBonus) {
  let text = `${who} scored ${points}`;
  if (hadSuitBonus) text += ' (+1 suit bonus)';
  return text;
}

function drawSummary(who, baseDraw, actualDraw, hadSuitBonus) {
  const nominal = baseDraw + (hadSuitBonus ? 1 : 0);
  let text = `${who} drew ${actualDraw}`;
  if (hadSuitBonus) text += ` (${baseDraw} + 1 bonus)`;
  if (actualDraw < nominal) text += ', capped by hand limit';
  return text;
}

function outcomeMessage(type, isDeckMode) {
  const msg = OUTCOME_MESSAGES[type] || 'Round resolved.';
  if (!isDeckMode) return msg;
  return msg.replace(/\bthe bot\b/gi, 'the deck').replace(/\bbot\b/gi, 'deck');
}

function resultStyle(result) {
  if (result.type.includes('pierce_hit_p') || result.type === 'full_p_wins' || result.type === 'partial_p_wins') return styles.resultWin;
  if (result.type.includes('pierce_miss_p') || result.type === 'full_b_wins' || result.type === 'partial_b_wins' || result.type === 'pierce_hit_b') return styles.resultLose;
  return styles.resultNone;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  scrollContent: { padding: 16, paddingBottom: 24 },
  title: { color: '#fff', fontSize: 26, fontWeight: '800', letterSpacing: 3, textAlign: 'center' },
  subtitle: { color: '#666', fontSize: 12, textAlign: 'center', marginBottom: 14 },
  modeRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  modeBtn: {
    flex: 1, paddingVertical: 8, borderRadius: 10, alignItems: 'center',
    backgroundColor: '#0d0d0d', borderWidth: 1, borderColor: '#1a1a1a',
  },
  modeBtnActive: { backgroundColor: '#fff', borderColor: '#fff' },
  modeBtnText: { color: '#888', fontSize: 12, fontWeight: '700' },
  modeBtnTextActive: { color: '#000' },
  pipsRow: { flexDirection: 'row', alignItems: 'center', height: 17, paddingLeft: 5 },
  pip: {
    width: 10, height: 14, borderRadius: 2, backgroundColor: '#1a1a1a',
    borderWidth: 1, borderColor: '#444',
  },
  pipOverlap: { marginLeft: -5 },
  statusBar: {
    flexDirection: 'row', justifyContent: 'space-around', backgroundColor: '#0d0d0d',
    borderRadius: 12, paddingVertical: 10, marginBottom: 14, borderWidth: 1, borderColor: '#1a1a1a',
  },
  statusItem: { alignItems: 'center' },
  statusValue: { color: '#fff', fontSize: 17, fontWeight: '700' },
  statusLabel: { color: '#666', fontSize: 10, marginTop: 2, letterSpacing: 0.5 },
  sectionLabel: { color: '#888', fontSize: 11, letterSpacing: 1, textTransform: 'uppercase', marginTop: 10, marginBottom: 4 },
  resultBanner: { borderRadius: 10, padding: 12, marginBottom: 6 },
  resultInfo: { backgroundColor: '#0d0d0d', borderWidth: 1, borderColor: '#1a1a1a' },
  resultWin: { backgroundColor: 'rgba(90,143,123,0.15)' },
  resultLose: { backgroundColor: 'rgba(192,57,43,0.15)' },
  resultNone: { backgroundColor: '#0d0d0d', borderWidth: 1, borderColor: '#1a1a1a' },
  resultText: { color: '#eee', fontSize: 13, textAlign: 'center', lineHeight: 18 },
  resultSub: { color: '#888', fontSize: 11, textAlign: 'center', marginTop: 4, fontWeight: '600' },
  resultSubBonus: { color: '#d9a441', fontWeight: '700' },
  hintBanner: { backgroundColor: 'rgba(192,57,43,0.2)', borderRadius: 8, padding: 8, marginBottom: 6 },
  hintText: { color: '#ff8a80', fontSize: 12, textAlign: 'center' },
  handScroll: { marginBottom: 4 },
  handRow: { flexDirection: 'row', gap: 8, paddingVertical: 6, paddingHorizontal: 2 },
  playBtn: { backgroundColor: '#fff', borderRadius: 12, paddingVertical: 14, alignItems: 'center', marginTop: 10 },
  playBtnDisabled: { backgroundColor: '#333' },
  playBtnText: { color: '#000', fontSize: 14, fontWeight: '800', letterSpacing: 1, textTransform: 'uppercase' },
  restartBtn: { paddingVertical: 12, alignItems: 'center', marginTop: 4 },
  restartBtnText: { color: '#666', fontSize: 12, fontWeight: '600', letterSpacing: 0.5 },
  overlay: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.94)', alignItems: 'center', justifyContent: 'center', padding: 24,
  },
  overlayEmoji: { fontSize: 52, marginBottom: 8 },
  overlayTitle: { color: '#fff', fontSize: 28, fontWeight: '800', marginBottom: 6 },
  overlaySub: { color: '#888', fontSize: 13, marginBottom: 24, textAlign: 'center' },
  overlayBtn: { backgroundColor: '#fff', borderRadius: 12, paddingVertical: 14, paddingHorizontal: 40 },
  overlayBtnText: { color: '#000', fontSize: 14, fontWeight: '800', letterSpacing: 1, textTransform: 'uppercase' },
});
