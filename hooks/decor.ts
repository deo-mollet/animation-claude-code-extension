// Décor plein écran, même composition pour chaque saison : grand sapin à gauche, forêt au loin,
// montagne et chalet fumant à droite, flocons ou étoiles dans le ciel, zone de saisie dégagée en bas.
import { CIEL, cellules, doux, hash, melange, pick, STYLES, VIDE, type CleSaison } from './scene'

type Palette = {
  sol: readonly number[] // neige, feuilles ou herbe
  fleurs: readonly number[] // points de couleur dans le sol et les arbres
  foret: readonly number[]
  cime: number
  sapin: readonly number[]
  givre: readonly number[] // ce qui se pose sur les branches : neige, feuilles, fleurs, reflets
  montagne: readonly [number, number, number] // face éclairée, face à l'ombre, arête
  toit: readonly number[]
  astres: readonly [number, number] // grands flocons ou étoiles, petites étincelles
}

const PALETTES: Record<CleSaison, Palette> = {
  hiver: { sol: [0xeef2ff, 0xdde4fa, 0xc8d2f2, 0xb4c0ea], fleurs: [], foret: [0x1a2448, 0x202c55, 0x253260], cime: 0x3c4b80, sapin: [0x1d3b35, 0x24473f, 0x2c5548], givre: [0xf1f4ff, 0xdbe2fa, 0xc5cff0], montagne: [0x3d4a78, 0x2b3459, 0x5a6aa0], toit: [0xf1f4ff, 0xd9e0f7, 0xb9c4ea], astres: [0xe9eeff, 0x8fa8ff] },
  automne: { sol: [0xc8551d, 0xe07a2a, 0xb0401a, 0xf0a03a, 0x8a3a18], fleurs: [], foret: [0x261b33, 0x2e2140, 0x35263f], cime: 0x8a3d1e, sapin: [0x1e3d2b, 0x25482f, 0x2f5a3a], givre: [0xe07a2a, 0xc8551d, 0xf0a03a], montagne: [0x4a3f66, 0x372f52, 0x6c5d8c], toit: [0x8f3a22, 0x7a2e1a, 0xe07a2a], astres: [0xffe0a3, 0xf5b971] },
  printemps: { sol: [0x5fbf5f, 0x4caf50, 0x7bd17b, 0x3f9a48], fleurs: [0xf783ac, 0xfcc2d7, 0xffffff, 0xffe066], foret: [0x14352a, 0x183d31, 0x1d4638], cime: 0x2f7a52, sapin: [0x1f5a3a, 0x266b45, 0x2d7a4f], givre: [0xf783ac, 0xfcc2d7, 0xffdeeb], montagne: [0x4a5a8a, 0x384670, 0xe6ecff], toit: [0x7a3a2a, 0x8f4a32, 0x5f8f4a], astres: [0xfff3c4, 0xc9d6ff] },
  ete: { sol: [0x3e9e48, 0x4caf50, 0x2f8a3c, 0x5cb85c], fleurs: [0xffe066, 0xffffff], foret: [0x10301c, 0x143823, 0x18402a], cime: 0x2f6b3e, sapin: [0x1a4d2e, 0x205a36, 0x276b40], givre: [0x3a8a4f, 0x4caf50], montagne: [0x3e5a86, 0x2f466c, 0x5f7fae], toit: [0x8f3a22, 0x7a2e1a, 0xa94a2a], astres: [0xfff7d6, 0xffe58a] },
}

const FLOU = 0.03 // le « mini-flou » : chaque pixel prend 3 % de la moyenne de ses voisins
export const SOUS_LA_BARRE = 2 // rangées vides ajoutées sous la ligne d'aide : remontent la barre
export const MARGE_DROITE = 6 // colonnes prises à droite de la barre : la raccourcissent
const BARRE = 4 // trait du haut, saisie, trait du bas, ligne d'aide
const ZONE_SAISIE = 7 + SOUS_LA_BARRE // rangées du bas sans animation : barre, aide, ligne d'état
const BOIS = [0x6e3b22, 0x5a2f1b] as const
const POUTRE = 0x3f2113
const FENETRE = [0xffb347, 0xffd27a] as const
const FUMEE = [0xc3c8da, 0x8d93ad, 0x5d6487] as const // du bas vers le haut

// Positions relatives prises sur l'image de référence.
const GRANDS_ASTRES = [[0.015, 0.03], [0.83, 0.04], [0.975, 0.045], [0.975, 0.34]] as const
const PETITS_ASTRES = [[0.014, 0.16], [0.014, 0.54], [0.93, 0.43], [0.9, 0.06], [0.6, 0.12], [0.3, 0.08]] as const

type Fixe = { px: number[]; cheminee: [number, number] | null; zone: number }

