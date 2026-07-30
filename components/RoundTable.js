import React, { useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import PlayingCard from './PlayingCard';
import { MAX_RANK } from '../engine/flankEngine';

// Renders the resolved round as a number line: each card sits at (rank / 13) * 100% along the
// track, so the actual rank gap between cards reads directly as a visual gap - no separate
// "did this land inside the range" reasoning needed, it's just geometry. The bot's row is lifted
// a full card-height above yours so you can tell whose card is whose at a glance.
const CARD_W = 42;
const CARD_H = 60;
const BOT_LIFT = CARD_H;

export default function RoundTable({ pSpread = [], bSpread = [], pCaught = [], bCaught = [], animate = false }) {
  const [trackWidth, setTrackWidth] = useState(0);

  function isCaught(card, owner) {
    const list = owner === 'p' ? pCaught : bCaught;
    return list.some(c => c.rank === card.rank && c.suit === card.suit);
  }

  // The track has CARD_W/2 of horizontal padding on each side (so a card at rank 1 or 13 isn't
  // clipped), so the usable coordinate space for a card's center is (trackWidth - CARD_W) wide,
  // measured from that padding edge.
  function xFor(rank) {
    return (rank / MAX_RANK) * (trackWidth - CARD_W);
  }

  function renderSpread(spread, owner) {
    if (!spread || spread.length === 0) return null;
    const lift = owner === 'b' ? BOT_LIFT : 0;
    const label = owner === 'p' ? 'YOU' : 'BOT';
    const isPair = spread.length === 2 && spread[0].rank === spread[1].rank;

    if (isPair) {
      const x = xFor(spread[0].rank);
      const caughtPair = isCaught(spread[0], owner);
      return (
        <React.Fragment key={owner}>
          <View style={[styles.cardAbs, { left: x - CARD_W / 2 - 10, bottom: lift }]}>
            <PlayingCard card={spread[0]} size="sm" caught={caughtPair} animateIn={animate} />
          </View>
          <View style={[styles.cardAbs, { left: x - CARD_W / 2 + 10, bottom: lift }]}>
            <PlayingCard card={spread[1]} size="sm" caught={caughtPair} animateIn={animate} />
          </View>
          <Text style={[styles.ownerTag, { left: x - 14, bottom: lift - 14 }]}>{label}</Text>
        </React.Fragment>
      );
    }

    const sorted = spread.length === 2 ? [...spread].sort((a, b) => a.rank - b.rank) : spread;
    return (
      <React.Fragment key={owner}>
        {sorted.length === 2 && (
          <View
            style={[
              styles.line,
              {
                left: xFor(sorted[0].rank),
                width: xFor(sorted[1].rank) - xFor(sorted[0].rank),
                bottom: lift + CARD_H / 2,
                backgroundColor: owner === 'p' ? 'rgba(255,255,255,0.35)' : 'rgba(160,160,160,0.35)',
              },
            ]}
          />
        )}
        {sorted.map(c => (
          <View key={c.rank + c.suit} style={[styles.cardAbs, { left: xFor(c.rank) - CARD_W / 2, bottom: lift }]}>
            <PlayingCard card={c} size="sm" caught={isCaught(c, owner)} animateIn={animate} />
          </View>
        ))}
        {sorted.length > 0 && (
          <Text style={[styles.ownerTag, { left: xFor(sorted[0].rank) - CARD_W / 2 - 4, bottom: lift - 14 }]}>{label}</Text>
        )}
      </React.Fragment>
    );
  }

  return (
    <View style={styles.track} onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}>
      {trackWidth > 0 && (
        <>
          {renderSpread(pSpread, 'p')}
          {renderSpread(bSpread, 'b')}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    position: 'relative',
    marginVertical: 12,
    marginTop: 12 + BOT_LIFT,
    height: CARD_H + BOT_LIFT + 20,
    paddingHorizontal: CARD_W / 2,
  },
  cardAbs: { position: 'absolute' },
  line: { position: 'absolute', height: 2, borderRadius: 1 },
  ownerTag: {
    position: 'absolute',
    color: '#666',
    fontSize: 8,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
});
