// Décor plein écran, même composition pour chaque saison : grand sapin à gauche, forêt au loin,
// montagne et chalet fumant à droite, flocons ou étoiles dans le ciel, zone de saisie dégagée en bas.
import type { Ambiance } from './ambiance'
import { CIEL, VIF, cellules, doux, encre, etoileFilante, hash, melange, pick, rafale, soleilEtLune, tombe, VIDE, type CleSaison, type Pinceau } from './scene'
import { BUCHERON, CHALET, CITROUILLE, CLAUDE, PIN_GRAND, PIN_MOYEN, PIN_PETIT, ROCHER, SAPIN, type Sprite } from './sprites'

type Palette = {
  sol: readonly number[] // neige, feuilles ou herbe
  fleurs: readonly number[] // points de couleur dans le sol et les arbres
  montagne: readonly [number, number, number] // face éclairée, face à l'ombre, arête
  astres: readonly [number, number] // grands flocons ou étoiles, petites étincelles
}

const PALETTES: Record<CleSaison, Palette> = {
  hiver: { sol: [0xeef2ff, 0xdde4fa, 0xc8d2f2, 0xb4c0ea], fleurs: [], montagne: [0x3d4a78, 0x2b3459, 0x5a6aa0], astres: [0xe9eeff, 0x8fa8ff] },
  automne: { sol: [0xc8551d, 0xe07a2a, 0xb0401a, 0xf0a03a, 0x8a3a18], fleurs: [], montagne: [0x4a3f66, 0x372f52, 0x6c5d8c], astres: [0xffe0a3, 0xf5b971] },
  printemps: { sol: [0x5fbf5f, 0x4caf50, 0x7bd17b, 0x3f9a48], fleurs: [0xf783ac, 0xfcc2d7, 0xffffff, 0xffe066], montagne: [0x4a5a8a, 0x384670, 0xe6ecff], astres: [0xfff3c4, 0xc9d6ff] },
  ete: { sol: [0x3e9e48, 0x4caf50, 0x2f8a3c, 0x5cb85c], fleurs: [0xffe066, 0xffffff], montagne: [0x3e5a86, 0x2f466c, 0x5f7fae], astres: [0xfff7d6, 0xffe58a] },
}

// Les lettres de chaque sprite que la saison recolore ; le reste garde les couleurs d'hiver des sprites.
type Recolor = Readonly<Record<string, number>>
const SPRITES_SAISON: Record<CleSaison, { sapin: Recolor; chalet: Recolor; rocher: Recolor; pin: Recolor }> = {
  hiver: { sapin: {}, chalet: {}, rocher: {}, pin: {} },
  automne: {
    sapin: { s: 0xf0a03a, S: 0xc8551d, l: 0x3d6b4a, n: 0x25482f, d: 0x1b3524, k: 0x112217 },
    chalet: { r: 0xc8551d, R: 0x8f3a22 },
    rocher: { s: 0xe07a2a, S: 0xb0401a },
    pin: { h: 0x8a3d1e, f: 0x2e2140, F: 0x261b33 },
  },
  printemps: {
    sapin: { s: 0xfcc2d7, S: 0xf783ac, l: 0x4f9a63, n: 0x2d7a4f, d: 0x1f5a3a, k: 0x143d28 },
    chalet: { r: 0x6f9a45, R: 0x4e7a32 },
    rocher: { s: 0x7bd17b, S: 0x4caf50 },
    pin: { h: 0x2f7a52, f: 0x183d31, F: 0x14352a },
  },
  ete: {
    sapin: { s: 0x6cc070, S: 0x3a8a4f, l: 0x4caf50, n: 0x2b8a3e, d: 0x1e5631, k: 0x13331c },
    chalet: { r: 0xa94a2a, R: 0x7a2e1a },
    rocher: { s: 0x5cb85c, S: 0x2f8a3c },
    pin: { h: 0x2f6b3e, f: 0x143823, F: 0x10301c },
  },
}

