// Flank game engine — pure JS, no React dependency, so it's easy to test in isolation.

export const SUITS = [
  { s: 'C', sym: '♣', color: 'black' },
  { s: 'D', sym: '♦', color: 'red' },
  { s: 'H', sym: '♥', color: 'red' },
  { s: 'S', sym: '♠', color: 'black' },
];
export const RANK_LABEL = { 1: 'A', 11: 'J', 12: 'Q', 13: 'K' };
export const MAX_RANK = 13;

// These three constants describe the game as originally tuned. They're also used as fallback
// defaults for every function below that accepts a `rules` object, so existing callers that
// don't care about rule variation keep working unchanged.
export const HAND_SIZE = 6;
export const MIN_WIDTH = 2;
export const RANGE_CAP = 10;
export const POINTS_TO_WIN = 10;

export const DEFAULT_RULES = { handSize: HAND_SIZE, minWidth: MIN_WIDTH, rangeCap: RANGE_CAP, pointsToWin: POINTS_TO_WIN };

export function rankLabel(r) { return RANK_LABEL[r] || String(r); }

export function makeDeck() {
  const d = [];
  for (let r = 1; r <= 13; r++) for (const si of SUITS) d.push({ rank: r, suit: si.s, color: si.color, sym: si.sym });
  return d;
}
export function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export function cardEq(a, b) { return a.rank === b.rank && a.suit === b.suit; }

export function legalPairs(hand, rules = DEFAULT_RULES) {
  const out = [];
  for (let i = 0; i < hand.length; i++) for (let j = i + 1; j < hand.length; j++) {
    const a = hand[i], b = hand[j];
    if (a.rank === b.rank) { out.push([a, b]); continue; }
    const w = Math.abs(a.rank - b.rank);
    if (w >= rules.minWidth && w <= rules.rangeCap) out.push([a, b]);
  }
  return out;
}
export function isLegalPlay(a, b, handSize, rules = DEFAULT_RULES) {
  if (a.rank === b.rank) return true;
  const w = Math.abs(a.rank - b.rank);
  if (w >= rules.minWidth && w <= rules.rangeCap) return true;
  // Forced-play exception: if these are literally your only two cards, allow it anyway.
  return handSize === 2;
}

