# Putting Flank on the Web (Vercel)

This gets you a real, shareable website link (like `flank-yourname.vercel.app`) that anyone
can open in a phone or desktop browser — no app install needed. It uses the exact same code
as the Expo Go version; nothing about the game changes.

You do this **from inside Replit's Shell tab** — the same place you ran `npm install` before.
No downloading, no zip files, no extra accounts to juggle other than Vercel itself (free).

---

## Step 1 — Install the two new pieces

In the Replit **Shell** tab, type this and press Enter:

```
npm install
```

This picks up the two new dependencies (`react-native-web` and `react-dom`) that were added
to `package.json` — they're what let the app run in a browser instead of just on a phone.
Wait for it to finish (it'll go quiet and give you a new prompt line).

## Step 2 — Build the website version

Still in the Shell, run:

```
npx expo export --platform web
```

This takes a minute or two. When it's done, you'll have a new folder called `dist` in your
project — that folder is the entire website, ready to publish. You don't need to open or edit
anything inside it.

## Step 3 — Deploy it to Vercel

Still in the same Shell, run:

```
npx vercel --prod ./dist
```

The first time you run this, it will ask you to log in. It prints a message like:

```
Please visit the following URL in your browser to login:
https://vercel.com/...
```

Click that link (or copy-paste it into a new browser tab). It'll ask you to sign up or log in
to Vercel — using your GitHub, Google, or email is fine, whichever is easiest. Once you
confirm in the browser, go back to the Replit Shell — it'll automatically continue.

It may then ask a few yes/no questions like:

```
? Set up and deploy "./dist"? [Y/n]
```

Just press **Enter** to accept the default answer each time (they're all safe to accept).

When it finishes, it prints a live URL, something like:

```
✅  Production: https://flank-xyz123.vercel.app
```

**That link is your app.** Open it on any phone or computer — it works immediately, and you
can send that link to anyone.

---

## Making changes later

If you (or I) update the game later:

1. Update the files in Replit as normal.
2. Re-run the two commands from Step 2 and Step 3 (`npx expo export --platform web` then
   `npx vercel --prod ./dist`).
3. Vercel reuses the same link — no need to set anything up again, it just updates.

## If something goes wrong

- **"command not found: vercel" or similar** — that's fine, `npx` downloads it temporarily
  each time, it doesn't need to be pre-installed. Just make sure you typed `npx vercel`, not
  `vercel` alone.
- **The login link doesn't open anything after you click confirm** — go back to the Replit
  Shell tab and check if it already moved on; sometimes it continues before the browser tab
  visibly changes.
- **Stats/account data doesn't carry over from the phone app to the website** — that's
  expected. The web version and the Expo Go phone version each store their own local save
  data (a browser can't see data saved by a phone app, and vice versa). Everything else about
  the game is identical.

## Alternative: no terminal at all

If you'd rather not use the Shell commands, there's a fully drag-and-drop option:
1. In Replit, find the `dist` folder (after Step 2 above) in the file browser on the left.
2. Click the three-dot menu next to it → **Download as zip**.
3. Unzip it on your computer (double-click the zip file — most computers do this
   automatically).
4. Go to **vercel.com** in your browser, sign up/log in.
5. On the Vercel dashboard, there's a **drag and drop area** for deploying a folder directly —
   drag the unzipped folder onto it.

This achieves the exact same result as Step 3 above, just via clicking instead of typing
commands.
