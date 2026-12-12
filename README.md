# Animation Claude Code Extension

**Your Claude Code terminal becomes a living pixel-art landscape.** It follows the season, the time of day, the holidays, the real weather (optional) and what Claude is doing right now.

![Winter, with Christmas lights](docs/hiver.gif)

## Install in one line

```
claude plugin marketplace add deo-mollet/animation-claude-code-extension && claude plugin install animation-claude-code-extension@animation-claude-code-extension
```

Then start `claude`: the landscape is there, and it comes back every time you launch it. Full-screen mode (`/tui`) is recommended.

<details>
<summary>Prefer to install from inside Claude Code?</summary>

```
/plugin install animation-claude-code-extension --marketplace deo-mollet/animation-claude-code-extension
```

Answer `y` to add the marketplace, then pick the `user` scope (every project).
</details>

## Gallery

| Spring (dawn) | Summer (fireflies at night) |
| --- | --- |
| ![Spring](docs/printemps.gif) | ![Summer](docs/ete.gif) |
| **Autumn (daytime)** | **Real weather: storm, wind and rain** |
| ![Autumn](docs/automne.gif) | ![Storm](docs/pluie.gif) |

**Claude reacts:** a lumberjack works while a command runs, and a shooting star crosses the sky when the answer is done.

![Reactions](docs/reactions.gif)

*These previews come from the mod's own renderer. In your terminal, the sky is your terminal's background color.*

## What it does

| | |
| --- | --- |
| **Seasons** | Equinoxes and solstices computed to the minute (Meeus algorithm). Northern or southern hemisphere. |
| **Time of day** | The sun crosses the sky from sunrise to sunset; the sky turns orange at dawn and dusk. At night: moon, twinkling stars, lit cabin windows. |
| **Claude's activity** | Thinking: the chimney smokes and the windows flicker; when Claude stops, the last puffs drift away. Tool running: a lumberjack chops wood. Failed command: a gust of wind. Answer done: a shooting star. |
| **Holidays** | Lights on the big fir in December, pumpkins in late October, fireworks on New Year's Eve, and both seasons' particles on the day the season changes. |
| **Weather** (opt-in) | Rain, snow, storms with lightning, clouds and wind, from [Open-Meteo](https://open-meteo.com). Free, no API key. |
| **Menu bar (macOS)** | A mini Claude per terminal sits in the menu bar, numbered in the order the terminals were opened (1 = the oldest). He walks while Claude works, waves when Claude needs you, and rests when it's done. Built on first launch with `swiftc` (Xcode Command Line Tools); without them, nothing happens. |
| **Every day is different** | The forest and the stars are seeded by the date. |

In full-screen mode the landscape has its own 15-row band just below the prompt, so text never runs over it. Behind the conversation there are only a few still stars. On the normal screen, a smaller scene sits at the top, above the logo.

It runs at 30 fps, and one frame takes about 1 ms to compute.

## Try every scene with `/saison`

```
/saison                                         show the theme's state
/saison printemps | ete | automne | hiver       preview a season
/saison jour | nuit | aube | crepuscule         force the time of day
/saison clair | nuages | pluie | neige | orage   simulate the weather
/saison noel | halloween | nouvel-an | changement   simulate a holiday
/saison reflexion | outil | erreur | fini       replay a reaction
/saison auto                                    back to automatic
```

## Settings

Change them in `/config`, or with `/plugin configure animation-claude-code-extension@animation-claude-code-extension`.

| Setting | Values | Default |
| --- | --- | --- |
| `hemisphere` | `nord`, `sud` | `nord` |
| `animations` | on / off (still image, saves battery) | on |
| `fond` | `auto`, `sombre`, `clair` | `auto` (follows Claude Code's theme) |
| `meteo` | on / off | off |
| `ville` | a city name, e.g. `Montréal` | empty |
| `barre` | on / off (menu bar icon, macOS) | on |

To get real weather, turn `meteo` on and set `ville`.

**Accessibility:** `NO_COLOR` turns the scenery off, and `animations` off gives a still image.

**Privacy:** the weather feature is off by default. When it is on, only the city name and rounded coordinates are sent to open-meteo.com. Nothing else leaves your computer.

## Update or remove

```
# update
claude plugin marketplace update animation-claude-code-extension && claude plugin update animation-claude-code-extension@animation-claude-code-extension

# uninstall
claude plugin uninstall animation-claude-code-extension@animation-claude-code-extension
```

## FAQ

**Letters in front of the chimney smoke have a dark box behind them.**
That comes from the terminal: it paints its own background under each letter. Nothing else in the scene moves behind text.

**The sky looks different from the GIFs.**
In the terminal, the sky is your terminal's background color. Only the landscape band paints its own sky.

**I see nothing.**
Check that `NO_COLOR` is not set, then run `/saison` to see the theme's state. Tested with Claude Code 2.1.337.

## Development

```
git clone https://github.com/deo-mollet/animation-claude-code-extension
claude --plugin-dir ./animation-claude-code-extension   # run it from the folder

claude plugin validate .
claude plugin test .
```

The sprites (fir, cabin, rock, lumberjack, pumpkin) are drawn pixel by pixel as "sprite text" in `hooks/sprites.ts`. The season maths are in `hooks/saison.ts`, and the scene in `hooks/scene.ts`.

## License

[MIT](LICENSE)

---

## En français

Un mod qui transforme le terminal de Claude Code en paysage pixel art vivant. Il suit la saison, l'heure, les fêtes, la météo réelle (en option) et ce que fait Claude :

- Pendant que Claude réfléchit, la fumée de la cheminée s'épaissit.
- Pendant qu'une commande tourne, un bûcheron fend du bois.
- Quand une commande échoue, une rafale de vent passe.
- Quand la réponse est finie, une étoile filante traverse le ciel.

### Installer

Dans le terminal, une seule ligne :

```
claude plugin marketplace add deo-mollet/animation-claude-code-extension && claude plugin install animation-claude-code-extension@animation-claude-code-extension
```

Lance ensuite `claude` : le paysage apparaît à chaque démarrage. Le mode plein écran (`/tui`) est recommandé.

Tu peux aussi l'installer depuis Claude Code. Tape `/plugin install animation-claude-code-extension --marketplace deo-mollet/animation-claude-code-extension`, réponds `y`, puis choisis la portée `user`.

### Utiliser

- `/saison` montre l'état du thème. Il permet aussi de prévisualiser une saison, un moment de la journée, une météo ou une fête.
- Les réglages sont dans `/config` : hémisphère, animations, fond clair ou sombre, météo et ville.
- Pour la météo réelle, active `meteo` et indique ta `ville`. Seuls le nom de la ville et des coordonnées arrondies sont envoyés à open-meteo.com.

### Mettre à jour ou désinstaller

Utilise les commandes de la section *Update or remove* ci-dessus.