// ---------------- AI archetypes ----------------
function widestPair(hand, rules = DEFAULT_RULES) {
  const s = hand.slice().sort((a, b) => a.rank - b.rank);
  let best = null, bestW = -1;
  for (let i = 0; i < s.length; i++) for (let j = i + 1; j < s.length; j++) {
    const w = s[j].rank - s[i].rank;
    if (w < rules.minWidth || w > rules.rangeCap) continue;
    if (w > bestW) { bestW = w; best = [s[i], s[j]]; }
  }
  if (best) return best;
  // fallback: widest available even if under the floor (handled by forced-play exception upstream)
  let fb = [s[0], s[1]], fbW = -1;
  for (let i = 0; i < s.length; i++) for (let j = i + 1; j < s.length; j++) {
    const w = s[j].rank - s[i].rank;
    if (w <= rules.rangeCap && w > fbW) { fbW = w; fb = [s[i], s[j]]; }
  }
  return fb;
}
function narrowestPair(hand, rules = DEFAULT_RULES) {
  const s = hand.slice().sort((a, b) => a.rank - b.rank);
  let best = null, bestW = 999;
  for (let i = 0; i < s.length; i++) for (let j = i + 1; j < s.length; j++) {
    const w = s[j].rank - s[i].rank;
    if (w >= rules.minWidth && w < bestW) { bestW = w; best = [s[i], s[j]]; }
  }
  return best || [s[0], s[1]];
}
function anchoredHigh(hand, rules = DEFAULT_RULES) {
  const s = hand.slice().sort((a, b) => a.rank - b.rank);
  const top = s[s.length - 1];
  for (const c of s) {
    const w = top.rank - c.rank;
    if (w >= rules.minWidth && w <= rules.rangeCap) return [c, top];
  }
  return widestPair(hand, rules);
}
function anchoredLow(hand, rules = DEFAULT_RULES) {
  const s = hand.slice().sort((a, b) => a.rank - b.rank);
  const bottom = s[0];
  for (let i = s.length - 1; i >= 0; i--) {
    const w = s[i].rank - bottom.rank;
    if (w >= rules.minWidth && w <= rules.rangeCap) return [bottom, s[i]];
  }
  return widestPair(hand, rules);
}
function pairHunter(hand, rules = DEFAULT_RULES) {
  const byRank = {};
  for (const c of hand) (byRank[c.rank] = byRank[c.rank] || []).push(c);
  for (const r in byRank) if (byRank[r].length >= 2) return [byRank[r][0], byRank[r][1]];
  return widestPair(hand, rules);
}
function suitStacker(hand, rules = DEFAULT_RULES) {
  const bySuit = {};
  for (const c of hand) (bySuit[c.suit] = bySuit[c.suit] || []).push(c);
  let best = null, bestW = -1;
  for (const suit in bySuit) {
    const cs = bySuit[suit].sort((a, b) => a.rank - b.rank);
    for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) {
      const w = cs[j].rank - cs[i].rank;
      if (w < rules.minWidth || w > rules.rangeCap) continue;
      if (w > bestW) { bestW = w; best = [cs[i], cs[j]]; }
    }
  }
  return best || widestPair(hand, rules);
}
function randomPair(hand, rules = DEFAULT_RULES) {
  const legal = legalPairs(hand, rules);
  if (legal.length === 0) return widestPair(hand, rules);
  return legal[Math.floor(Math.random() * legal.length)];
}
function balanced(hand, rules = DEFAULT_RULES) {
  return Math.random() < 0.5 ? widestPair(hand, rules) : narrowestPair(hand, rules);
}

export const AI_ARCHETYPES = {
  pair_hunter: { label: 'Optimised', desc: 'Strongest overall — pairs when it can, widest range otherwise.', fn: pairHunter },
  wide: { label: 'Wide', desc: 'Always plays the widest range it can.', fn: widestPair },
  suit_stacker: { label: 'Suit Stacker', desc: 'Hunts for matching-suit pairs.', fn: suitStacker },
  high: { label: 'High Roller', desc: 'Anchors near its highest cards.', fn: anchoredHigh },
  low: { label: 'Low Roller', desc: 'Anchors near its lowest cards.', fn: anchoredLow },
  balanced: { label: 'Balanced', desc: 'Unpredictable mix of wide and narrow.', fn: balanced },
  narrow: { label: 'Narrow', desc: 'Always plays the tightest legal range.', fn: narrowestPair },
  random: { label: 'Random', desc: 'No strategy at all.', fn: randomPair },
};

