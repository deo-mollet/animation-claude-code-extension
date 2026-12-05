// Petite scène en pixel art : 2 pixels par cellule (demi-blocs ▀ ▄), le ciel garde le fond du terminal.
export type CleSaison = 'printemps' | 'ete' | 'automne' | 'hiver'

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
  soleil: boolean
}

export const STYLES: Record<CleSaison, Style> = {
  automne: { sapin: false, feuillage: [0xd9480f, 0xf08c00, 0xfab005, 0xc92a2a, 0xe8590c], fleurs: [], tronc: 0x6b3e26, sol: [0x7c4a1e, 0xe8590c, 0xf59f00, 0xa0522d], particules: [0xe8590c, 0xfab005, 0xc92a2a, 0xf08c00], chute: 0.32, derive: 0.12, lucioles: false, soleil: false },
  hiver: { sapin: true, feuillage: [0x1e4d2b, 0x2b5d3a, 0x245232], fleurs: [0xf1f3f5, 0xdbe4ff], tronc: 0x5c3d2e, sol: [0xf1f3f5, 0xdbe4ff, 0xffffff], particules: [0xffffff, 0xdbe4ff, 0xe7f5ff], chute: 0.22, derive: 0.03, lucioles: false, soleil: false },
  printemps: { sapin: false, feuillage: [0x69db7c, 0x40c057, 0x8ce99a], fleurs: [0xf783ac, 0xfcc2d7, 0xffffff], tronc: 0x7a5230, sol: [0x51cf66, 0x40c057, 0x69db7c], particules: [0xfcc2d7, 0xf783ac, 0xffdeeb], chute: 0.16, derive: 0.18, lucioles: false, soleil: false },
  ete: { sapin: false, feuillage: [0x2f9e44, 0x37b24d, 0x2b8a3e, 0x40c057], fleurs: [], tronc: 0x6b4423, sol: [0x2b8a3e, 0x37b24d, 0x2f9e44], particules: [0xffe066, 0xfff3bf], chute: 0, derive: 0, lucioles: true, soleil: true },
}

export const VIDE = 0x01000000 // couleur par défaut du terminal
export const hash = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453

  return x - Math.floor(x)
}
// Ciel supposé sombre : sert à fondre les particules et le flou (le vrai fond du terminal est inconnu).
export const CIEL = 0x0e1226

export function melange(a: number, b: number, w: number): number {
  const canal = (dec: number) => Math.round(((a >> dec) & 255) * (1 - w) + ((b >> dec) & 255) * w)

  return (canal(16) << 16) | (canal(8) << 8) | canal(0)
}

// Pose un point à une position fractionnaire, réparti sur les deux pixels voisins en hauteur : mouvement fluide.
export function doux(px: number[], L: number, H: number, x: number, y: number, c: number, surCiel = false) {
  const xi = Math.round(x)
  const y0 = Math.floor(y)
  const f = y - y0

  for (const [yi, w] of [[y0, 1 - f], [y0 + 1, f]] as const) {
    if (xi < 0 || xi >= L || yi < 0 || yi >= H || w < 0.08) continue
    const i = yi * L + xi
    const dessous = px[i]!
    if (surCiel && dessous !== VIDE) continue
    px[i] = melange(dessous === VIDE ? CIEL : dessous, c, Math.sqrt(w))
  }
}

export const pick = <T>(liste: readonly T[], n: number): T => liste[Math.floor(hash(n) * liste.length) % liste.length]!

// Grille de pixels (largeur × hauteur) pour l'image numéro t.
export function pixels(cle: CleSaison, largeur: number, hauteur: number, t: number): number[] {
  const s = STYLES[cle]
  const px: number[] = new Array(largeur * hauteur).fill(VIDE)
  const poser = (x: number, y: number, c: number) => {
    const xi = Math.round(x)
    const yi = Math.round(y)

    if (xi >= 0 && xi < largeur && yi >= 0 && yi < hauteur) px[yi * largeur + xi] = c
  }
  const sol = hauteur - 2

  if (s.soleil) {
    const cx = largeur - 6
    for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) if (x * x + y * y <= 9) poser(cx + x, 3 + y, x * x + y * y <= 4 ? 0xffd43b : 0xfab005)
  }

  for (let i = 0; 8 + i * 17 < largeur - (s.soleil ? 14 : 0); i++) {
    const cx = 8 + i * 17 + Math.floor(hash(i) * 5)
    const r = 3 + Math.floor(hash(i + 50) * 2)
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

  const nombre = Math.ceil(largeur / 5)
  for (let k = 0; k < nombre; k++) {
    const x0 = hash(k + 100) * largeur
    const phase = hash(k + 200) * 6.28
    const couleur = pick(s.particules, k + 300)

    if (s.lucioles) {
      if (Math.sin(t * 0.15 + phase) < 0.4) continue // clignote doucement
      doux(px, largeur, hauteur, x0 + Math.sin(t * 0.05 + phase) * 3, 4 + hash(k + 400) * (sol - 6) + Math.sin(t * 0.08 + phase), couleur)
      continue
    }
    const vitesse = s.chute * (0.7 + hash(k + 500) * 0.6)
    const course = hauteur + 4
    const y = ((t * vitesse + hash(k + 600) * course) % course) - 2
    const x = (((x0 + t * s.derive + Math.sin(t * 0.12 + phase) * 1.5) % largeur) + largeur) % largeur
    doux(px, largeur, hauteur, x, y, couleur)
  }

  return px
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
      vue.setUint32(o + 4, avant, true)
      vue.setUint32(o + 8, fond, true)
    }
  }
  const octets = new Uint8Array(vue.buffer)
  let binaire = ''
  for (let i = 0; i < octets.length; i += 0x8000) binaire += String.fromCharCode(...octets.subarray(i, i + 0x8000))

  return btoa(binaire)
}

export const image = (cle: CleSaison, colonnes: number, rangees: number, t: number) =>
  cellules(pixels(cle, colonnes, rangees * 2, t), colonnes, rangees)