const FLOU = 0.03 // le « mini-flou » : chaque pixel prend 3 % de la moyenne de ses voisins
export const SOUS_LA_BARRE = 2 // rangées vides ajoutées sous la ligne d'aide : remontent la barre
export const BANDE = 15 // le paysage sous la barre de saisie, en plein écran : assez haut pour que rien ne soit coupé
const LECTURE_MIN = 100 // colonnes laissées aux réponses avant d'accorder une colonne à la fumée
const ZONE_SAISIE = 7 + SOUS_LA_BARRE // rangées du bas sans animation : barre, aide, ligne d'état
const FUMEE = [0xc3c8da, 0x8d93ad, 0x5d6487] as const // du bas vers le haut

// Positions relatives prises sur l'image de référence.
const GRANDS_ASTRES = [[0.015, 0.03], [0.83, 0.04], [0.975, 0.045], [0.975, 0.34]] as const
const PETITS_ASTRES = [[0.014, 0.16], [0.014, 0.54], [0.93, 0.43], [0.9, 0.06], [0.6, 0.12], [0.3, 0.08]] as const

const FENETRE_ETEINTE = 0x3a2a24
const LUMIERES = [0xff4d4d, 0xffd43b, 0x4dabf7, 0x69db7c, 0xf783ac] as const // guirlande de Noël
const FEUX = [0xff6b6b, 0xffd43b, 0x74c0fc, 0xb197fc, 0x8ce99a] as const // feux d'artifice du Nouvel An

type Fixe = {
  px: number[]
  cheminee: [number, number] | null
  zone: number
  fenetres: number[] // pixels des fenêtres du chalet : allumées la nuit, éteintes le jour
  guirlande: number[] // pixels du grand sapin où pendent les lumières de Noël
  bucheron: [number, number] | null // coin haut gauche du bûcheron, à gauche du chalet
  chalet: [number, number] | null // coin haut gauche du chalet
  porte: number[] // pixels de la porte du chalet : ouverte quand le mini Claude entre ou sort
  vitre: Set<number> // pixels de la grande fenêtre, où l'on voit le mini Claude travailler
}

const solY = (x: number, zone: number) => zone - 4 - Math.round(Math.sin(x * 0.05) * 1.5 + Math.sin(x * 0.15 + 1) * 1)
const chaletX = (L: number) => Math.min(Math.round(L * 0.84), L - CHALET.largeur - 1)
const chaletY = (L: number, zone: number) => solY(chaletX(L) + 13, zone) + 2 - CHALET.hauteur

// shortcut: la ligne d'aide, et la bande sous elle, commencent 2 colonnes après le bord de l'écran (mesuré sur une
// capture) ; à revoir si Claude Code change ce retrait.
export const RETRAIT = 2
// La cheminée, en colonnes de l'écran entier (`L`) : la bande, plus étroite du retrait, y place son chalet.
const chemineeX = (L: number) => RETRAIT + chaletX(L - RETRAIT) + 4

// Bord gauche de la colonne où la fumée monte jusqu'en haut de l'écran ; null si l'écran est trop étroit :
// les réponses gardent alors toute la largeur.
export function colonneFumee(L: number): number | null {
  const gauche = chemineeX(L) - 8 // les bouffées vont jusqu'à 7 colonnes à gauche de la cheminée, plus une case libre

  return L >= 70 && gauche >= LECTURE_MIN ? gauche : null
}

