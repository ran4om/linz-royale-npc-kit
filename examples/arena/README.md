# Campus NPC playtest

This demo puts four kit characters in the JKU Code Clash practice arena. It runs in one browser tab. Try a supply or a DJ effect with the buttons first, then ask for the same action by voice.

## Start the demo

Use Node 24, npm, Git, Python 3.10+ and a recent desktop browser. Clone [jku-code-clash](https://github.com/ran4om/jku-code-clash) beside this SDK checkout with its history. For another location, set `JKU_GAME_DIR` to the game checkout. From the SDK root run

```sh
npm ci
npm run arena:build
npm run arena:serve
```

Open [localhost:8000](http://localhost:8000). If using a forwarded port, keep the same localhost address on the browser device. The relay binds to Windows or local machine loopback. Stop it with Ctrl+C.

The build reads the arena baseline at `a6ba3dc` through Git, applies `arena.patch` only in the ignored `.game` folder, and builds the result with Vite. It leaves the game checkout untouched. Rebuild after changing source. The directory uses coordinates adapted to this smaller practice map. The larger game's map, multiplayer and deployment are separate.

## Find the cast

Enter the arena. Use WASD to move, the mouse to aim and **N** to open the directory. Choose a number or click a name, then rotate until the arrow points up and walk forward. The route leads around buildings and through the south doorway. Approach within 4.5 metres and press **V**. Walk out or press **V** again to stop a call. The round keeps running during a visit.

| Key | Room | Try this |
| --- | --- | --- |
| 1 | K01 · Professor Segfault | Ask for a programming tip, then request another to check the five-minute cooldown. |
| 2 | M01 · Mensa-Sepp | Fire a few rounds, then ask for ammo. When injured, try an espresso instead. |
| 3 | SP04 · Heli | Request a 25-point shield, a 20% cooldown reduction on future abilities or directions to a terminal. |
| 4 | T01 · DJ Donauwelle | Ask for local sightings, a tram bell, confetti, a light show or a campus announcement. |

One successful supply is allowed per conversation, with 90 match seconds between grants from the same NPC and four grants per match. Full health or ammo and duplicate upgrades do not consume a grant. Shield absorbs bot and ring damage. Hack penalties still cost health. Map pins last up to 45 seconds. The DJ uses recent combat and sightings from the past minute. Announcements appear on the HUD and propagate to local same-origin arena tabs. Effects have a five-second cooldown.

## Voice and privacy

OpenAI Realtime uses the local Python relay for the WebRTC handshake. Enable microphone access in your browser and use a project key in the dialog. Audio goes to OpenAI and calls incur API charges. The Windows relay uses DPAPI under the Windows account to encrypt the credential. The browser keeps the encrypted token for reuse across all four characters. Treat it as sensitive. Select **Forget key** to remove it from this browser. Other operating systems require re-entry. Keep this development relay private.

Supplies, directory, local reports and effects work without a key. Voice permissions and rewards are checked in the local game. A competitive server should own those checks before public multiplayer play.

## Implementation and tests

- `prepare.mjs` reads kit personas and connects the SDK supply limiter. It copies the supplied WorldProps, HumanFigure and PBR sources at build time and supplies the parent game's palette tokens.
- `shared/characters.js` instantiates the teacher, barista, sysadmin and local rigs and blends their idle poses into eye contact during visits.
- `shared/campus.js` owns the directory, proximity, recent events and conversation lifetime. `shared/voice.js` handles WebRTC and tool calls. The quick actions and voice tools share the same validation in `shared/campusActions.js`.
- `npm run arena:build` also tests routes across spawn points and between rooms, permissions, cooldowns and caps. `npm run check` runs the SDK suite.
- With Edge and Python Playwright installed, run `python -X utf8 examples/arena/check_browser.py` against the running demo. It uses a fresh browser context, fake microphone, intercepted session requests and simulated Realtime events. Check actual spoken audio separately with a live call.
