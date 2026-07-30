import React, { useEffect, useRef } from 'react';
import { View, Text, Animated, StyleSheet } from 'react-native';
import { rankLabel } from '../engine/flankEngine';

const SUIT_SYMBOLS = { C: '♣', D: '♦', H: '♥', S: '♠' };

export default function PlayingCard({ card, size = 'md', caught = false, selected = false, faceDown = false, animateIn = false, style }) {
  const translateY = useRef(new Animated.Value(animateIn ? 24 : 0)).current;
  const opacity = useRef(new Animated.Value(animateIn ? 0 : 1)).current;

  useEffect(() => {
    if (animateIn) {
      translateY.setValue(24);
      opacity.setValue(0);
      Animated.parallel([
        Animated.timing(translateY, { toValue: 0, duration: 260, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 1, duration: 260, useNativeDriver: true }),
      ]).start();
    }
  }, [card && card.rank, card && card.suit]);

  const dims = size === 'sm' ? { w: 42, h: 60, font: 16, suitFont: 12 }
    : size === 'lg' ? { w: 64, h: 90, font: 24, suitFont: 18 }
    : { w: 54, h: 76, font: 20, suitFont: 15 };

  const isRed = card && (card.suit === 'H' || card.suit === 'D');

  return (
    <Animated.View
      style={[
        styles.card,
        { width: dims.w, height: dims.h, transform: [{ translateY }], opacity },
        selected && styles.selected,
        caught && styles.caught,
        faceDown && styles.faceDown,
        style,
      ]}
    >
      {faceDown ? (
        <View style={styles.faceDownInner} />
      ) : card ? (
        <>
          <Text style={[styles.rank, { fontSize: dims.font, color: isRed ? '#c0392b' : '#111' }]}>
            {rankLabel(card.rank)}
          </Text>
          <Text style={[styles.suit, { fontSize: dims.suitFont, color: isRed ? '#c0392b' : '#111' }]}>
            {SUIT_SYMBOLS[card.suit]}
          </Text>
        </>
      ) : null}
      {caught && <View style={styles.caughtX}><Text style={styles.caughtXText}>✕</Text></View>}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  selected: {
    borderWidth: 2,
    borderColor: '#ffffff',
    shadowColor: '#fff',
    shadowOpacity: 0.5,
    transform: [{ translateY: -10 }],
  },
  caught: {
    opacity: 0.35,
  },
  caughtX: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  caughtXText: {
    color: '#ff4444',
    fontSize: 26,
    fontWeight: '900',
  },
  faceDown: {
    backgroundColor: '#1a1a1a',
    borderWidth: 1,
    borderColor: '#333',
  },
  faceDownInner: {
    width: '70%',
    height: '70%',
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#444',
  },
  rank: { fontWeight: '800' },
  suit: { marginTop: -2 },
});