function paysage(cle: CleSaison, L: number, H: number, g: number, halloween: boolean, zone: number): Fixe {
  const p = PALETTES[cle]
  const px: number[] = new Array(L * H).fill(VIDE)
  const poser = (x: number, y: number, c: number) => {
    const xi = Math.round(x)
    const yi = Math.round(y)
    if (xi < 0 || xi >= L || yi < 0 || yi >= H) return -1
    px[yi * L + xi] = c

    return yi * L + xi
  }
  const sol = (x: number) => solY(x, zone)

  // Montagne derrière le chalet.
  const sx = Math.round(L * 0.8)
  const sy = zone - 5 - Math.max(18, Math.round(H * 0.22)) // plus haute que la forêt
  for (let x = Math.round(sx - (zone - sy) * 1.4); x <= sx + (zone - sy) * 1.3; x++) {
    const haut = Math.round(sy + Math.abs(x - sx) / (x < sx ? 1.4 : 1.3))
    for (let y = haut; y < zone; y++) {
      const arete = y - haut < (Math.abs(x - sx) < 5 ? 2 : 1)
      poser(x, y, arete ? p.montagne[2] : x < sx ? p.montagne[0] : p.montagne[1])
    }
  }

  const r = SPRITES_SAISON[cle]
  const tampon = (sp: Sprite, x0: number, y0: number, recolor: Recolor, noter?: (lettre: string, i: number) => void) =>
    sp.grille.forEach((ligne, y) => {
      for (let x = 0; x < ligne.length; x++) {
        if (ligne[x] === '.') continue
        const i = poser(x0 + x, y0 + y, recolor[ligne[x]!] ?? sp.palette[ligne[x]!]!)
        if (i >= 0) noter?.(ligne[x]!, i)
      }
    })
  // Chaque sprite est posé le pied enfoui d'une ou deux rangées : le sol, dessiné après, le recouvre.
  const planter = (sp: Sprite, cx: number, enfoui: number, recolor: Recolor, noter?: (lettre: string, i: number) => void) =>
    tampon(sp, cx - Math.floor(sp.largeur / 2), sol(cx) + enfoui - sp.hauteur, recolor, noter)

  // Forêt au loin : trois tailles de sapins, placés un peu autrement chaque jour, aucun coupé par le bord.
  for (let cx = Math.round(L * 0.06); cx < L - 3; cx += 3 + Math.floor(hash(cx + g) * 3)) {
    const tirage = hash(cx + 9 + g)
    planter(tirage < 0.3 ? PIN_GRAND : tirage < 0.7 ? PIN_MOYEN : PIN_PETIT, cx, 2, r.pin)
  }

  // Rocher, à gauche du chalet.
  planter(ROCHER, Math.round(L * 0.775), 2, r.rocher)

  // Chalet ; la fumée part du haut de sa cheminée (colonne 4 du sprite).
  let cheminee: [number, number] | null = null
  let bucheron: [number, number] | null = null
  let chalet: [number, number] | null = null
  const fenetres: number[] = []
  const porte: number[] = []
  const vitre = new Set<number>()
  if (L >= 70) {
    const x0 = chaletX(L)
    const y0 = chaletY(L, zone)
    chalet = [x0, y0]
    tampon(CHALET, x0, y0, r.chalet, (lettre, i) => {
      if (lettre === 'y' || lettre === 'Y') {
        fenetres.push(i)
        if (i % L >= x0 + 11) vitre.add(i)
      } else if ('Ddk'.includes(lettre)) porte.push(i)
    })
    cheminee = [x0 + 4, y0 - 1]
    const bx = Math.round(L * 0.775) - 14 // à gauche du rocher
    bucheron = [bx, sol(bx + 4) + 1 - BUCHERON[0].hauteur]
    if (halloween) for (const dx of [-3, 3]) planter(CITROUILLE, x0 + 13 + dx * 2, 2, {})
  }

  // Grand sapin à gauche, entier, le pied du tronc dans la neige.
  const guirlande: number[] = []
  planter(SAPIN, Math.floor(SAPIN.largeur / 2) + 1, 4, r.sapin, (lettre, i) => 'lnd'.includes(lettre) && hash(i) < 0.12 && guirlande.push(i))

  // Sol : congère qui s'arrête au-dessus de la zone de saisie ; tout ce qui est autour et sous la barre reste vide.
  for (let x = 0; x < L; x++) {
    for (let y = sol(x); y < zone; y++) {
      const fleur = p.fleurs.length > 0 && hash(x * 13 + y * 7) < 0.08
      poser(x, y, y === sol(x) ? p.sol[0]! : fleur ? pick(p.fleurs, x + y) : pick(p.sol, x * 13 + y * 7))
    }
  }

  return { px: flou(px, L, H), cheminee, zone, fenetres, guirlande, bucheron, chalet, porte, vitre }
}

function flou(px: readonly number[], L: number, H: number): number[] {
  const voisin = (x: number, y: number) => {
    const c = x >= 0 && x < L && y >= 0 && y < H ? px[y * L + x]! : VIDE

    return c === VIDE ? CIEL : c
  }

  return px.map((c, i) => {
    if (c === VIDE) return c
    const x = i % L
    const y = Math.floor(i / L)
    const moyenne = melange(melange(voisin(x - 1, y), voisin(x + 1, y), 0.5), melange(voisin(x, y - 1), voisin(x, y + 1), 0.5), 0.5)

    return melange(c, moyenne, FLOU)
  })
}