// ---------------- 5-slot layout assignment ----------------
// Slots, left to right: leftmost, left, middle, right, rightmost.
// Middle is reserved for a genuine pierce pair. Normal rounds fill the outer slots only.
export function assignSlots(pSpread, bSpread) {
  const isPair = (spread) => spread.length === 2 && spread[0].rank === spread[1].rank;
  const pIsPair = isPair(pSpread), bIsPair = isPair(bSpread);
  const slots = { leftmost: null, left: null, middle: null, right: null, rightmost: null };

  function placePierce(pairSpread, pairOwner, rangeSpread, rangeOwner) {
    const sorted = rangeSpread.slice().sort((a, b) => a.rank - b.rank);
    const lo = sorted[0], hi = sorted[1];
    const v = pairSpread[0].rank;
    if (lo.rank < v && v < hi.rank) {
      // Genuine hit: pair truly sits between the range - middle is geometrically correct.
      slots.leftmost = { card: lo, owner: rangeOwner };
      slots.middle = { pair: pairSpread, owner: pairOwner };
      slots.rightmost = { card: hi, owner: rangeOwner };
    } else {
      // Miss: pair sits above or below the whole range - position by actual rank, not "between".
      const items = [
        { card: lo, owner: rangeOwner, val: lo.rank },
        { card: hi, owner: rangeOwner, val: hi.rank },
        { pair: pairSpread, owner: pairOwner, val: v },
      ].sort((a, b) => a.val - b.val);
      slots.leftmost = items[0];
      slots.left = items[1];
      slots.rightmost = items[2];
    }
  }

  if (pIsPair && !bIsPair && bSpread.length === 2) {
    placePierce(pSpread, 'p', bSpread, 'b');
    return slots;
  }
  if (bIsPair && !pIsPair && pSpread.length === 2) {
    placePierce(bSpread, 'b', pSpread, 'p');
    return slots;
  }
  if (pIsPair && bIsPair) {
    // Both pairs, no valid target for either - just show them side by side in the outer slots.
    slots.leftmost = { pair: pSpread, owner: 'p' };
    slots.rightmost = { pair: bSpread, owner: 'b' };
    return slots;
  }

  // Normal case: gather all cards with owner tags, sort by rank, fill outer-in.
  const all = [];
  pSpread.forEach(c => all.push({ card: c, owner: 'p' }));
  bSpread.forEach(c => all.push({ card: c, owner: 'b' }));
  all.sort((x, y) => x.card.rank - y.card.rank);

  if (all.length === 4) {
    slots.leftmost = all[0]; slots.left = all[1]; slots.right = all[2]; slots.rightmost = all[3];
  } else if (all.length === 3) {
    slots.leftmost = all[0]; slots.left = all[1]; slots.rightmost = all[2];
  } else if (all.length === 2) {
    slots.leftmost = all[0]; slots.rightmost = all[1];
  } else if (all.length === 1) {
    slots.leftmost = all[0];
  }
  return slots;
}

// ---------------- Clash resolution (shared by the draw-based and points-based rulesets) ----------------
// Pure function: given two revealed 2-card spreads (or shorter, for a clutch attempt that never
// completed to a pair), figures out who caught what. No hand/deck mutation happens here.
function computeClash(pSpread, bSpread) {
  const isPair = (spread) => spread.length === 2 && spread[0].rank === spread[1].rank;
  const spreadRange = (spread) => {
    if (spread.length !== 2) return null;
    return [spread[0].rank, spread[1].rank].sort((a, b) => a - b);
  };

  const clash = { type: 'none', pCaught: [], bCaught: [], pierce: false };
  const pHas = pSpread.length === 2, bHas = bSpread.length === 2;
  let pCaughtN = 0, bCaughtN = 0, pFull = false, bFull = false, pWin = false, bWin = false;

  if (pHas && bHas) {
    const pIsPair = isPair(pSpread), bIsPair = isPair(bSpread);
    if (pIsPair && !bIsPair) {
      // Pierce counts on the edges too - landing exactly on either boundary card's rank still hits.
      const [lo, hi] = spreadRange(bSpread); const v = pSpread[0].rank;
      if (lo <= v && v <= hi) { pWin = true; bCaughtN = 2; bFull = true; clash.pierce = true; clash.type = 'pierce_hit_p'; }
      else { pFull = true; pCaughtN = 2; bWin = true; clash.pierce = true; clash.type = 'pierce_miss_p'; }
    } else if (bIsPair && !pIsPair) {
      const [lo, hi] = spreadRange(pSpread); const v = bSpread[0].rank;
      if (lo <= v && v <= hi) { bWin = true; pCaughtN = 2; pFull = true; clash.pierce = true; clash.type = 'pierce_hit_b'; }
      else { bFull = true; bCaughtN = 2; pWin = true; clash.pierce = true; clash.type = 'pierce_miss_b'; }
    } else if (pIsPair && bIsPair) {
      clash.type = 'no_flank';
    } else {
      const [pLo, pHi] = spreadRange(pSpread), [bLo, bHi] = spreadRange(bSpread);
      pSpread.forEach(c => { if (bLo < c.rank && c.rank < bHi) { pCaughtN++; clash.pCaught.push(c); } });
      bSpread.forEach(c => { if (pLo < c.rank && c.rank < pHi) { bCaughtN++; clash.bCaught.push(c); } });
      if (pCaughtN === 2) pFull = true;
      if (bCaughtN === 2) bFull = true;
      if (pCaughtN === 0 && bCaughtN > 0) pWin = true;
      if (bCaughtN === 0 && pCaughtN > 0) bWin = true;
      if (pFull && bCaughtN === 0) clash.type = 'full_b_wins';
      else if (bFull && pCaughtN === 0) clash.type = 'full_p_wins';
      else if (pCaughtN === 0 && bCaughtN === 0) clash.type = 'no_flank';
      else if (pCaughtN > 0 && bCaughtN > 0) clash.type = 'mutual';
      else if (pCaughtN > 0) clash.type = 'partial_b_wins';
      else if (bCaughtN > 0) clash.type = 'partial_p_wins';
    }
  } else {
    clash.type = 'clutch_no_interaction';
  }

  clash.pHas = pHas; clash.bHas = bHas;
  clash.pCaughtN = pCaughtN; clash.bCaughtN = bCaughtN;
  clash.pFull = pFull; clash.bFull = bFull;
  clash.pWin = pWin; clash.bWin = bWin;
  return clash;
}

