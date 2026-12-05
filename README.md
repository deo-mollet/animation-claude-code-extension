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

- **Décor plein écran** (mode `/tui`) : un paysage de saison derrière toute l'interface, avec montagne, sapins, chalet aux fenêtres allumées et fumée qui monte, plus la neige, les feuilles ou les pétales qui tombent sur toute la fenêtre. Le paysage s'arrête juste au-dessus de la barre de saisie, qui reste vide et immobile ; il est très légèrement flouté et les particules glissent en douceur dans le ciel. Il ne s'affiche que dans les zones vides : jamais par-dessus le texte.
- **Réponses aérées** : une marge de chaque côté des réponses pour qu'elles ne collent pas aux bords.
- **Scène animée en pixel art**, tout en haut de l'écran : des arbres de saison et ce qui tombe autour (feuilles d'automne, flocons, pétales, lucioles d'été sous le soleil). Elle reste dans l'en-tête et ne touche pas à la zone de saisie.
- **Accueil** : le nombre de jours restants dans la saison sous le logo.
- **Barre de saisie universelle** (mode plein écran) : son bout droit est arrondi et porte les raccourcis `↑ Re-ask · ⇧⇥ Plan · ⚙ /config`, dans la couleur des traits de la barre. Elle est remontée de 2 lignes et raccourcie de 6 colonnes à droite, posée sur un sol fixe (réglable avec `SOUS_LA_BARRE` et `MARGE_DROITE` dans `hooks/decor.ts`). Elle est la même toute l'année, sans animation au-dessus ni en dessous.

Rien à configurer : le thème change de lui-même le jour où la saison change.

## Installation

```
/plugin install animation-claude-code-extension --marketplace deo-mollet/animation-claude-code-extension
```

Répondez `y` pour ajouter le marketplace, puis choisissez une portée.