let cache: (Fixe & { id: string }) | undefined

// `bande` : le paysage complet, dans sa bande sous la barre de saisie (aucun texte ne passe dessus).
// `ciel` : derrière le texte, seulement de petites étoiles fixes, rien qui bouge : le terminal les cache sous les
// lettres et autour d'elles, jamais de case noire derrière une lettre.
// `fenetre` : la hauteur de l'écran en pixels, pour que la fumée de la bande rejoigne celle du ciel.
export function decor(a: Ambiance, L: number, H: number, t: number, mode: 'bande' | 'ciel' = 'bande', fenetre: number | null = null): number[] {
  const cle = a.cle
  const halloween = a.evenement === 'halloween'
  const bande = mode === 'bande'
  const id = `${cle}:${L}:${H}:${a.graine}:${halloween}:${CIEL}`
  if (bande && cache?.id !== id) cache = { id, ...paysage(cle, L, H, a.graine, halloween, H) }
  const fixeDuPaysage = bande ? cache! : { px: new Array<number>(L * H).fill(VIDE), cheminee: null, zone: H - ZONE_SAISIE * 2, fenetres: [], guirlande: [], bucheron: null, chalet: null, porte: [], vitre: new Set<number>() }
  const { zone, cheminee } = fixeDuPaysage
  const p = PALETTES[cle]
  const g = a.graine
  const px = fixeDuPaysage.px.slice()

  // Le ciel de la bande prend la couleur de l'heure : bleu le jour, orangé près de l'horizon à l'aube et au
  // crépuscule, transparent la nuit. Il se fond dans le fond du terminal vers le haut : pas d'arête nette.
  // Peint en premier : soleil, nuages, fumée et particules se posent dessus et se fondent dans sa couleur.
  const masque = new Uint8Array(L * H)
  if (bande && a.jour > 0.05) {
    const [hautDuCiel, horizon] = a.jour < 0.9 ? [0x5a6aa8, 0xf0a070] : [0x4f86c6, 0xa9cdeb]
    for (let y = 0; y < zone; y++) {
      const voile = melange(CIEL, melange(hautDuCiel, horizon, y / zone), a.jour * Math.min(1, y / (zone * 0.4)))
      for (let x = 0; x < L; x++) {
        if (px[y * L + x] !== VIDE) continue
        px[y * L + x] = voile
        masque[y * L + x] = 1
      }
    }
  }
  const ciel: Pinceau = (x, y, c) => doux(px, L, H, x, y, encre(a, c), masque)
  const fixe: Pinceau = (x, y, c) => {
    const xi = Math.round(x)
    const yi = Math.round(y)
    const i = yi * L + xi
    if (xi >= 0 && xi < L && yi >= 0 && yi < zone && (px[i] === VIDE || masque[i])) {
      px[i] = encre(a, c)
      masque[i] = 0
    }
  }
  const nuit = 1 - a.jour

  // Petites étoiles qui scintillent, de moins en moins nombreuses vers le jour.
  for (let k = 0; k < ((L * H) / 650) * Math.max(0, nuit * 2 - 1); k++) {
    const brille = Math.sin(t * 0.08 + hash(k + 700) * 6.28) > 0.2
    fixe(Math.floor(hash(k + 800 + g) * L), Math.floor(hash(k + 900 + g) * zone * 0.8), brille ? p.astres[0] : p.astres[1])
  }
  // Grands flocons (ou étoiles) en étoile à 8 branches, qui pulsent doucement : la nuit seulement.
  if (a.jour < 0.3) {
    if (bande) GRANDS_ASTRES.forEach(([fx, fy], i) => {
      const x = Math.min(L - 3, Math.max(2, Math.round(fx * L)))
      const y = Math.max(2, Math.round(fy * H))
      // Seulement là où il a toute sa place : jamais à moitié caché par le sapin ou la cheminée.
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if ((px[(y + dy) * L + x + dx] !== VIDE && !masque[(y + dy) * L + x + dx]) || y + dy >= zone) return
      const grand = Math.sin(t * 0.1 + i * 1.7) > -0.4
      for (let d = -2; d <= 2; d++) {
        fixe(x + d, y, p.astres[0])
        fixe(x, y + d, p.astres[0])
        if (grand && d !== 0) {
          fixe(x + d, y + d, p.astres[Math.abs(d) === 2 ? 1 : 0])
          fixe(x + d, y - d, p.astres[Math.abs(d) === 2 ? 1 : 0])
        }
      }
    })
    PETITS_ASTRES.forEach(([fx, fy], i) => {
      const x = Math.min(L - 2, Math.max(1, Math.round(fx * L)))
      const y = Math.max(1, Math.round(fy * H))
      const c = Math.sin(t * 0.13 + i * 2.3) > 0 ? p.astres[1] : p.astres[0]
      for (let d = -1; d <= 1; d++) {
        fixe(x + d, y, c)
        fixe(x, y + d, c)
      }
    })
  }

  if (bande) {
    soleilEtLune(a, L, 3, Math.round(zone * 0.6), fixe)
    nuages(a, L, zone, t, fixe)
  }

  // Fenêtres : allumées la nuit ; elles vacillent pendant que Claude réfléchit.
  const pense = a.activite === 'reflexion' || a.activite === 'outil'
  for (const i of fixeDuPaysage.fenetres) {
    if (pense) px[i] = Math.sin(t * 0.9) > 0 ? melange(px[i]!, 0xfff1c0, 0.5) : px[i]!
    else if (a.jour > 0.6) px[i] = FENETRE_ETEINTE
  }

  // Guirlande de Noël qui clignote sur le grand sapin.
  if (a.evenement === 'noel') fixeDuPaysage.guirlande.forEach((i, k) => (px[i] = pick(LUMIERES, k + Math.floor(t * 0.15))))

  // Le bûcheron fend du bois tant qu'une commande tourne.
  if (fixeDuPaysage.bucheron && a.activite === 'outil') {
    const sp = BUCHERON[Math.floor(t * 0.4) % 2]!
    const [x0, y0] = fixeDuPaysage.bucheron
    sp.grille.forEach((ligne, y) => {
      for (let x = 0; x < ligne.length; x++) {
        const i = (y0 + y) * L + x0 + x
        if (ligne[x] !== '.' && x0 + x >= 0 && y0 + y >= 0 && y0 + y < zone) px[i] = sp.palette[ligne[x]!]!
      }
    })
  }

  miniClaude(a, fixeDuPaysage, L, zone, t, px)

  // Fumée du chalet. Sur un écran assez large elle monte jusqu'en haut, dans sa colonne à droite des réponses,
  // sans interruption : la bande dessine le bas, le ciel derrière le texte la suite, au même instant et au même
  // endroit, et le texte de la barre de saisie passe devant elle. Sinon elle s'efface dans la bande.
  // En mode bande, `L` est la largeur de la bande : l'écran a le retrait en plus.
  const monte = colonneFumee(bande ? L + RETRAIT : L) !== null
  if (cheminee) {
    const [cx, cy] = cheminee
    const haut = monte && fenetre !== null ? fenetre - H + cy : Math.min(Math.round(H * 0.3), cy)
    fumee(a, cx, cy, haut, t, ciel)
  } else if (!bande && monte) {
    const base = H - BANDE * 2 + chaletY(L - RETRAIT, BANDE * 2) - 1
    // S'arrête au bord haut de la bande, qui dessine la sienne ; le pinceau déborde d'une rangée vers le bas.
    const bord = H - BANDE * 2
    fumee(a, chemineeX(L), base, base, t, (x, y, c) => y + 1 < bord && ciel(x, y, c))
  }

  // Derrière le texte (mode ciel), rien d'autre ne bouge : seulement les petites étoiles fixes.
  if (!bande) return px
  if (a.evenement === 'nouvel-an') feuxDArtifice(L, zone, t, ciel)
  if (a.temps === 'orage') eclair(L, zone, t, fixe)

  // Ce qui tombe (ou flotte) : seulement dans le ciel, jamais sur le sol ni autour de la zone de saisie.
  tombe(a, L, zone, t, (L * H) / 600, ciel, [zone * 0.35, zone * 0.55])
  etoileFilante(a, L, zone, ciel)

  return px
}