function paysage(cle: CleSaison, L: number, H: number): Fixe {
  const p = PALETTES[cle]
  const px: number[] = new Array(L * H).fill(VIDE)
  const poser = (x: number, y: number, c: number) => {
    const xi = Math.round(x)
    const yi = Math.round(y)

    if (xi >= 0 && xi < L && yi >= 0 && yi < H) px[yi * L + xi] = c
  }
  const zone = H - ZONE_SAISIE * 2
  const solY = (x: number) => zone - 5 - Math.round(Math.sin(x * 0.05) * 1.5 + Math.sin(x * 0.15 + 1) * 1) - (x < L * 0.09 ? 3 : 0)

  // Montagne derrière le chalet.
  const sx = Math.round(L * 0.8)
  const sy = zone - 5 - Math.max(12, Math.round(H * 0.22))
  for (let x = Math.round(sx - (zone - sy) * 1.4); x <= sx + (zone - sy) * 1.3; x++) {
    const haut = Math.round(sy + Math.abs(x - sx) / (x < sx ? 1.4 : 1.3))
    for (let y = haut; y < zone; y++) {
      const arete = y - haut < (Math.abs(x - sx) < 5 ? 2 : 1)
      poser(x, y, arete ? p.montagne[2] : x < sx ? p.montagne[0] : p.montagne[1])
    }
  }

  // Forêt de silhouettes au loin.
  for (let cx = Math.round(L * 0.06); cx < L + 2; cx += 2 + Math.floor(hash(cx) * 3)) {
    const h = Math.round(H * 0.05 + hash(cx + 9) * H * 0.09)
    const base = solY(cx) + 1
    for (let dy = 0; dy < h; dy++) {
      const demi = Math.floor(dy * 0.5)
      for (let x = -demi; x <= demi; x++) poser(cx + x, base - h + dy, dy === 0 ? p.cime : pick(p.foret, cx * 3 + dy * 17 + x * 29))
    }
  }

  // Rocher couvert, à gauche du chalet.
  const rx = Math.round(L * 0.775)
  for (let x = -4; x <= 4; x++) {
    const haut = Math.round(Math.sqrt(16 - x * x) * 0.8)
    for (let y = 0; y <= haut; y++) poser(rx + x, solY(rx) - y + 1, y >= haut - 1 ? pick(p.sol, x + y) : 0x4a5070)
  }

  // Chalet : partie gauche avec la cheminée, pignon à droite.
  let cheminee: [number, number] | null = null
  if (L >= 70) {
    const w = Math.max(20, Math.round(L * 0.13))
    const x0 = Math.min(Math.round(L * 0.84), L - w - 2)
    const g = Math.round(w * 0.42) // largeur de la partie gauche
    const yb = solY(x0 + w / 2) + 1
    const hm = Math.max(8, Math.round(H * 0.09))
    for (let y = 0; y < hm; y++) for (let x = 0; x < w; x++) poser(x0 + x, yb - hm + y, x === 0 || x === g || x === w - 1 ? POUTRE : BOIS[y % 2]!)
    const vitre = (x1: number, y1: number, lw: number, lh: number, croix: boolean) => {
      for (let y = 0; y < lh; y++) for (let x = 0; x < lw; x++) {
        const cadre = croix && (x === Math.floor(lw / 2) || y === Math.floor(lh / 2))
        poser(x1 + x, y1 + y, cadre ? POUTRE : FENETRE[(x + y) % 2]!)
      }
    }
    const fh = hm - 4
    vitre(x0 + 2, yb - fh - 2, 2, fh, false)
    vitre(x0 + g - 4, yb - fh - 1, 3, fh - 1, false)
    vitre(x0 + g + 2, yb - fh - 2, w - g - 4, fh, true)
    // Toit en pente de la partie gauche.
    for (let y = 0; y < 3; y++) for (let x = -1; x <= g + 1; x++) poser(x0 + x, yb - hm - 1 - y + Math.floor((g - x) / 6), y === 2 ? p.toit[0]! : pick(p.toit, x + y))
    // Pignon : triangle de bois bordé d'un toit épais.
    const ax = x0 + g + (w - g) / 2
    const gh = Math.round((w - g) / 2) + 1
    for (let r = 0; r <= gh; r++) {
      const demi = r + 1
      for (let x = Math.floor(ax - demi - 1); x <= Math.ceil(ax + demi + 1); x++) {
        const bord = demi + 1 - Math.abs(x - ax)
        if (bord < 0) continue
        poser(x, yb - hm - gh + r, bord <= 1.6 ? pick(p.toit, x + r) : BOIS[r % 2]!)
      }
    }
    // Cheminée sur la partie gauche.
    for (let y = 0; y < 6; y++) for (let x = 0; x < 2; x++) poser(x0 + 3 + x, yb - hm - 4 - y, y === 5 ? p.toit[0]! : 0x5c3a2a)
    cheminee = [x0 + 3.5, yb - hm - 10]
  }

  // Grand sapin à gauche, en partie coupé par le bord.
  const cx = Math.round(L * 0.025) + 1
  const base = solY(cx) + 1
  const ht = Math.round(H * 0.32)
  const largeur = Math.round(L * 0.05) + 3
  for (let y = base - ht; y < base - 1; y++) {
    const rel = (y - (base - ht)) / ht
    const etage = (rel * 5) % 1
    const demi = Math.round((0.5 + rel * largeur) * (0.55 + 0.45 * etage))
    for (let x = -demi; x <= demi; x++) {
      const pose = etage < 0.3 && hash(x * 7 + y) < 0.75 && p.givre.length > 0
      poser(cx + x, y, pose ? pick(p.givre, x + y) : pick(p.sapin, x * 3 + y * 5))
    }
  }
  for (let y = base - 2; y <= base; y++) poser(cx, y, 0x4a2c1a)

  // Sol : congère jusqu'au-dessus de la zone de saisie, puis sol fixe sous la barre et dans sa marge de droite.
  // Les lignes d'état, la barre et l'aide restent sur fond vide.
  for (let x = 0; x < L; x++) {
    for (let y = solY(x); y < zone; y++) {
      const fleur = p.fleurs.length > 0 && hash(x * 13 + y * 7) < 0.08
      poser(x, y, y === solY(x) ? p.sol[0]! : fleur ? pick(p.fleurs, x + y) : pick(p.sol, x * 13 + y * 7))
    }
    for (let y = H - (SOUS_LA_BARRE + BARRE) * 2; y < H; y++) {
      const dessous = y >= H - SOUS_LA_BARRE * 2
      if (dessous || x >= L - MARGE_DROITE) poser(x, y, y === H - SOUS_LA_BARRE * 2 || (!dessous && x === L - MARGE_DROITE) ? p.sol[0]! : pick(p.sol, x * 13 + y * 7))
    }
  }

  return { px: flou(px, L, H), cheminee, zone }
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

export function decor(cle: CleSaison, L: number, H: number, t: number): number[] {
  const id = `${cle}:${L}:${H}`
  if (cache?.id !== id) cache = { id, ...paysage(cle, L, H) }
  const { zone, cheminee } = cache
  const p = PALETTES[cle]
  const s = STYLES[cle]
  const px = cache.px.slice()
  const ciel = (x: number, y: number, c: number) => doux(px, L, H, x, y, c, true)
  const fixe = (x: number, y: number, c: number) => {
    const i = y * L + x
    if (x >= 0 && x < L && y >= 0 && y < zone && px[i] === VIDE) px[i] = c
  }

  // Petites étoiles qui scintillent.
  for (let k = 0; k < (L * H) / 650; k++) {
    const brille = Math.sin(t * 0.08 + hash(k + 700) * 6.28) > 0.2
    fixe(Math.floor(hash(k + 800) * L), Math.floor(hash(k + 900) * zone * 0.8), brille ? p.astres[0] : p.astres[1])
  }
  // Grands flocons (ou étoiles) en étoile à 8 branches, qui pulsent doucement.
  GRANDS_ASTRES.forEach(([fx, fy], i) => {
    const x = Math.min(L - 3, Math.max(2, Math.round(fx * L)))
    const y = Math.max(2, Math.round(fy * H))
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

  // Colonne de fumée qui ondule, en forme de S, et s'efface en montant.
  if (cheminee) {
    const [cx, cy] = cheminee
    const haut = Math.round(H * 0.22)
    for (let a = 0; a < haut; a += 0.5) {
      const r = a / haut
      const x = cx + Math.sin(a * 0.28 - t * 0.5) * (1.2 + a * 0.12) + a * 0.1
      const c = r < 0.4 ? FUMEE[0] : r < 0.75 ? FUMEE[1] : melange(FUMEE[2], CIEL, (r - 0.75) * 2)
      const epaisseur = r < 0.5 ? 3 : r < 0.85 ? 2 : 1
      for (let e = 0; e < epaisseur; e++) ciel(x + e - 1, cy - a, c)
    }
  }

  // Ce qui tombe (ou flotte) : seulement dans le ciel, jamais sur le sol ni autour de la zone de saisie.
  for (let k = 0; k < (L * H) / 600; k++) {
    const x0 = hash(k + 100) * L
    const phase = hash(k + 200) * 6.28
    const couleur = pick(s.particules, k + 300)
    if (s.lucioles) {
      if (Math.sin(t * 0.15 + phase) < 0.4) continue
      ciel(x0 + Math.sin(t * 0.05 + phase) * 3, zone * 0.35 + hash(k + 400) * zone * 0.55, couleur)
      continue
    }
    const course = zone + 4
    const y = ((t * s.chute * (0.7 + hash(k + 500) * 0.6) + hash(k + 600) * course) % course) - 2
    if (y < zone - 1) ciel((((x0 + t * s.derive + Math.sin(t * 0.12 + phase) * 1.5) % L) + L) % L, y, couleur)
  }

  return px
}

export const fond = (cle: CleSaison, colonnes: number, rangees: number, t: number) =>
  cellules(decor(cle, colonnes, rangees * 2, t), colonnes, rangees)
