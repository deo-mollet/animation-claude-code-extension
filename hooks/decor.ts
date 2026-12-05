// Décor plein écran (le fond derrière l'interface) : paysage en bas, ciel transparent, particules partout.
import { CIEL, cellules, doux, hash, melange, pick, STYLES, VIDE, type CleSaison } from './scene'

type Palette = {
  sol: readonly number[]
  profond: readonly number[] // le fond du tas, sombre, où se trouve la zone de saisie
  sapin: readonly number[]
  neige: boolean // neige sur les sapins et le toit
  montagne: number
  ombre: number
  sommet: number | null
  fumee: boolean
  etoiles: boolean
}

const PALETTES: Record<CleSaison, Palette> = {
  hiver: { sol: [0xf1f3f5, 0xe7f5ff, 0xffffff, 0xdbe4ff], profond: [0x2a3352, 0x313b5e, 0x252d48], sapin: [0x1b3a2b, 0x24503a, 0x1f4433], neige: true, montagne: 0x364163, ombre: 0x2a3352, sommet: 0xe7f5ff, fumee: true, etoiles: true },
  automne: { sol: [0xe8590c, 0xf08c00, 0xd9480f, 0xfab005, 0xc92a2a], profond: [0x3b2414, 0x4a2c17, 0x33200f], sapin: [0x1e4d2b, 0x2b5d3a, 0x245232], neige: false, montagne: 0x4a3f5c, ombre: 0x3a314a, sommet: 0xdee2e6, fumee: true, etoiles: true },
  printemps: { sol: [0x69db7c, 0x51cf66, 0x8ce99a, 0xf783ac], profond: [0x1b3d24, 0x21492b, 0x17341f], sapin: [0x2b8a3e, 0x2f9e44, 0x237032], neige: false, montagne: 0x5c6b8a, ombre: 0x4a5670, sommet: 0xf1f3f5, fumee: false, etoiles: false },
  ete: { sol: [0x40c057, 0x37b24d, 0x51cf66, 0x2f9e44], profond: [0x173d22, 0x1c4a29, 0x13331c], sapin: [0x1e5631, 0x2b8a3e, 0x237032], neige: false, montagne: 0x4c6a8a, ombre: 0x3d5670, sommet: null, fumee: false, etoiles: true },
}

const FLOU = 0.03 // le « mini-flou » : chaque pixel prend 3 % de la moyenne de ses voisins
const ZONE_SAISIE = 7 // rangées du bas : zone de saisie, barre d'état et aide, posées dans le tas

const BOIS = [0x7a4a2a, 0x5e3920] as const
const FENETRE = [0xffb347, 0xffd8a8] as const