const VITESSE = 8 // pixels par seconde quand le mini Claude marche
const PORTE_S = 0.3 // secondes : la porte s'ouvre avec Claude devant, puis reste ouverte sans lui
const SALUT_S = 1.5 // il salue de la main en arrivant à sa place
const PORTE_OUVERTE = 0x3a2418

// Le mini Claude attend à gauche du chalet. Quand on lui envoie un message, il marche jusqu'à la porte, entre, et
// on le voit travailler derrière la grande fenêtre ; quand il a fini, il ressort, retourne à sa place et salue.
// Un tour très court qui finit avant qu'il soit entré le fait ressortir de la porte : c'est voulu, ça reste lisible.
function miniClaude(a: Ambiance, f: Fixe, L: number, zone: number, t: number, px: number[]) {
  if (!f.chalet) return
  const [x0, y0] = f.chalet
  const place = x0 - 11 // bord gauche du sprite à sa place
  const devant = x0 + 1 // bord gauche du sprite devant la porte (centrée en x0 + 5)
  const trajet = (devant - place) / VITESSE
  const { dedans, depuis: s } = a.claude
  const marche = Math.floor(s * 6) % 2 ? CLAUDE.pas : CLAUDE.debout
  let x: number | null = null
  let sp: Sprite = CLAUDE.debout
  let ouverte = false
  if (dedans) {
    if (s < trajet) [x, sp] = [place + (devant - place) * (s / trajet), marche]
    else if (s < trajet + PORTE_S) [x, ouverte] = [devant, true]
    else ouverte = s < trajet + 2 * PORTE_S
  } else {
    const arrive = 2 * PORTE_S + trajet
    if (s < PORTE_S) ouverte = true
    else if (s < 2 * PORTE_S) [x, ouverte] = [devant, true]
    else if (s < arrive) [x, sp] = [devant + (place - devant) * ((s - 2 * PORTE_S) / trajet), marche]
    else [x, sp] = [place, s < arrive + SALUT_S && Math.floor(s * 4) % 2 ? CLAUDE.salut : CLAUDE.debout]
  }
  if (ouverte) for (const i of f.porte) px[i] = PORTE_OUVERTE
  const cligne = s % 4 < 0.15
  const poser = (sp: Sprite, gx: number, gy: number, ici: (i: number) => boolean, teinte: (c: number) => number) =>
    sp.grille.forEach((ligne, y) => {
      for (let xx = 0; xx < ligne.length; xx++) {
        const lettre = ligne[xx]!
        const [px0, py] = [gx + xx, gy + y]
        if (lettre === '.' || px0 < 0 || px0 >= L || py < 0 || py >= zone || !ici(py * L + px0)) continue
        px[py * L + px0] = teinte(sp.palette[cligne && lettre === 'K' ? 'o' : lettre]!)
      }
    })
  if (x !== null) {
    const gx = Math.round(x)
    poser(sp, gx, solY(gx + 4, zone) + 1 - sp.hauteur, () => true, c => c | VIF)
  } else if (dedans && !ouverte) {
    // Derrière la vitre : il hoche la tête en tapant, du même orange que dehors.
    poser(CLAUDE.debout, x0 + 13, y0 + 12 + (Math.floor(t / 2) % 2), i => f.vitre.has(i), c => c | VIF)
  }
}

