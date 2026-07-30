import React, { useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet } from 'react-native';
import RoundTable from '../components/RoundTable';

export default function HowToPlayScreen() {
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>HOW TO PLAY</Text>

      <Section title="The Basics">
        Each round, you and the bot both pick 2 cards from your hand and reveal them at the
        same time. A card is CAUGHT if it lies strictly between the opponent's two cards.
        Caught cards are lost — the rest of the rules just decide how many cards you draw back.
      </Section>

      <Section
        title="Range Rules"
        demos={[
          { caption: '3 and 5 — 2 ranks apart. Legal.', pSpread: [{ rank: 3, suit: 'C' }, { rank: 5, suit: 'H' }] },
          { caption: '3 and 4 — only 1 rank apart. Not legal.', pSpread: [{ rank: 3, suit: 'C' }, { rank: 4, suit: 'H' }] },
        ]}
      >
        Your two cards must span 2 to 10 ranks apart (e.g. 3 and 5 is fine, 3 and 4 is not).
        The only exception is playing a genuine pair — two cards of the same rank — which is a
        different move entirely (see Pierce below). If you're down to exactly 2 cards, you must
        play them regardless of width.
      </Section>

      <Section
        title="Reading a Round"
        demos={[{
          caption: "Your 3-9 range catches both of the bot's cards — a clean full flank.",
          pSpread: [{ rank: 3, suit: 'C' }, { rank: 9, suit: 'H' }],
          bSpread: [{ rank: 6, suit: 'S' }, { rank: 7, suit: 'D' }],
          bCaught: [{ rank: 6, suit: 'S' }, { rank: 7, suit: 'D' }],
        }]}
      >
        Cards are shown left to right by rank. If a card sits inside the opponent's line, it's
        caught — marked with a red ✕. Whoever has nothing caught while catching at least one of
        the opponent's cards wins the round cleanly.
      </Section>

      <Section title="Draws — How Many Cards You Get Back">
        {'\n'}• Clean win (caught them, lost nothing) → draw 2{'\n'}
        • No interaction at all → draw 1{'\n'}
        • Partial loss (lost 1 of your 2 cards) → draw 1{'\n'}
        • Full loss (both cards caught, or a failed pierce) → draw 0{'\n\n'}
        Every played card is discarded no matter what — these numbers only affect what you get back.
      </Section>

      <Section
        title="Pierce"
        demos={[{
          caption: "Your pair of 7s lands inside the bot's 3-10 range — pierce hit, clean win.",
          pSpread: [{ rank: 7, suit: 'C' }, { rank: 7, suit: 'D' }],
          bSpread: [{ rank: 3, suit: 'H' }, { rank: 10, suit: 'S' }],
        }]}
      >
        Play two cards of the same rank instead of a range. Check that rank against the
        opponent's range: land on or inside it — including exactly on either edge card's rank —
        and you win outright, drawing 2 while they lose both cards. Land outside it, and it's
        reversed — you lose both cards instead. It's a real gamble: a wide, careless opponent is
        easy to pierce, but a narrow opponent is very hard to hit.
      </Section>

      <Section
        title="Suit Bonus"
        demos={[{
          caption: 'Both your cards are hearts, and the bot played a heart too — +1 bonus draw.',
          pSpread: [{ rank: 2, suit: 'H' }, { rank: 9, suit: 'H' }],
          bSpread: [{ rank: 11, suit: 'H' }, { rank: 13, suit: 'C' }],
        }]}
      >
        Play two cards of the same suit, and if that suit also shows up anywhere in the
        opponent's play, you draw +1 — but only if neither of your own two cards was caught
        that round. The opponent's matching card can still be caught; that doesn't matter. It's
        specifically your own survival that unlocks the bonus.
      </Section>

      <Section
        title="Down to One Card"
        demos={[{
          caption: "Just 1 card left — but its diamond suit matches the bot's, so you get a second chance.",
          pSpread: [{ rank: 9, suit: 'D' }],
          bSpread: [{ rank: 3, suit: 'D' }, { rank: 11, suit: 'C' }],
        }]}
      >
        If you're holding just 1 card, you still have to reveal it. If its suit matches
        anything the bot played that round, you draw a card and play it too — a real second
        chance. If not, you're eliminated immediately.
      </Section>

      <Section title="Winning">
        The game ends when a player's hand hits 0 cards. The other player wins. If both hands
        hit 0 in the same round, it's a draw.
      </Section>
    </ScrollView>
  );
}

function Section({ title, children, demos }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <Text style={styles.sectionBody}>{children}</Text>
      {demos && demos.map((d, i) => <Demo key={i} {...d} />)}
    </View>
  );
}

// A small, hardcoded example round rendered with the same RoundTable used in real play, so the
// rule described above it can be seen instead of just read. Tap Replay to re-run the entrance
// animation.
function Demo({ caption, pSpread = [], bSpread = [], pCaught = [], bCaught = [] }) {
  const [playKey, setPlayKey] = useState(0);
  return (
    <View style={styles.demo}>
      <RoundTable
        key={playKey}
        pSpread={pSpread}
        bSpread={bSpread}
        pCaught={pCaught}
        bCaught={bCaught}
        animate
      />
      <Text style={styles.demoCaption}>{caption}</Text>
      <Pressable style={styles.replayBtn} onPress={() => setPlayKey(k => k + 1)}>
        <Text style={styles.replayBtnText}>↻ Replay</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  content: { padding: 16, paddingBottom: 40 },
  title: { color: '#fff', fontSize: 26, fontWeight: '800', letterSpacing: 3, textAlign: 'center', marginBottom: 18 },
  section: {
    backgroundColor: '#0d0d0d', borderRadius: 12, padding: 14, marginBottom: 12,
    borderWidth: 1, borderColor: '#1a1a1a',
  },
  sectionTitle: { color: '#fff', fontSize: 14, fontWeight: '800', marginBottom: 6, letterSpacing: 0.5 },
  sectionBody: { color: '#aaa', fontSize: 13, lineHeight: 20 },
  demo: {
    marginTop: 10, backgroundColor: '#000', borderRadius: 10, paddingTop: 4, paddingBottom: 10,
    borderWidth: 1, borderColor: '#1a1a1a',
  },
  demoCaption: { color: '#888', fontSize: 11, textAlign: 'center', paddingHorizontal: 10, lineHeight: 15 },
  replayBtn: { alignSelf: 'center', marginTop: 8, paddingVertical: 4, paddingHorizontal: 12 },
  replayBtnText: { color: '#666', fontSize: 11, fontWeight: '700', letterSpacing: 0.5 },
});
