// Décor plein écran (le fond derrière l'interface) : paysage en bas, ciel transparent, particules partout.
import { cellules, hash, pick, STYLES, VIDE, type CleSaison } from './scene'

type Palette = {
  sol: readonly number[]
  sapin: readonly number[]
  neige: boolean // neige sur les sapins et le toit
  montagne: number
  ombre: number
  sommet: number | null
  fumee: boolean
  etoiles: boolean
}

const PALETTES: Record<CleSaison, Palette> = {
  hiver: { sol: [0xf1f3f5, 0xe7f5ff, 0xffffff, 0xdbe4ff], sapin: [0x1b3a2b, 0x24503a, 0x1f4433], neige: true, montagne: 0x364163, ombre: 0x2a3352, sommet: 0xe7f5ff, fumee: true, etoiles: true },
  automne: { sol: [0x8a4b20, 0xb35c1e, 0xd9772b, 0xe8590c], sapin: [0x1e4d2b, 0x2b5d3a, 0x245232], neige: false, montagne: 0x4a3f5c, ombre: 0x3a314a, sommet: 0xdee2e6, fumee: true, etoiles: true },
  printemps: { sol: [0x69db7c, 0x51cf66, 0x8ce99a, 0xf783ac], sapin: [0x2b8a3e, 0x2f9e44, 0x237032], neige: false, montagne: 0x5c6b8a, ombre: 0x4a5670, sommet: 0xf1f3f5, fumee: false, etoiles: false },
  ete: { sol: [0x40c057, 0x37b24d, 0x51cf66, 0x2f9e44], sapin: [0x1e5631, 0x2b8a3e, 0x237032], neige: false, montagne: 0x4c6a8a, ombre: 0x3d5670, sommet: null, fumee: false, etoiles: true },
}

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
  const solY = (x: number) => H - 4 - Math.round(1.5 * Math.sin(x * 0.07) + Math.sin(x * 0.19 + 1))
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
  const mh = Math.min(24, Math.round(H * 0.32))
  for (let x = -mh * 2; x <= mh * 2; x++) {
    const haut = H - 6 - (mh - Math.abs(x) / 2)
    for (let y = Math.round(haut); y < H; y++) {
      const neige = p.sommet !== null && y - haut < 4 - (hash(mx + x) < 0.5 ? 1 : 0) && haut < H - 6 - mh * 0.6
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
  for (let x = 0; x < L; x++) for (let y = solY(x); y < H; y++) poser(x, y, y === solY(x) ? p.sol[2]! : pick(p.sol, x * 13 + y * 7))

  return { px, cheminee }
}

let cache: { cle: string; px: number[]; cheminee: [number, number] | null } | undefined

export function decor(cle: CleSaison, L: number, H: number, t: number): number[] {
  const id = `${cle}:${L}:${H}`
  if (cache?.cle !== id) cache = { cle: id, ...paysage(cle, L, H) }
  const p = PALETTES[cle]
  const s = STYLES[cle]
  const px = cache.px.slice()
  const poser = (x: number, y: number, c: number, surCiel = false) => {
    const xi = Math.round(x)
    const yi = Math.round(y)
    const i = yi * L + xi

    if (xi >= 0 && xi < L && yi >= 0 && yi < H && (!surCiel || px[i] === VIDE)) px[i] = c
  }

  if (p.etoiles) {
    for (let k = 0; k < (L * H) / 260; k++) {
      const brille = Math.sin(t * 0.08 + hash(k + 700) * 6.28) > 0.2
      poser(hash(k + 800) * L, hash(k + 900) * H * 0.45, brille ? 0xdbe4ff : 0x5c7cfa, true)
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
      poser(x0 + Math.sin(t * 0.05 + phase) * 3, H * 0.55 + hash(k + 400) * H * 0.4, couleur)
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