// Des bouffées rondes qui montent sans à-coups (position au pixel près, recalculée à chaque image), se balancent,
// grossissent et pâlissent en montant. La cheminée ne fume que pendant que Claude réfléchit : quand il s'arrête,
// plus aucune bouffée ne sort et les dernières finissent de monter. Couchées par la rafale quand une commande
// échoue ; balancement et dérive bornés pour rester dans la colonne de `colonneFumee`.
// `cx`, `cy` : le haut de la cheminée ; `haut` : la hauteur où elles s'effacent.
function fumee(a: Ambiance, cx: number, cy: number, haut: number, t: number, poser: Pinceau) {
  const ECART = 2.5 // pixels entre deux bouffées
  const avance = t * 2 // pixels montés depuis le début (t compte des cinquièmes de seconde)
  // Seules sortent les bouffées nées pendant que la cheminée fumait (`a.fumee`, en secondes, soit 10 pixels).
  const [debut, fin] = [avance - a.fumee[0] * 10, avance - a.fumee[1] * 10]
  const couche = rafale(a) * 0.6 + a.vent * 0.004
  const derniere = Math.floor(avance / ECART)
  for (let j = derniere; j > derniere - haut / ECART - 1; j--) {
    const k = avance - j * ECART // hauteur de la bouffée j au-dessus de la cheminée
    if (k < 0 || k >= haut || j * ECART <= debut || j * ECART > fin) continue
    const r = k / haut
    const x = cx + Math.sin(k * 0.06 + hash(j) * 6.28) * Math.min(k * 0.06, 2.5) + Math.min(k * (0.04 + couche), 4)
    const rayon = (0.9 + Math.min(k, 50) * 0.03) * 1.3 * (r > 0.85 ? 1 - (r - 0.85) * 3 : 1)
    const c = r < 0.4 ? FUMEE[0] : r < 0.75 ? FUMEE[1] : melange(FUMEE[2], CIEL, (r - 0.75) * 2)
    const n = Math.ceil(rayon)
    for (let dy = -n; dy <= n; dy++) for (let dx = -n; dx <= n; dx++) if (dx * dx + dy * dy <= rayon * rayon) poser(x + dx, cy - k + dy, c)
  }
}

