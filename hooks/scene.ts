// Petite scène en pixel art : 2 pixels par cellule (demi-blocs ▀ ▄), le ciel garde le fond du terminal.
import type { Ambiance } from './ambiance'
import type { CleSaison } from './saison'

export type { CleSaison }

type Style = {
  sapin: boolean
  feuillage: readonly number[]
  fleurs: readonly number[]
  tronc: number
  sol: readonly number[]
  particules: readonly number[]
  chute: number // pixels par image
  derive: number
  lucioles: boolean
}

export const STYLES: Record<CleSaison, Style> = {
  automne: { sapin: false, feuillage: [0xd9480f, 0xf08c00, 0xfab005, 0xc92a2a, 0xe8590c], fleurs: [], tronc: 0x6b3e26, sol: [0x7c4a1e, 0xe8590c, 0xf59f00, 0xa0522d], particules: [0xe8590c, 0xfab005, 0xc92a2a, 0xf08c00], chute: 0.32, derive: 0.12, lucioles: false },
  hiver: { sapin: true, feuillage: [0x1e4d2b, 0x2b5d3a, 0x245232], fleurs: [0xf1f3f5, 0xdbe4ff], tronc: 0x5c3d2e, sol: [0xf1f3f5, 0xdbe4ff, 0xffffff], particules: [0xffffff, 0xdbe4ff, 0xe7f5ff], chute: 0.22, derive: 0.03, lucioles: false },
  printemps: { sapin: false, feuillage: [0x69db7c, 0x40c057, 0x8ce99a], fleurs: [0xf783ac, 0xfcc2d7, 0xffffff], tronc: 0x7a5230, sol: [0x51cf66, 0x40c057, 0x69db7c], particules: [0xfcc2d7, 0xf783ac, 0xffdeeb], chute: 0.16, derive: 0.18, lucioles: false },
  ete: { sapin: false, feuillage: [0x2f9e44, 0x37b24d, 0x2b8a3e, 0x40c057], fleurs: [], tronc: 0x6b4423, sol: [0x2b8a3e, 0x37b24d, 0x2f9e44], particules: [0xffe066, 0xfff3bf], chute: 0, derive: 0, lucioles: true },
}

export const VIDE = 0x01000000 // couleur par défaut du terminal
export const VIF = 0x02000000 // marque une couleur que `attenue` laisse telle quelle (le mini Claude, toujours du même orange)
export const hash = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453

  return x - Math.floor(x)
}

// Le vrai fond du terminal est inconnu : on le suppose sombre, ou clair si le thème de Claude Code l'est.
// Sert à fondre les particules, la fumée et le flou dans le ciel.
const SOMBRE = 0x0b1026
const CLAIR = 0xf4f6fb
export let CIEL = SOMBRE
export const regleFond = (clair: boolean) => {
  CIEL = clair ? CLAIR : SOMBRE
}
// Sur fond clair, ce qui est dessiné dans le ciel (neige, étoiles, nuages) est foncé pour rester visible.
export const encre = (a: Ambiance, c: number) => (a.clair ? melange(c, 0x1d2747, 0.45) : c)

export function melange(a: number, b: number, w: number): number {
  const canal = (dec: number) => Math.round(((a >> dec) & 255) * (1 - w) + ((b >> dec) & 255) * w)

  return (canal(16) << 16) | (canal(8) << 8) | canal(0)
}

// Pose un point à une position fractionnaire, réparti sur les quatre pixels voisins : mouvement fluide, sans sauts.
// `surCiel` : seulement sur le ciel (vide, ou peint là où `surCiel` est un masque), fondu dans sa couleur.
export function doux(px: number[], L: number, H: number, x: number, y: number, c: number, surCiel: boolean | Uint8Array = false) {
  const x0 = Math.floor(x)
  const y0 = Math.floor(y)
  const fx = x - x0
  const fy = y - y0

  for (const [xi, wx] of [[x0, 1 - fx], [x0 + 1, fx]] as const) {
    for (const [yi, wy] of [[y0, 1 - fy], [y0 + 1, fy]] as const) {
      const w = wx * wy
      if (xi < 0 || xi >= L || yi < 0 || yi >= H || w < 0.08) continue
      const i = yi * L + xi
      const dessous = px[i]!
      if (surCiel && dessous !== VIDE && !(surCiel instanceof Uint8Array && surCiel[i])) continue
      px[i] = melange(dessous === VIDE ? CIEL : dessous, c, Math.sqrt(w))
    }
  }
}

export const pick = <T>(liste: readonly T[], n: number): T => liste[Math.floor(hash(n) * liste.length) % liste.length]!
const modulo = (x: number, m: number) => ((x % m) + m) % m

