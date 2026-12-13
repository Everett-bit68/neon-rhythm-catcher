NEON RHYTHM CATCHER
===================

A browser based arcade rhythm game made with html, css and javascript.
Slide the glowing catcher along the rail to catch cyan beats, dodge red spikes and collect green health orbs through three escalating stages and an Endless mode.

CONTROLS
--------

- Move Catcher: Mouse movement, Touch drag, Left/Right Arrow keys, or A / D
- Pause / Resume: P or click PAUSE [P] / RESUME [P]
- Toggle Visual FX: V or click FX ON [V] / FX OFF [V]
- Mute / Unmute Audio: M or click MUTE [M] / UNMUTE [M]
- Reset Run: R or click RESET [R]

GAMEPLAY & MECHANICS
--------------------
- Beats (Cyan Circles): Earn 100 points each and build your streak. Missing a beat resets your streak to 0 and plays a miss cue.
- Streaks Milestones: Catch 5 beats in a row for +250 bonus and to activate milestone particles, shockwave, popup and chime.
- Spikes (Red Diamonds): When you hit a spike, your streak is reset to 0, costs 1 life (starts with 3 lives) triggers hit flash/particles/shockwave and ends the run when lives reaches 0.
- Health Orbs (Green Orbs): Appear randomly (8% chance) only when lives are below the cap of 3. Collecting one gives +1 life (up to 3) or +50 bonus points if you are already at max lives. Missing a health orb doesn’t break your beat streak.

PROGRESSION & BEST SCORE
------------------------

- Stage 1: Starts at drop speed 1.15 and spawn interval 135.
- Stage 2: Unlocks at 1,200 points (faster drop speed, tighter spawns, higher spike chance).
- Stage 3: Unlocks at 2,800 points (higher drop speed, faster spawns, denser spikes).
- Endless Mode: Unlocks at 4,600 points and scales speed, spawn rate, and spike chance dynamically.
- Best Score: Saved automatically in localStorage under "neon_rhythm_catcher_best_score".

AUDIO & VISUAL JUICE
--------------------

- Uses a procedural Web Audio synthesizer to generate pitch-scaled beat notes, health chimes, milestone cues, stage-up fanfares, miss cues and spike hit sounds, no external audio files required.
- V to toggle catchers squash and stretch, rail pulse glow, burst particles, shockwave rings and floating popups at any time.

HOW TO RUN IT
-------------
- Open index.html directly in a modern browser.

GAMEPLAY SCREENSHOT
-------------------
<img width="1917" height="907" alt="game screenshot" src="https://github.com/user-attachments/assets/fa131bbf-f12a-4534-8e8d-0e2d02edcc59" />