// Nuages qui dérivent : deux le jour par beau temps, plus nombreux et plus gris s'il pleut.
function nuages(a: Ambiance, L: number, zone: number, t: number, poser: Pinceau) {
  const gris = a.temps === 'pluie' || a.temps === 'orage'
  const n = a.temps === 'nuages' ? 5 : gris || a.temps === 'neige' ? 6 : a.jour > 0.5 ? 2 : 0
  const nuit = 1 - a.jour
  const [clair, ombre] = (gris ? [0x9aa3bd, 0x737b96] : [0xf4f6ff, 0xc9d1ea]).map(c => melange(c, 0x2b3459, nuit * 0.6))
  for (let i = 0; i < n; i++) {
    const w = 12 + Math.round(hash(i + a.graine) * 14)
    const cx = ((hash(i + 31) * L + t * (0.04 + hash(i + 7) * 0.04)) % (L + w)) - w / 2
    const cy = Math.round(zone * (0.08 + hash(i + 57 + a.graine) * 0.3))
    for (let x = -w / 2; x <= w / 2; x++) {
      const k = 2 * x / w
      const h = Math.round(4.5 * Math.sqrt(1 - k * k) + Math.sin(x * 0.7 + i) * 1.2)
      for (let y = 0; y <= h; y++) poser(cx + x, cy - y, y === 0 ? ombre! : clair!)
    }
  }
}

// Trois bouquets qui éclatent à tour de rôle, chacun à un endroit nouveau.
function feuxDArtifice(L: number, zone: number, t: number, poser: Pinceau) {
  for (let f = 0; f < 3; f++) {
    const n = Math.floor((t + f * 15) / 45)
    const phase = ((t + f * 15) % 45) / 27 // 0 → 1 pendant l'éclat, puis rien
    if (phase > 1) continue
    const cx = L * (0.15 + hash(n * 7 + f) * 0.7)
    const cy = zone * (0.12 + hash(n * 11 + f) * 0.3)
    const r = phase * (6 + hash(n + f) * 5)
    const c = melange(pick(FEUX, n * 3 + f), CIEL, phase * 0.7)
    for (let k = 0; k < 14; k++) poser(cx + Math.cos((k / 14) * 6.28) * r, cy + Math.sin((k / 14) * 6.28) * r, c)
  }
}

// Un éclair en zigzag, de temps en temps, pendant l'orage.
function eclair(L: number, zone: number, t: number, poser: Pinceau) {
  const n = Math.floor(t / 25)
  if (hash(n * 13) > 0.35 || t / 25 - n > 0.06) return
  let x = L * (0.2 + hash(n) * 0.6)
  for (let y = 0; y < zone * 0.6; y++) {
    x += (hash(n * 31 + y) - 0.5) * 2.4
    poser(x, y, 0xfff8d0)
  }
}

export const fond = (a: Ambiance, colonnes: number, rangees: number, t: number, mode: 'bande' | 'ciel' = 'bande', ecran: number | null = null) =>
  cellules(decor(a, colonnes, rangees * 2, t, mode, ecran === null ? null : ecran * 2), colonnes, rangees)