function paysage(cle: CleSaison, L: number, H: number): { px: number[]; cheminee: [number, number] | null } {
  const p = PALETTES[cle]
  const px: number[] = new Array(L * H).fill(VIDE)
  const poser = (x: number, y: number, c: number) => {
    const xi = Math.round(x)
    const yi = Math.round(y)

    if (xi >= 0 && xi < L && yi >= 0 && yi < H) px[yi * L + xi] = c
  }
  // Le sol monte jusqu'à couvrir la zone de saisie, avec des tas plus hauts sur les côtés qui l'encadrent.
  const bord = (x: number) => Math.max(0, 8 - Math.min(x, L - 1 - x) * 0.6)
  const solY = (x: number) => H - ZONE_SAISIE * 2 - 2 - Math.round(1.5 * Math.sin(x * 0.07) + Math.sin(x * 0.19 + 1) + bord(x))
  const sapin = (cx: number, base: number, haut: number, graine: number) => {
    for (let dy = 0; dy < haut; dy++) {
      const demi = Math.floor((dy % Math.max(3, Math.floor(haut / 3))) * 0.8 + dy * 0.25)
      for (let x = -demi; x <= demi; x++) {
        const bord = p.neige && (x === -demi || x === demi || dy === 0) && hash(graine + dy * 7 + x) < 0.7
        poser(cx + x, base - haut + dy, bord ? pick(p.sol, x + dy) : pick(p.sapin, graine + x * 3 + dy))
      }
    }
    poser(cx, base, 0x5c3d2e)
  }

  // Montagne, à droite du centre.
  const mx = Math.round(L * 0.68)
  const mh = Math.min(22, Math.round(H * 0.24))
  for (let x = -mh * 2; x <= mh * 2; x++) {
    const pied = H - ZONE_SAISIE * 2 - 6
    const haut = pied - (mh - Math.abs(x) / 2)
    for (let y = Math.round(haut); y < H; y++) {
      const neige = p.sommet !== null && y - haut < 4 - (hash(mx + x) < 0.5 ? 1 : 0) && haut < pied - mh * 0.6
      poser(mx + x, y, neige ? p.sommet! : x < 0 ? p.montagne : p.ombre)
    }
  }

  // Rangée de petits sapins au loin.
  for (let x = 2; x < L; x += 4 + Math.floor(hash(x) * 4)) sapin(x, solY(x) + 1, 5 + Math.floor(hash(x + 9) * 6), x)

  // Chalet à droite, avec fenêtres allumées.
  let cheminee: [number, number] | null = null
  if (L >= 60) {
    const x0 = L - 28
    const base = solY(x0 + 10)
    for (let y = 0; y < 8; y++) for (let x = 0; x < 20; x++) poser(x0 + x, base - 8 + y, BOIS[y % 2]!)
    for (const fx of [3, 13]) for (let y = 0; y < 3; y++) for (let x = 0; x < 4; x++) poser(x0 + fx + x, base - 6 + y, x === 1 || y === 1 ? FENETRE[1] : FENETRE[0])
    for (let y = 0; y < 7; y++) for (let x = -2 + y; x <= 21 - y; x++) poser(x0 + x, base - 9 - (6 - y), p.neige || y >= 5 ? (p.neige ? pick(p.sol, x + y) : 0x8b3a1f) : 0x8b3a1f)
    for (let y = 0; y < 5; y++) for (let x = 0; x < 2; x++) poser(x0 + 15 + x, base - 17 + y, 0x6b3e26)
    cheminee = [x0 + 15.5, base - 18]
  }

  // Grand sapin à gauche, puis le sol par-dessus les pieds.
  sapin(7, solY(7) + 1, Math.min(32, Math.round(H * 0.5)), 77)
  for (let x = 0; x < L; x++) {
    const haut = solY(x)
    for (let y = haut; y < H; y++) {
      const profondeur = y - haut
      // Dessus vif, puis de plus en plus sombre : la zone de saisie reste lisible, avec quelques feuilles qui ressortent.
      const vif = profondeur < 3 || hash(x * 13 + y * 7 + 5) < 0.14 - profondeur * 0.006
      poser(x, y, vif ? pick(p.sol, x * 13 + y * 7) : pick(p.profond, x * 5 + y * 3))
    }
  }

  return { px: flou(px, L, H), cheminee }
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

let cache: { cle: string; px: number[]; cheminee: [number, number] | null } | undefined

export function decor(cle: CleSaison, L: number, H: number, t: number): number[] {
  const id = `${cle}:${L}:${H}`
  if (cache?.cle !== id) cache = { cle: id, ...paysage(cle, L, H) }
  const p = PALETTES[cle]
  const s = STYLES[cle]
  const px = cache.px.slice()
  const poser = (x: number, y: number, c: number, surCiel = false) => doux(px, L, H, x, y, c, surCiel)

  if (p.etoiles) {
    for (let k = 0; k < (L * H) / 260; k++) {
      const brille = Math.sin(t * 0.08 + hash(k + 700) * 6.28) > 0.2
      poser(hash(k + 800) * L, Math.floor(hash(k + 900) * H * 0.45), brille ? 0xdbe4ff : 0x5c7cfa, true)
    }
  }
  if (p.fumee && cache.cheminee) {
    const [cx, cy] = cache.cheminee
    for (let k = 0; k < 8; k++) {
      const age = (t * 0.3 + k * 2.5) % 20
      poser(cx + Math.sin(age * 0.45 + k) * 1.5 + age * 0.2, cy - age, age < 8 ? 0xadb5bd : age < 14 ? 0x868e96 : 0x495057, true)
    }
  }
  for (let k = 0; k < (L * H) / 140; k++) {
    const x0 = hash(k + 100) * L
    const phase = hash(k + 200) * 6.28
    const couleur = pick(s.particules, k + 300)
    if (s.lucioles) {
      if (Math.sin(t * 0.15 + phase) < 0.4) continue
      poser(x0 + Math.sin(t * 0.05 + phase) * 3, H * 0.3 + hash(k + 400) * H * 0.4, couleur)
      continue
    }
    const course = H + 4
    const y = ((t * s.chute * (0.7 + hash(k + 500) * 0.6) + hash(k + 600) * course) % course) - 2
    poser((((x0 + t * s.derive + Math.sin(t * 0.12 + phase) * 1.5) % L) + L) % L, y, couleur)
  }

  return px
}

export const fond = (cle: CleSaison, colonnes: number, rangees: number, t: number) =>
  cellules(decor(cle, colonnes, rangees * 2, t), colonnes, rangees)