// ---------------- Round resolution (classic: draw-based, hand elimination) ----------------
// Returns a result object describing what happened, and mutates the two hand arrays / piles
// passed in via the provided draw/discard callbacks.
export function resolveRound({ pSpread, bSpread, pClutch, bClutch, playerHand, botHand, drawOne, rules = DEFAULT_RULES }) {
  function giveDraws(hand, n) {
    let drawn = 0;
    for (let i = 0; i < n; i++) {
      if (hand.length >= rules.handSize) break;
      const c = drawOne();
      if (!c) break;
      hand.push(c);
      drawn++;
    }
    return drawn;
  }

  const poolInitial = [];
  pSpread.forEach(c => poolInitial.push({ c, who: 'p' }));
  bSpread.forEach(c => poolInitial.push({ c, who: 'b' }));

  function attemptClutch(spread, who) {
    if (spread.length !== 1) return spread;
    const my = spread[0];
    const matched = poolInitial.some(x => x.who !== who && x.c.suit === my.suit);
    if (matched) {
      const extra = drawOne();
      if (extra) return [my, extra];
    }
    return spread;
  }
  if (pClutch) pSpread = attemptClutch(pSpread, 'p');
  if (bClutch) bSpread = attemptClutch(bSpread, 'b');

  let pEliminatedNow = false, bEliminatedNow = false;
  if (pClutch && pSpread.length === 1) pEliminatedNow = true;
  if (bClutch && bSpread.length === 1) bEliminatedNow = true;

  const clash = computeClash(pSpread, bSpread);
  const { pHas, bHas, pCaughtN, bCaughtN, pFull, bFull, pWin, bWin } = clash;

  let outcome = {
    type: clash.type, message: '', pDraw: 0, bDraw: 0, pActualDraw: 0, bActualDraw: 0,
    pCaught: clash.pCaught, bCaught: clash.bCaught, pierce: clash.pierce, suitBonusP: false, suitBonusB: false,
  };

  function drawFor(caughtN, full, win) {
    if (full) return 0;
    if (win) return 2;
    if (caughtN > 0) return 2 - caughtN;
    return 1;
  }

  if (pHas) {
    outcome.pDraw = drawFor(pCaughtN, pFull, pWin);
    outcome.pActualDraw = giveDraws(playerHand, outcome.pDraw);
    if (pSpread[0].suit === pSpread[1].suit && pCaughtN === 0) {
      if (bSpread.some(c => c.suit === pSpread[0].suit)) {
        outcome.pActualDraw += giveDraws(playerHand, 1);
        outcome.suitBonusP = true;
      }
    }
  }
  if (bHas) {
    outcome.bDraw = drawFor(bCaughtN, bFull, bWin);
    outcome.bActualDraw = giveDraws(botHand, outcome.bDraw);
    if (bSpread[0].suit === bSpread[1].suit && bCaughtN === 0) {
      if (pSpread.some(c => c.suit === bSpread[0].suit)) {
        outcome.bActualDraw += giveDraws(botHand, 1);
        outcome.suitBonusB = true;
      }
    }
  }

  if (pEliminatedNow) playerHand.length = 0;
  if (bEliminatedNow) botHand.length = 0;

  outcome.pSpread = pSpread;
  outcome.bSpread = bSpread;
  outcome.pEliminatedNow = pEliminatedNow;
  outcome.bEliminatedNow = bEliminatedNow;
  outcome.slots = assignSlots(pSpread, bSpread);
  return outcome;
}

