# Flank — Mobile App

A minimal black/white Expo app: play Flank against an AI opponent on your phone via Expo Go.

## Setting this up on Replit

1. Create a new Repl → choose the **Expo** template (or a blank Node.js repl — either works).
2. Upload/paste all the files from this project, keeping the folder structure exactly as-is:
   ```
   App.js
   app.json
   package.json
   components/
     PlayingCard.js
     RoundTable.js
     BottomNav.js
   engine/
     flankEngine.js
     storage.js
   screens/
     GameScreen.js
     AccountScreen.js
     SettingsScreen.js
     HowToPlayScreen.js
   ```
3. In the Replit Shell tab, run:
   ```
   npm install
   ```
4. Start the dev server:
   ```
   npx expo start
   ```
   (If Replit's own "Run" button is configured for something else, just use the Shell — it's
   more reliable for Expo's interactive CLI output.)
5. Expo will print a QR code in the terminal/console. Open **Expo Go** on your phone (iOS App
   Store / Google Play), and scan it. The app should load directly onto your phone.

If the QR code doesn't connect (common on some networks/Replit setups), run instead:
```
npx expo start --tunnel
```
This routes the connection through Expo's servers instead of relying on local network
discovery, which is more reliable from Replit specifically.

## What's in the app

- **Play tab** — the actual game. 5-slot round layout (leftmost / left / middle / right /
  rightmost) shows exactly which cards got caught each round, with a smooth slide-in
  animation. Defaults to the "Optimised" AI opponent.
- **Account tab** — win/loss/draw record, average game length, a play-style breakdown (wide
  vs mid vs narrow plays), and pierce/suit-bonus stats. Persisted locally on your device via
  AsyncStorage, so it survives app restarts.
- **Opponent tab** — switch which AI archetype you're playing against. All 8 are the same
  archetypes we stress-tested extensively during design (see the ranking below).
- **How to Play tab** — full rules reference, no need to leave the app.

## AI opponent strength (from our own testing)

| Archetype | Relative strength |
|---|---|
| Optimised (pair_hunter) | Strongest overall |
| Wide | Very strong |
| Suit Stacker | Strong, situational |
| High Roller / Low Roller | Solid, roughly even with each other |
| Balanced | Middling |
| Random | Weak |
| Narrow | Weakest — good for practicing pierce defense specifically |

## Editing / iterating

The whole game engine lives in one file: `engine/flankEngine.js`. It has zero dependency on
React Native — it's pure JS — so if you want to test rule changes quickly without relaunching
the app, you can run it directly with plain Node (copy it to a `.mjs` file and `import` it in
a small test script) before wiring changes back into the UI.

The 5-slot layout logic is the `assignSlots()` function in that same file — that's the piece
that decides which of the 5 visual positions (leftmost/left/middle/right/rightmost) each
card lands in for a given round.
