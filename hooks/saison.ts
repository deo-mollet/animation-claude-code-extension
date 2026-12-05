export type CleSaison = 'printemps' | 'ete' | 'automne' | 'hiver'

export type Saison = {
  nom: string
  emoji: string
  motif: string
  couleurs: readonly [string, string, string, string]
  voeu: string
}

export const SAISONS = {
  printemps: { nom: 'Printemps', emoji: '✿', motif: '✿ · ❀ · ', couleurs: ['#ffafcc', '#b9fbc0', '#bde0fe', '#ffc8dd'], voeu: 'Bon printemps' },
  ete: { nom: 'Été', emoji: '☀', motif: '☀ ~ ≈ ~ ', couleurs: ['#ffd166', '#f8961e', '#f94144', '#90be6d'], voeu: 'Bel été' },
  automne: { nom: 'Automne', emoji: '❦', motif: '❦ · ⁂ · ', couleurs: ['#e76f51', '#f4a261', '#e9c46a', '#bc6c25'], voeu: 'Bel automne' },
  hiver: { nom: 'Hiver', emoji: '❄', motif: '❄ · ✻ · ', couleurs: ['#caf0f8', '#90e0ef', '#48cae4', '#ffffff'], voeu: 'Bel hiver' },
} satisfies Record<CleSaison, Saison>

// Équinoxes et solstices exacts (Meeus, Astronomical Algorithms, ch. 27 : valables de l'an 1000 à 3000, à la minute près).
const MOYENS = [
  [2451623.80984, 365242.37404, 0.05169, -0.00411, -0.00057], // mars
  [2451716.56767, 365241.62603, 0.00325, 0.00888, -0.0003], // juin
  [2451810.21715, 365242.01767, -0.11575, 0.00337, 0.00078], // septembre
  [2451900.05952, 365242.74049, -0.06223, -0.00823, 0.00032], // décembre
] as const
const TERMES = [
  [485, 324.96, 1934.136], [203, 337.23, 32964.467], [199, 342.08, 20.186], [182, 27.85, 445267.112],
  [156, 73.14, 45036.886], [136, 171.52, 22518.443], [77, 222.54, 65928.934], [74, 296.72, 3034.906],
  [70, 243.58, 9037.513], [58, 119.81, 33718.147], [52, 297.17, 150.678], [50, 21.02, 2281.226],
  [45, 247.54, 29929.562], [44, 325.15, 31555.956], [29, 60.93, 4443.417], [18, 155.12, 67555.328],
  [17, 288.79, 4562.452], [16, 198.04, 62894.029], [14, 199.76, 31436.921], [12, 95.39, 14577.848],
  [12, 287.11, 31931.756], [12, 320.81, 34777.259], [9, 227.73, 1222.114], [8, 15.45, 16859.074],
] as const
const RAD = Math.PI / 180

// Instant (ms) de l'équinoxe ou du solstice n (0 mars, 1 juin, 2 septembre, 3 décembre) de l'année.
export function astre(annee: number, n: 0 | 1 | 2 | 3): number {
  const Y = (annee - 2000) / 1000
  const [a, b, c, d, e] = MOYENS[n]
  const jde0 = a + b * Y + c * Y ** 2 + d * Y ** 3 + e * Y ** 4
  const T = (jde0 - 2451545) / 36525
  const W = (35999.373 * T - 2.47) * RAD
  const dl = 1 + 0.0334 * Math.cos(W) + 0.0007 * Math.cos(2 * W)
  const S = TERMES.reduce((s, [A, B, C]) => s + A * Math.cos((B + C * T) * RAD), 0)

  // shortcut: temps terrestre pris pour UTC (~70 s d'écart), sans effet sur le jour affiché.
  return (jde0 + (0.00001 * S) / dl - 2440587.5) * 86_400_000
}

const NORD: readonly CleSaison[] = ['printemps', 'ete', 'automne', 'hiver']
const SUD: readonly CleSaison[] = ['automne', 'hiver', 'printemps', 'ete']

export const precedente = (cle: CleSaison) => NORD[(NORD.indexOf(cle) + 3) % 4]!

export function saisonDu(d: Date, sud = false): Saison & { cle: CleSaison; jours: number; debut: number; fin: number } {
  const an = d.getFullYear()
  const noms = sud ? SUD : NORD
  // Le solstice de décembre de l'an passé, les quatre bornes de l'année, puis l'équinoxe de mars suivant.
  const bornes = [
    { cle: noms[3]!, date: astre(an - 1, 3) },
    ...([0, 1, 2, 3] as const).map(n => ({ cle: noms[n]!, date: astre(an, n) })),
    { cle: noms[0]!, date: astre(an + 1, 0) },
  ]
  const i = bornes.filter(s => s.date <= d.getTime()).length - 1
  const actuelle = bornes[i]!
  const fin = bornes[i + 1]!.date

  return { ...SAISONS[actuelle.cle], cle: actuelle.cle, jours: Math.ceil((fin - d.getTime()) / 86_400_000), debut: actuelle.date, fin }
}