// ---------------- Round resolution (Score Attack: points-based, hands always refill) ----------------
// No clutch concept here - both hands are always at full size going into a round. Doesn't touch
// hands/decks at all; the caller discards the played cards and refills both hands separately
// (see refillHand below), since that's identical regardless of what this round scored.
export function resolveScoreRound({ pSpread, bSpread }) {
  const clash = computeClash(pSpread, bSpread);
  let pPoints = 0, bPoints = 0;

  if (clash.pierce) {
    // High risk, high reward: a hit scores the piercer 2; a miss instead hands those 2 points
    // to the other side, since the gamble failed with the pair fully exposed.
    if (clash.type === 'pierce_hit_p') pPoints = 2;
    else if (clash.type === 'pierce_miss_p') bPoints = 2;
    else if (clash.type === 'pierce_hit_b') bPoints = 2;
    else if (clash.type === 'pierce_miss_b') pPoints = 2;
  } else {
    // clash.pCaughtN counts the player's OWN cards that got caught (bad for the player); the
    // player's points come from the opposite side - how many of the bot's cards they caught.
    pPoints = clash.bCaughtN;
    bPoints = clash.pCaughtN;
  }

  const outcome = {
    type: clash.type, pCaught: clash.pCaught, bCaught: clash.bCaught, pierce: clash.pierce,
    pPoints, bPoints, suitBonusP: false, suitBonusB: false,
  };

  if (pSpread.length === 2 && pSpread[0].suit === pSpread[1].suit && clash.pCaughtN === 0) {
    if (bSpread.some(c => c.suit === pSpread[0].suit)) {
      outcome.pPoints += 1;
      outcome.suitBonusP = true;
    }
  }
  if (bSpread.length === 2 && bSpread[0].suit === bSpread[1].suit && clash.bCaughtN === 0) {
    if (pSpread.some(c => c.suit === bSpread[0].suit)) {
      outcome.bPoints += 1;
      outcome.suitBonusB = true;
    }
  }

  outcome.pSpread = pSpread;
  outcome.bSpread = bSpread;
  outcome.slots = assignSlots(pSpread, bSpread);
  return outcome;
}

// Tops a hand back up to `size`, reshuffling the discard pile back into the draw deck if needed -
// same recycling behavior as the classic mode's draw callback.
export function refillHand(hand, size, drawOne) {
  while (hand.length < size) {
    const c = drawOne();
    if (!c) break;
    hand.push(c);
  }
}

export const OUTCOME_MESSAGES = {
  pierce_hit_p: 'Pierce! Your pair landed inside the bot\'s range. Clean win.',
  pierce_miss_p: 'Pierce miss — your pair missed. You lose both cards.',
  pierce_hit_b: 'The bot pierced you! Its pair landed inside your range.',
  pierce_miss_b: 'The bot\'s pierce missed — it loses both cards!',
  no_flank: 'No flank — no interaction. Both draw 1.',
  full_b_wins: 'Full flank! The bot caught both your cards.',
  full_p_wins: 'Full flank! You caught both the bot\'s cards.',
  mutual: 'Mutual catch — you each lose one card.',
  partial_b_wins: 'The bot caught one of your cards.',
  partial_p_wins: 'You caught one of the bot\'s cards!',
  clutch_no_interaction: 'Round resolved.',
};

