# Tidy Wish ✦

A pastel chore lottery and points shop for a shared home, all in one file: `index.html`.

- **Draw tasks**: tick the chores for the day (the last draw's picks start ticked, or tick a whole room at once), spin the lottery, and everyone gets tasks at random. Nobody gets more than 8 points of assigned tasks a day. Whatever doesn't fit goes to "Up for grabs".
- **Tasks by room**: kitchen, dining room, living room, bedroom, study room, library, bathroom, hallway, plus laundry and errands. Points follow effort: everyday tasks are 1–5 (watering the plants is 1, washing all the dishes is 5).
- **🔁 Every-day tasks**: routine jobs like feeding the cats or watering the plants aren't in the lottery. They show up every day for whoever does them, 1 point each.
- **⭐ Special tasks**: big jobs worth 6–8 points, up for grabs on top of the daily 8. Each one comes back every week or every month (or only when you put it up). Unfinished ones vanish when their week or month ends.
- **Swap or let go**: a player can swap an assigned task with someone (or with one from Up for grabs), or let it go to Up for grabs. Small tasks (1–3 pts) once every 2 days, big ones (4–5 pts) once every 4 days. Extras and specials can be let go anytime. A 🎟️ swap pass from the shop skips the wait once.
- **Only the game master ticks tasks off.** Everyone else can only look.
- **Points shop**: spend points on rewards. Each one has a price: small treats under 25 points are blue, bigger ones are red, and the super special ones (100+, mostly things that cost money) are violet. Free time is 1 point per 5 minutes. The shop opens after 2 "good days" (at least 80% of assigned tasks done) in the last 7 days.
- **Rewards run out**: each reward can have stock that refills weekly or monthly, or never. Bought rewards expire (after 7 days, at the end of the week, etc.).
- **Leaderboard** (today / this week / all time), weekly MVPs, automatic badges, and special badges you hand out yourself.

Everything (housemates, tasks and their points, rewards and their prices, stock, swap rules) can be edited in the **Setup** tab. Rewards can also be added from the **Shop** tab.

## Using it on just your phone

Open `index.html` in your phone's browser. That's it. The game saves in that browser.
Use **Setup → Backup** now and then to download a copy.

## Letting housemates watch (no accounts needed for them)

The game lives at **https://4zaleas.github.io/tidy-wish/** once GitHub Pages is on.
Housemates just open that link and get a read-only view that refreshes every few minutes (or when they tap ↻).
Only devices that hold your token can change anything.

1. **Turn on Pages:** in this repo go to **Settings → Pages**. Under "Build and deployment" choose **Deploy from a branch**, pick **`main`** and **`/ (root)`**, then **Save**. After about a minute the link above works.
2. **Connect your phone:** open the link → **⚙️ Setup** (or tap **🔑 I'm the game master**) and follow the 3 steps there:
   1. Tap **🔑 Make my key on GitHub**. It opens [this pre-filled page](https://github.com/settings/personal-access-tokens/new?name=Tidy+Wish&description=Lets+the+Tidy+Wish+game+save+to+4zaleas%2Ftidy-wish.+Keep+it+secret%21&expires_in=366&contents=write&target_name=4zaleas) (name, 1-year expiry and the "Contents: Read and write" permission are already set).
      Under **Repository access** tap **Only select repositories** and pick **tidy-wish**, then **Generate token** and copy it.
   2. Come back, tap **📋 Paste** (or long-press the box → Paste).
   3. Tap **Connect**. If something's off, the app says exactly what to fix.
3. **Your computer too (optional):** open the same link there and paste the same key, or make a second one the same way.
4. **Send the link to your housemates.** That's it.

Keep the token to yourself: anyone with it could change the scores. If it leaks, delete it on GitHub and make a new one.

The game data (names, points, rewards) is public to anyone who finds the link or this repo, so nicknames are fine.
It's saved as `data.json` on a separate `tidywish-data` branch, so the page isn't rebuilt every time you tick a task.
