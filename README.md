# Animation Claude Code Extension

A Claude Code mod that turns your terminal into a living pixel-art landscape: it follows the **season**, the **time of day**, the **real weather** (optional), the **holidays**, and **what Claude is doing** right now.

| Winter (Christmas lights) | Spring (dawn) |
| --- | --- |
| ![Winter](docs/hiver.gif) | ![Spring](docs/printemps.gif) |
| **Summer (fireflies at night)** | **Autumn (daytime)** |
| ![Summer](docs/ete.gif) | ![Autumn](docs/automne.gif) |
| **Claude reacts: a lumberjack works while a command runs, a shooting star when the answer is done** | **Real weather: a storm with wind and rain** |
| ![Reactions](docs/reactions.gif) | ![Storm](docs/pluie.gif) |

*These previews come from the mod's own renderer, outside the terminal. In the terminal, the sky is your terminal's background color.*

## What it does

- **Exact seasons.** Equinoxes and solstices are computed to the minute (Meeus algorithm). Northern or southern hemisphere.
- **Day and night.** The sun moves across the sky from sunrise to sunset. The landscape's sky turns blue by day and orange near the horizon at dawn and dusk. At night you get the moon, twinkling stars and lit cabin windows.
- **Claude's activity:**
  - While Claude thinks, the chimney smokes harder and the windows flicker.
  - While a tool runs, a lumberjack chops wood.
  - When a command fails, a gust of wind blows.
  - When the answer is done, a shooting star crosses the sky.
- **Holidays.** Lights on the big fir in December, pumpkins in late October, fireworks on New Year's Eve, and on the day a season changes, a mix of the old season's particles and the new one's.
- **A little different every day.** The forest and the stars are seeded by the date.
- **Real weather (opt-in).** Rain, snow, storms with lightning, clouds and wind, from [Open-Meteo](https://open-meteo.com) (free, no key). Only the city name you set and rounded coordinates are sent.
- **Smooth.** 30 fps, with the scene's time tied to the clock (a late frame never makes it jump) and particles placed between pixels. A frame takes about 1 ms to compute.
- **Accessible:**
  - `NO_COLOR` turns the scenery off.
  - Setting `animations` to off gives a still image.
  - The mod follows Claude Code's light or dark theme.

In full-screen mode (`/tui`), the landscape has its own 15-row band just below the prompt, so text never runs over it. Behind the conversation there are only a few still, twinkling stars: nothing moves behind the text and there are no dark boxes around letters. On the normal screen, a smaller animated scene sits at the top, above the logo.

## The `/saison` command

```
/saison                                         show the theme's state
/saison printemps | ete | automne | hiver       preview a season
/saison jour | nuit | aube | crepuscule         force the time of day
/saison clair | nuages | pluie | neige | orage   simulate the weather
/saison noel | halloween | nouvel-an | changement   simulate a holiday
/saison reflexion | outil | erreur | fini       replay a reaction
/saison auto                                    back to automatic
```

## Settings (`/config`)

| Setting | Values | Default |
| --- | --- | --- |
| `hemisphere` | `nord`, `sud` | `nord` |
| `animations` | on / off (still image) | on |
| `fond` | `auto`, `sombre`, `clair` | `auto` (follows Claude Code's theme) |
| `meteo` | on / off | off |
| `ville` | a city name, e.g. `Montréal` | empty |

## Install

**In your terminal** (one line):

```
claude plugin marketplace add deo-mollet/animation-claude-code-extension && claude plugin install animation-claude-code-extension@animation-claude-code-extension
```

**Or inside Claude Code:**

```
/plugin install animation-claude-code-extension --marketplace deo-mollet/animation-claude-code-extension
```

Answer `y` to add the marketplace, then pick a scope (`user` = every project).

The mod then loads every time you start `claude`. To update it later:

```
claude plugin marketplace update animation-claude-code-extension && claude plugin update animation-claude-code-extension@animation-claude-code-extension
```

## Development

```
claude plugin validate .
claude plugin test .
```

The sprites (fir, cabin, rock, lumberjack, pumpkin) are drawn pixel by pixel as "sprite text" in `hooks/sprites.ts`.

---

## En français

Un mod qui habille le terminal d'un paysage en pixel art. Il suit la saison, l'heure, la météo réelle (en option), les fêtes et ce que fait Claude :

- Pendant que Claude réfléchit, la fumée de la cheminée s'épaissit.
- Pendant qu'une commande tourne, un bûcheron fend du bois.
- Quand une commande échoue, une rafale de vent passe.
- Quand la réponse est finie, une étoile filante traverse le ciel.

Tape `/saison` pour voir l'état du thème et prévisualiser une saison, un moment, une météo ou une fête. Les réglages (hémisphère, animations, fond clair ou sombre, météo et ville) sont dans `/config`.

### Installer

Dans le terminal, une seule ligne :

```
claude plugin marketplace add deo-mollet/animation-claude-code-extension && claude plugin install animation-claude-code-extension@animation-claude-code-extension
```

Ou dans Claude Code : `/plugin install animation-claude-code-extension --marketplace deo-mollet/animation-claude-code-extension`, puis `y` et la portée `user`. Le mod se charge ensuite à chaque lancement de `claude`.