// Same keys as OUTCOME_MESSAGES, reworded for Score Attack - no drawing/losing cards, just points.
export const SCORE_OUTCOME_MESSAGES = {
  pierce_hit_p: 'Pierce! Your pair landed inside the bot\'s range. +2 points.',
  pierce_miss_p: 'Pierce miss — your pair missed. +2 for the bot instead.',
  pierce_hit_b: 'The bot pierced you! Its pair landed inside your range. +2 for the bot.',
  pierce_miss_b: 'The bot\'s pierce missed — +2 for you instead!',
  no_flank: 'No flank — no interaction. No points either side.',
  full_b_wins: 'Full flank! The bot caught both your cards. +2 for the bot.',
  full_p_wins: 'Full flank! You caught both the bot\'s cards. +2 points.',
  mutual: 'Mutual catch — you both caught one. +1 point each.',
  partial_b_wins: 'The bot caught one of your cards. +1 for the bot.',
  partial_p_wins: 'You caught one of the bot\'s cards! +1 point.',
  clutch_no_interaction: 'Round resolved.',
};

// ---------------- Headless AI vs AI simulation (for the Test Lab balance matrix) ----------------
export function dealGame(rules = DEFAULT_RULES) {
  const deck = shuffle(makeDeck());
  return {
    handA: deck.slice(0, rules.handSize),
    handB: deck.slice(rules.handSize, rules.handSize * 2),
    drawDeck: deck.slice(rules.handSize * 2),
    discardPile: [],
  };
}

// Plays out one full headless game between two AI archetypes. No human, no UI - just used to
// gather win-rate/game-length stats for the balance matrix. `maxRounds` is a safety valve so a
// pathological rule combination (e.g. a rangeCap that makes almost nothing legal) can't hang.
export function simulateGame(aiKeyA, aiKeyB, rules = DEFAULT_RULES, maxRounds = 400) {
  const gs = dealGame(rules);
  const fnA = (AI_ARCHETYPES[aiKeyA] || AI_ARCHETYPES.pair_hunter).fn;
  const fnB = (AI_ARCHETYPES[aiKeyB] || AI_ARCHETYPES.pair_hunter).fn;

  function drawOne() {
    if (gs.drawDeck.length === 0) {
      if (gs.discardPile.length === 0) return null;
      gs.drawDeck = shuffle(gs.discardPile);
      gs.discardPile = [];
    }
    return gs.drawDeck.length ? gs.drawDeck.pop() : null;
  }

  let rounds = 0;
  while (rounds < maxRounds && gs.handA.length > 0 && gs.handB.length > 0) {
    rounds++;
    const aClutch = gs.handA.length === 1;
    const bClutch = gs.handB.length === 1;
    const aPlay = aClutch ? [gs.handA[0]] : fnA(gs.handA, rules);
    const bPlay = bClutch ? [gs.handB[0]] : fnB(gs.handB, rules);
    aPlay.forEach(c => { const i = gs.handA.findIndex(x => cardEq(x, c)); gs.handA.splice(i, 1); });
    bPlay.forEach(c => { const i = gs.handB.findIndex(x => cardEq(x, c)); gs.handB.splice(i, 1); });

    const result = resolveRound({
      pSpread: aPlay, bSpread: bPlay, pClutch: aClutch, bClutch,
      playerHand: gs.handA, botHand: gs.handB, drawOne, rules,
    });
    gs.discardPile.push(...result.pSpread, ...result.bSpread);
  }

  let winner;
  if (gs.handA.length === 0 && gs.handB.length === 0) winner = 'draw';
  else if (gs.handA.length === 0) winner = 'b';
  else if (gs.handB.length === 0) winner = 'a';
  else winner = 'timeout';
  return { winner, rounds };
}