export type Pinceau = (x: number, y: number, c: number) => void

// Rafale quand une commande échoue : le vent pousse tout vers la droite puis retombe (3 s).
export const rafale = (a: Ambiance) => (a.activite === 'erreur' && a.ecoule < 3 ? Math.sin((Math.PI * a.ecoule) / 3) : 0)

const PLUIE = [0x9db8e0, 0x6b86b8] as const

// Ce qui tombe ou flotte : la saison, ou la météo réelle ; le jour du changement, moitié l'ancienne saison.
// `lucioles` : bande verticale [y0, hauteur] où flottent les lucioles d'été, la nuit seulement.
export function tombe(a: Ambiance, L: number, bas: number, t: number, nombre: number, poser: Pinceau, lucioles: readonly [number, number]) {
  const pluie = a.temps === 'pluie' || a.temps === 'orage'
  const souffle = rafale(a) * 8
  for (let k = 0; k < nombre * (pluie ? 1.5 : 1); k++) {
    const s = a.temps === 'neige' ? STYLES.hiver : STYLES[a.avant && k % 2 ? a.avant : a.cle]
    const x0 = hash(k + 100) * L
    const phase = hash(k + 200) * 6.28
    const vent = t * a.vent * 0.006 + souffle

    if (pluie) {
      const course = bas + 6
      const y = ((t * 1.6 * (0.8 + hash(k + 500) * 0.4) + hash(k + 600) * course) % course) - 3
      const x = modulo(x0 + t * 0.1 + vent, L)
      for (let l = 0; l < 3 && y - l < bas - 1; l++) poser(x - l * (0.2 + a.vent * 0.01), y - l, PLUIE[l === 0 ? 0 : 1])
      continue
    }
    const couleur = pick(s.particules, k + 300)
    if (s.lucioles) {
      if (a.jour > 0.5 || Math.sin(t * 0.15 + phase) < 0.4) continue // la nuit, et clignotent doucement
      poser(x0 + Math.sin(t * 0.05 + phase) * 3 + souffle, lucioles[0] + hash(k + 400) * lucioles[1] + Math.sin(t * 0.08 + phase), couleur)
      continue
    }
    const course = bas + 4
    const y = ((t * s.chute * (0.7 + hash(k + 500) * 0.6) + hash(k + 600) * course) % course) - 2
    if (y < bas - 1) poser(modulo(x0 + t * s.derive + vent + Math.sin(t * 0.12 + phase) * 1.5, L), y, couleur)
  }
}

// Une étoile filante traverse le ciel quand Claude a fini de répondre.
export function etoileFilante(a: Ambiance, L: number, H: number, poser: Pinceau) {
  const p = a.ecoule / 1.6
  if (a.activite !== 'fini' || p > 1) return
  const [x0, y0, x1, y1] = [L * 0.12, H * 0.06, L * 0.62, H * 0.4]
  for (let i = 0; i < 10 && p - i * 0.025 >= 0; i++) {
    const q = p - i * 0.025
    poser(x0 + (x1 - x0) * q, y0 + (y1 - y0) * q, melange(0xfff6d5, CIEL, i / 11))
  }
}

// Le soleil suit un arc du lever au coucher ; la lune se montre à la tombée de la nuit.
export function soleilEtLune(a: Ambiance, L: number, haut: number, bas: number, poser: Pinceau) {
  const disque = (cx: number, cy: number, c: (x: number, y: number) => number | null) => {
    for (let y = -3; y <= 3; y++) {
      for (let x = -3; x <= 3; x++) {
        const teinte = c(x, y)
        if (teinte !== null) poser(cx + x, cy + y, teinte)
      }
    }
  }
  if (a.jour > 0.05) {
    // Orangé à l'aube et au crépuscule, jaune en plein jour.
    const [coeur, halo] = a.jour < 0.9 ? [0xffb05a, 0xff7a45] : [0xffe066, 0xfab005]
    const cx = Math.round(L * (0.08 + a.course * 0.84))
    const cy = Math.round(bas - (bas - haut) * Math.sin(Math.PI * a.course))
    disque(cx, cy, (x, y) => (x * x + y * y <= 4 ? coeur : x * x + y * y <= 9 ? halo : null))
  }
  if (a.jour < 0.6) {
    // Croissant : le disque moins un disque décalé vers le haut à droite.
    disque(Math.round(L * 0.68), Math.round(haut + 1), (x, y) =>
      x * x + y * y <= 9 && (x - 1) * (x - 1) + (y + 1) * (y + 1) > 6 ? 0xeef1ff : null,
    )
  }
}

