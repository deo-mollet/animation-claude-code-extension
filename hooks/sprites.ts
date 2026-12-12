// Sprites du décor, dessinés pixel par pixel avec le skill pixel-art (format « sprite text » :
// la palette, puis une lettre par pixel, '.' transparent). Les couleurs écrites ici sont celles de l'hiver ;
// chaque saison remplace certaines lettres (SPRITES_SAISON dans decor.ts). Pour revoir un sprite :
// copie son texte dans un .txt puis `python -I tools/grid.py render NOM.txt out/` depuis le skill.

export type Sprite = { largeur: number; hauteur: number; grille: readonly string[]; palette: Readonly<Record<string, number>> }

function lire(texte: string): Sprite {
  const [haut = '', bas = ''] = texte.split('\n---\n')
  const palette: Record<string, number> = {}
  for (const ligne of haut.split('\n')) {
    const m = /^(\S) = #([0-9a-f]{6})/i.exec(ligne)
    if (m) palette[m[1]!] = parseInt(m[2]!, 16)
  }
  const grille = bas.split('\n').filter(l => l.length > 0)

  return { largeur: grille[0]?.length ?? 0, hauteur: grille.length, grille, palette }
}

export const SAPIN = lire(`s = #f1f4ff  neige (ou feuilles, fleurs, pousses selon la saison)
S = #c5cff0  neige à l'ombre
l = #3d6b5a  aiguilles éclairées par la lune
n = #24473f  aiguilles
d = #1a3530  aiguilles à l'ombre
k = #10221f  dessous des étages
t = #6b4a33  tronc
T = #4a2c1a  tronc à l'ombre
---
.......s.......
......sss......
......sSs......
.....slndS.....
....sslnndS....
...sSlnnnddS...
.....sssss.....
....sslnndd....
...sslnnnndd...
..sslnnnnnddd..
.sslnnnnnnnddd.
.Ss.kdddddk.sS.
....sssssss....
...sslnnnndd...
..sslnnnnnddd..
.sslnnnnnnnddd.
sslnnnnnnnnnddd
Ss.kkdddddkk.sS
...sssssssss...
..sslnnnnnddd..
.sslnnnnnnnddd.
sslnnnnnnnnnddd
slnnnnnnnnnnddd
Ss.kkdddddkk.sS
......tTT......
......tTT......
......tTT......
......tTT......`)

export const CHALET = lire(`r = #f1f4ff  couverture du toit (neige, tuiles, mousse)
R = #c5cff0  couverture à l'ombre
e = #2a1a14  dessous de l'avant-toit
c = #8a4a3a  cheminée
C = #5e3328  cheminée à l'ombre
p = #4e2d1c  planches du pignon
w = #6e3b22  rondins
W = #5a2f1b  joints des rondins
b = #3f2113  poutres d'angle
y = #ffb347  fenêtre allumée
Y = #ffd27a  reflet de la fenêtre
f = #2a1a14  cadres
D = #9a6238  porte
d = #7a4a2a  porte à l'ombre
k = #e0b050  poignée
---
...rrr....................
...cCC....................
...cCC...........rr.......
...cCC..........rRRr......
...cCC.........rRppRr.....
...cCC........rRppppRr....
...cCC.......rRppyyppRr...
...cCCrrrrr.rRppppppppRr..
rrrrrrrrrrrrRppppppppppRr.
RRRRRRRRRRrRppppppppppppRr
eeeeeeeeeeeeeeeeeeeeeeeeee
bwwwwwwwwwbwwwwwwwwwwwwwwb
bWfffffffWbWWYYyyfYYyyWWWb
bwfDDDDdfwbwwYyyyfyyyywwwb
bWfDDDDdfWbWWfffffffffWWWb
bwfDDDkdfwbwwYyyyfyyyywwwb
bWfDDDDdfWbWWyyyyfyyyyWWWb
bwfDDDDdfwbwfffffffffffwwb
bffffWWWWWbWWWWWWWWWWWWWWb
bwwwwwwwwwbwwwwwwwwwwwwwwb`)

export const ROCHER = lire(`s = #f1f4ff  dessus (neige, feuilles, herbe)
S = #c5cff0  dessus à l'ombre
g = #5a6080  pierre
G = #3a4060  pierre à l'ombre
---
...sss...
.ssssSS..
sggggSSG.
gggggGGGG
.gGGGGGG.`)

export const PIN_PETIT = lire(`h = #3c4b80  cime éclairée
f = #202c55  sapin lointain
F = #1a2448  sapin lointain à l'ombre
---
..h..
.hfF.
.ffF.
hffFF
.hfF.
hfffF
..F..
..F..`)

export const PIN_MOYEN = lire(`h = #3c4b80  cime éclairée
f = #202c55  sapin lointain
F = #1a2448  sapin lointain à l'ombre
---
...h...
..hfF..
..ffF..
.hffFF.
..ffF..
.hfffF.
hffffFF
.hfffF.
hffffFF
hfffffF
...F...
...F...`)

export const PIN_GRAND = lire(`h = #3c4b80  cime éclairée
f = #202c55  sapin lointain
F = #1a2448  sapin lointain à l'ombre
---
....h....
...hf....
...hfF...
..hffF...
..hfffF..
...hffF..
..hffffF.
.hffffFF.
..hfffFF.
.hffffffF
hfffffffF
.hffffFF.
hffffffFF
hfffffffF
....F....
....F....`)

// Le bûcheron qui fend du bois devant le chalet pendant que Claude lance une commande : hache levée, hache baissée.
const HABITS = `r = #c0392b  tuque et chemise à carreaux
R = #8e2a20  carreaux
p = #f1c27d  visage
b = #2c3e66  pantalon
k = #2a1a14  bottes
h = #8b5a2b  manche de la hache
g = #b8c0d0  fer de la hache
l = #7a4a2a  bûche
L = #c8a070  bout de la bûche
---
`
export const BUCHERON = [
  lire(`${HABITS}.gg.....
.gh.....
..h.rr..
...hpp..
...rrrr.
....rRr.
LllLbbb.
LllLb.b.
....k.k.`),
  lire(`${HABITS}........
........
....rr..
....pp..
..hrrrr.
.ghhrRr.
LgLLbbb.
LllLb.b.
....k.k.`),
] as const

export const CITROUILLE = lire(`s = #4a7a2a  queue
o = #f08c00  citrouille
O = #c85a00  côtes
y = #ffe066  bougie à l'intérieur
---
..s..
.oOo.
oyOyo
oOyOo
.oOo.`)


// Le mini Claude (mascotte terracotta de Claude Code) : il attend près du chalet, y entre travailler quand on lui
// demande quelque chose et ressort quand il a fini. Debout, en marche, et le bras levé pour saluer.
const CORPS = `o = #d97757  corps (orange Claude, le même partout)
K = #1f1410  yeux
---
`
export const CLAUDE = {
  debout: lire(`${CORPS}.oooooo..
.oKoooKo.
ooooooooo
.oooooooo
.ooooooo.
.o.o.o.o.`),
  pas: lire(`${CORPS}.oooooo..
.oKoooKo.
ooooooooo
.oooooooo
.ooooooo.
..oo.oo..`),
  salut: lire(`${CORPS}ooooooo..
ooKoooKo.
.oooooooo
.oooooooo
.ooooooo.
.o.o.o.o.`),
} as const
