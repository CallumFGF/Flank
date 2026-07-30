import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import PlayingCard from './PlayingCard';

// Renders a resolved round's 5-slot layout: leftmost, left, middle, right, rightmost.
// Each slot holds either a single card, a pierce pair, or is empty.
// Cards are also vertically offset by owner - the bot's row sits about half a card height
// above your own, so you can tell at a glance whose card is whose without reading the label.
const BOT_LIFT = 30;

export default function RoundTable({ slots, pCaught = [], bCaught = [], animate = false }) {
  const order = ['leftmost', 'left', 'middle', 'right', 'rightmost'];

  function isCaught(card, owner) {
    const list = owner === 'p' ? pCaught : bCaught;
    return list.some(c => c.rank === card.rank && c.suit === card.suit);
  }

  return (
    <View style={styles.row}>
      {order.map((key) => {
        const slot = slots[key];
        if (!slot) return <View key={key} style={styles.emptySlot} />;

        const lift = slot.owner === 'b' ? BOT_LIFT : 0;

        if (slot.pair) {
          // pierce pair: two cards fanned tightly together, treated as one unit
          const caughtPair = slot.pair.length === 2 && isCaught(slot.pair[0], slot.owner);
          return (
            <View key={key} style={[styles.pairWrap, { marginTop: -lift }]}>
              <PlayingCard card={slot.pair[0]} size="sm" caught={caughtPair} animateIn={animate} style={{ marginRight: -18 }} />
              <PlayingCard card={slot.pair[1]} size="sm" caught={caughtPair} animateIn={animate} />
              <Text style={styles.ownerTag}>{slot.owner === 'p' ? 'YOU' : 'BOT'}</Text>
            </View>
          );
        }

        const caught = isCaught(slot.card, slot.owner);
        return (
          <View key={key} style={[styles.slotWrap, { marginTop: -lift }]}>
            <PlayingCard card={slot.card} size="sm" caught={caught} animateIn={animate} />
            <Text style={styles.ownerTag}>{slot.owner === 'p' ? 'YOU' : 'BOT'}</Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingHorizontal: 4,
    marginVertical: 12,
    marginTop: 12 + 30,
    minHeight: 90 + 30,
  },
  emptySlot: { width: 42 },
  slotWrap: { alignItems: 'center', width: 42 },
  pairWrap: { alignItems: 'center', flexDirection: 'row', width: 64 },
  ownerTag: {
    color: '#666',
    fontSize: 8,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginTop: 4,
    position: 'absolute',
    top: 62,
  },
});
