# Animation Claude Code Extension

Un mod qui habille le terminal aux couleurs de la saison en cours. La saison se calcule toute seule
à partir de la date (dates astronomiques, hémisphère nord) :

| Saison | Période | Couleurs |
| --- | --- | --- |
| ✿ Printemps | 20 mars → 20 juin | rose, menthe, bleu ciel |
| ☀ Été | 21 juin → 21 sept. | jaune soleil, orange, corail |
| ❦ Automne | 22 sept. → 20 déc. | rouille, citrouille, ocre |
| ❄ Hiver | 21 déc. → 19 mars | glace, bleu givre, blanc |

Les sapins, le chalet et le rocher sont des sprites dessinés pixel par pixel (format « sprite text », dans `hooks/sprites.ts`) ; chaque saison ne change que leurs couleurs.

Ce qui change :

- **Décor plein écran** (mode `/tui`) : un paysage de saison derrière toute l'interface, avec montagne, sapins, chalet aux fenêtres allumées et fumée qui monte, plus la neige, les feuilles ou les pétales qui tombent sur toute la fenêtre. Le paysage s'arrête juste au-dessus de la barre de saisie, qui reste vide et immobile ; il est très légèrement flouté et les particules glissent en douceur dans le ciel. Il ne s'affiche que dans les zones vides : jamais par-dessus le texte.
- **Réponses lisibles** : chaque réponse est posée sur un panneau bleu nuit uni (le décor ne passe plus entre les lignes), avec des marges et des lignes de 100 caractères au plus.
- **Scène animée en pixel art**, tout en haut de l'écran : des arbres de saison et ce qui tombe autour (feuilles d'automne, flocons, pétales, lucioles d'été sous le soleil). Elle reste dans l'en-tête et ne touche pas à la zone de saisie.
- **Accueil** : le nombre de jours restants dans la saison sous le logo.
- **Barre de saisie universelle** (mode plein écran) : plus courte, fermée par un coin arrondi, avec les raccourcis `↑ Re-ask · ⇧⇥ Plan · ⚙ /config` juste à sa droite. Elle est remontée de 2 lignes (`SOUS_LA_BARRE` dans `hooks/decor.ts`), la même toute l'année, sans rien qui bouge autour.

Rien à configurer : le thème change de lui-même le jour où la saison change.

## Installation

```
/plugin install animation-claude-code-extension --marketplace deo-mollet/animation-claude-code-extension
```

Répondez `y` pour ajouter le marketplace, puis choisissez une portée.

