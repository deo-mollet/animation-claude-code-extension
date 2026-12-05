# Animation Claude Code Extension

Un mod qui habille le terminal aux couleurs de la saison en cours. La saison se calcule toute seule
à partir de la date (dates astronomiques, hémisphère nord) :

| Saison | Période | Couleurs |
| --- | --- | --- |
| ✿ Printemps | 20 mars → 20 juin | rose, menthe, bleu ciel |
| ☀ Été | 21 juin → 21 sept. | jaune soleil, orange, corail |
| ❦ Automne | 22 sept. → 20 déc. | rouille, citrouille, ocre |
| ❄ Hiver | 21 déc. → 19 mars | glace, bleu givre, blanc |

Ce qui change :

- **Scène animée en pixel art**, tout en haut de l'écran : des arbres de saison et ce qui tombe autour (feuilles d'automne, flocons, pétales, lucioles d'été sous le soleil). Elle reste dans l'en-tête et ne touche pas à la zone de saisie.
- **Accueil** : le nombre de jours restants dans la saison sous le logo.
- **Barre d'état** : l'étiquette de la saison en couleur (`❄ Hiver · J-42`), devant votre propre barre d'état si vous en avez une.
- **Indicateur de travail** : le symbole de la saison s'ajoute à l'animation.
- **Zone de saisie** : une phrase d'invite de saison quand elle est vide.

Rien à configurer : le thème change de lui-même le jour où la saison change.

## Installation

```
/plugin install animation-claude-code-extension --marketplace deo-mollet/animation-claude-code-extension
```

Répondez `y` pour ajouter le marketplace, puis choisissez une portée.