// Grille de pixels (largeur × hauteur) pour l'image numéro t.
export function pixels(a: Ambiance, largeur: number, hauteur: number, t: number): number[] {
  const s = STYLES[a.cle]
  const px: number[] = new Array(largeur * hauteur).fill(VIDE)
  const poser = (x: number, y: number, c: number) => {
    const xi = Math.round(x)
    const yi = Math.round(y)

    if (xi >= 0 && xi < largeur && yi >= 0 && yi < hauteur) px[yi * largeur + xi] = c
  }
  const sol = hauteur - 2
  const g = a.graine

  soleilEtLune(a, largeur, 3, sol - 3, (x, y, c) => poser(x, y, encre(a, c)))

  for (let i = 0; 8 + i * 17 < largeur; i++) {
    const cx = 8 + i * 17 + Math.floor(hash(i + g) * 5)
    const r = 3 + Math.floor(hash(i + 50 + g) * 2)
    const haut = sol - (r * 2 + 3)

    for (let y = haut + r * 2; y < sol; y++) {
      poser(cx, y, s.tronc)
      poser(cx + 1, y, s.tronc)
    }
    if (s.sapin) {
      for (let y = 0; y <= r * 2 + 1; y++) {
        const demi = Math.floor(y / 2) + 1
        for (let x = -demi; x <= demi + 1; x++) {
          const neige = y === 0 || (y % 2 === 0 && (x === -demi || x === demi + 1))
          poser(cx + x, haut - 2 + y, neige ? pick(s.fleurs, x * 31 + y) : pick(s.feuillage, x * 7 + y * 13 + i))
        }
      }
    } else {
      for (let y = -r; y <= r; y++) {
        for (let x = -r - 1; x <= r + 1; x++) {
          if ((x - 0.5) * (x - 0.5) * 0.7 + y * y > r * r + 1) continue
          const graine = (cx + x) * 31 + (haut + r + y) * 17
          const fleur = s.fleurs.length > 0 && hash(graine + 9) < 0.18
          poser(cx + x, haut + r + y, fleur ? pick(s.fleurs, graine) : pick(s.feuillage, graine))
        }
      }
    }
  }

  for (let x = 0; x < largeur; x++) {
    poser(x, sol, pick(s.sol, x * 3))
    poser(x, sol + 1, pick(s.sol, x * 5 + 1))
  }

  const pinceau: Pinceau = (x, y, c) => doux(px, largeur, hauteur, x, y, encre(a, c))
  tombe(a, largeur, hauteur, t, Math.ceil(largeur / 5), pinceau, [4, sol - 6])
  etoileFilante(a, largeur, hauteur, pinceau)

  return px
}

// Couleurs atténuées : à moitié désaturées et fondues dans le fond, pour que le texte posé par-dessus reste lisible.
const DESATURE = 0.5
const ATTENUE = 0.45
export function attenue(c: number): number {
  if (c === VIDE) return c
  if (c & VIF) return c & 0xffffff
  const gris = Math.round(((c >> 16) & 255) * 0.3 + ((c >> 8) & 255) * 0.59 + (c & 255) * 0.11)

  return melange(melange(c, gris * 0x010101, DESATURE), CIEL, ATTENUE)
}

// Encode la grille pour Raster : cellules [code, avant-plan, fond] en u32 little-endian, en base64.
export function cellules(px: readonly number[], colonnes: number, rangees: number): string {
  const vue = new DataView(new ArrayBuffer(colonnes * rangees * 12))

  for (let r = 0; r < rangees; r++) {
    for (let c = 0; c < colonnes; c++) {
      const haut = px[2 * r * colonnes + c] ?? VIDE
      const bas = px[(2 * r + 1) * colonnes + c] ?? VIDE
      const [code, avant, fond] =
        haut === VIDE && bas === VIDE ? [0x20, VIDE, VIDE] : haut === VIDE ? [0x2584, bas, VIDE] : [0x2580, haut, bas]
      const o = (r * colonnes + c) * 12
      vue.setUint32(o, code, true)
      vue.setUint32(o + 4, attenue(avant), true)
      vue.setUint32(o + 8, attenue(fond), true)
    }
  }
  const octets = new Uint8Array(vue.buffer)
  let binaire = ''
  for (let i = 0; i < octets.length; i += 0x8000) binaire += String.fromCharCode(...octets.subarray(i, i + 0x8000))

  return btoa(binaire)
}

export const image = (a: Ambiance, colonnes: number, rangees: number, t: number) =>
  cellules(pixels(a, colonnes, rangees * 2, t), colonnes, rangees)