// Runs `games` simulated matches of aiKeyA vs aiKeyB and aggregates the results.
export function simulateMatchup(aiKeyA, aiKeyB, games, rules = DEFAULT_RULES) {
  let aWins = 0, bWins = 0, draws = 0, timeouts = 0, totalRounds = 0;
  for (let i = 0; i < games; i++) {
    const { winner, rounds } = simulateGame(aiKeyA, aiKeyB, rules);
    totalRounds += rounds;
    if (winner === 'a') aWins++;
    else if (winner === 'b') bWins++;
    else if (winner === 'draw') draws++;
    else timeouts++;
  }
  return {
    games,
    aWins, bWins, draws, timeouts,
    aWinRate: aWins / games,
    bWinRate: bWins / games,
    drawRate: draws / games,
    avgRounds: totalRounds / games,
  };
}

// Plays out one full headless Score Attack game: no clutch (hands are always dealt/refilled to
// rules.handSize), points accumulate via resolveScoreRound, first to rules.pointsToWin wins.
export function simulateScoreGame(aiKeyA, aiKeyB, rules = DEFAULT_RULES, maxRounds = 200) {
  const gs = dealGame(rules);
  const fnA = (AI_ARCHETYPES[aiKeyA] || AI_ARCHETYPES.pair_hunter).fn;
  const fnB = (AI_ARCHETYPES[aiKeyB] || AI_ARCHETYPES.pair_hunter).fn;

  function drawOne() {
    if (gs.drawDeck.length === 0) {
      if (gs.discardPile.length === 0) return null;
      gs.drawDeck = shuffle(gs.discardPile);
      gs.discardPile = [];
    }
    return gs.drawDeck.length ? gs.drawDeck.pop() : null;
  }

  let aPoints = 0, bPoints = 0, rounds = 0;
  while (rounds < maxRounds && aPoints < rules.pointsToWin && bPoints < rules.pointsToWin) {
    rounds++;
    const aPlay = fnA(gs.handA, rules);
    const bPlay = fnB(gs.handB, rules);
    aPlay.forEach(c => { const i = gs.handA.findIndex(x => cardEq(x, c)); gs.handA.splice(i, 1); });
    bPlay.forEach(c => { const i = gs.handB.findIndex(x => cardEq(x, c)); gs.handB.splice(i, 1); });

    const result = resolveScoreRound({ pSpread: aPlay, bSpread: bPlay });
    aPoints += result.pPoints;
    bPoints += result.bPoints;
    gs.discardPile.push(...result.pSpread, ...result.bSpread);
    refillHand(gs.handA, rules.handSize, drawOne);
    refillHand(gs.handB, rules.handSize, drawOne);
  }

  let winner;
  if (aPoints >= rules.pointsToWin && bPoints >= rules.pointsToWin) winner = 'draw';
  else if (aPoints >= rules.pointsToWin) winner = 'a';
  else if (bPoints >= rules.pointsToWin) winner = 'b';
  else winner = 'timeout';
  return { winner, rounds, aPoints, bPoints };
}

// Runs `games` simulated Score Attack matches of aiKeyA vs aiKeyB and aggregates the results.
export function simulateScoreMatchup(aiKeyA, aiKeyB, games, rules = DEFAULT_RULES) {
  let aWins = 0, bWins = 0, draws = 0, timeouts = 0, totalRounds = 0;
  for (let i = 0; i < games; i++) {
    const { winner, rounds } = simulateScoreGame(aiKeyA, aiKeyB, rules);
    totalRounds += rounds;
    if (winner === 'a') aWins++;
    else if (winner === 'b') bWins++;
    else if (winner === 'draw') draws++;
    else timeouts++;
  }
  return {
    games,
    aWins, bWins, draws, timeouts,
    aWinRate: aWins / games,
    bWinRate: bWins / games,
    drawRate: draws / games,
    avgRounds: totalRounds / games,
  };
}
