# Cyber Shooter

A simple space shooting game made with plain **HTML, CSS and JavaScript**.
No libraries, no frameworks, no installation. Just open it in a browser and play.

Made as an OJT (on-the-job training) project.

## How to run

1. Put `index.html`, `style.css` and `script.js` in the same folder.
2. Double-click `index.html` to open it in your browser (Chrome, Edge, Firefox).
3. Click **START GAME** (or press **Enter**).

## Goal

Shoot the enemies before they reach the bottom of the screen.
You start with 3 lives. You lose a life when:

- an enemy reaches the bottom, or
- an enemy crashes into your ship (unless you have a shield).

The game ends when your lives reach 0. Your high score is saved in the browser.

## Controls

| Action | Keyboard | Mouse / Touch | Mobile buttons |
|--------|----------|---------------|----------------|
| Move | `A` / `D` or Left / Right arrows | Move the pointer over the game screen | LEFT / RIGHT |
| Shoot | `Space` | Click or hold (touch and hold) | FIRE |
| Pause | `P` | PAUSE button | PAUSE button |
| Start | `Enter` | START GAME button | START GAME button |

There is also a **SOUND** button to turn the sound effects on or off.

## Game features

- **Levels:** a new level starts every 100 points. Enemies get faster and appear more often.
- **Combo:** destroy enemies without getting hurt to build a combo.
  Every 5 kills in a row increases your score multiplier (x2, x3 ... up to x5).
  Losing a life resets the combo.
- **Different enemies:**

  | Enemy | Looks like | Appears from | Notes |
  |-------|-----------|--------------|-------|
  | Normal | Pink / orange square | Level 1 | 1 hit, 10 points |
  | Fast | Small yellow square | Level 2 | 1 hit, 15 points, moves quickly |
  | Tough | Big purple square | Level 3 | 3 hits, 30 points, has a health bar |

- **Power-ups:** destroyed enemies sometimes drop a coloured circle. Move your ship into it to collect it.

  | Letter | Colour | Effect |
  |--------|--------|--------|
  | R | Orange | Rapid fire for 10 seconds |
  | S | Blue | Shield for 10 seconds (protects from crashes) |
  | T | Green | Triple shot for 10 seconds |
  | + | Pink | One extra life (maximum 5) |

- **Effects:** explosions, moving stars, floating score text, screen shake when you get hit,
  and small sound effects made in code (no sound files needed).

## Files

```
cyber-shooter/
├── index.html   # page layout: info bar, canvas, buttons
├── style.css    # colours and layout
├── script.js    # all the game logic
└── README.md    # this file
```

## How the code is organised (script.js)

The code is split into small sections with comments:

1. **Game variables:** score, lives, level, combo, timers
2. **Sound:** a small `beep()` function using the Web Audio API
3. **Drawing functions:** draw the player, bullets, enemies, power-ups and effects
4. **Player / Bullets / Enemies / Power-ups:** how each one moves and behaves
5. **Collision:** `isTouching()` checks if two rectangles overlap
6. **Score, lives, level:** updates the numbers on the page
7. **Game control:** start, pause and game over
8. **Game loop:** `gameLoop()` runs every frame using `requestAnimationFrame`
9. **Input:** keyboard, mouse / touch and on-screen buttons

## Easy things to change

All of these are near the top of the related functions in `script.js`:

- Number of lives: `lives = 3` in `startGame()`
- Points needed for each level: `score / 100` in `updateLevel()`
- Power-up length: `POWER_TIME` (600 frames is about 10 seconds)
- Power-up drop chance: `Math.random() < 0.12` in `destroyEnemy()` (0.12 means 12%)
- Player speed: `speed: 6` in the `player` object
- Colours: change the hex colour codes in `style.css` and the draw functions

## Ideas for the future

- Boss enemy every 5 levels
- Different ship designs to choose from
- Pause menu and difficulty setting
- Online high score list

## Technologies used

- HTML5 and the Canvas API
- CSS3 (flexbox and a media query for mobile)
- JavaScript (no libraries)
- `localStorage` for the high score
