# Tidy Wish ✦

A pastel chore lottery and gacha game for a shared home, all in one file: `index.html`.

- **Draw tasks**: tick the chores for the day, spin the lottery, and everyone gets tasks. Nobody gets more than 8 points of assigned tasks a day. Leftovers and ⭐ special bounties go to "Up for grabs" for anyone who wants extra points.
- **Only the game master ticks tasks off.** Everyone else can only look.
- **Wish (gacha)**: 10 points = 1 wish. The odds work like Genshin's: violet (super rare) is 0.6% per wish, chances start climbing at wish 74, and wish 90 is guaranteed. Rare (red) is guaranteed at least once every 10 wishes. Wishing unlocks after 2 "good days" (at least 80% of assigned tasks done) in the last 7 days.
- **Stardust shop**: every wish drops stardust, and you can turn unwanted rewards into stardust. Spend it on a normal or rare reward of your choice. Violet rewards are gacha-only.
- **Rewards run out**: each reward can have stock that refills weekly or monthly, or never. Won rewards expire (after 7 days, at the end of the week, etc.).
- **Leaderboard** (today / this week / all time), weekly MVPs, automatic badges, and special badges you hand out yourself.

Everything (tasks, points, rewards, stock, odds, rules) can be edited in the **Setup** tab.

## Using it on just your phone

Open `index.html` in your phone's browser. That's it. The game saves in that browser.
Use **Setup → Backup** now and then to download a copy.

## Letting housemates watch (no accounts needed for them)

The game lives at **https://4zaleas.github.io/tidy-wish/** once GitHub Pages is on.
Housemates just open that link and get a read-only view that refreshes every few minutes (or when they tap ↻).
Only devices that hold your token can change anything.

1. **Turn on Pages:** in this repo go to **Settings → Pages**. Under "Build and deployment" choose **Deploy from a branch**, pick **`main`** and **`/ (root)`**, then **Save**. After about a minute the link above works.
2. **Make a token** (a key that lets *your* devices save the game here): **GitHub → your avatar → Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**.
   - Name: anything, e.g. `tidy-wish`. Expiration: your choice (you'll paste a new one when it runs out).
   - Repository access: **Only select repositories** → `4zaleas/tidy-wish`
   - Permissions → Repository permissions → **Contents: Read and write**
   - Generate it and copy it (it starts with `github_pat_`).
3. **Connect your devices:** open the link on your phone → **⚙️ Setup → Sharing with housemates** (at the bottom; housemates see it as "Game master login") → paste the token → **Connect**. Do the same on your computer if you want to run the game from both.
   If you already played on a device before connecting, it asks whether to upload that game or use the one online.
4. **Send the link to your housemates.** That's it.

Keep the token to yourself: anyone with it could change the scores. If it leaks, delete it on GitHub and make a new one.

The game data (names, points, rewards) is public to anyone who finds the link or this repo, so nicknames are fine.
It's saved as `data.json` on a separate `tidywish-data` branch, so the page isn't rebuilt every time you tick a task.
