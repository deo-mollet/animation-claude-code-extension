// Tout ce qui change le décor en dehors de la saison : l'heure, les fêtes, la météo, ce que fait Claude.
import type { CleSaison } from './saison'

export type Activite = 'repos' | 'reflexion' | 'outil' | 'erreur' | 'fini'
export type Evenement = 'noel' | 'halloween' | 'nouvel-an' | 'changement'
export type Temps = 'clair' | 'nuages' | 'pluie' | 'neige' | 'orage'

export type Ambiance = {
  cle: CleSaison
  avant: CleSaison | null // la saison qui vient de finir, le premier jour de la nouvelle
  jour: number // 0 la nuit, 1 en plein jour, entre les deux à l'aube et au crépuscule
  course: number // trajet du soleil : 0 au lever, 1 au coucher
  activite: Activite
  ecoule: number // secondes depuis le début de l'activité
  fumee: readonly [number, number] // secondes depuis que la cheminée s'est mise à fumer, puis depuis qu'elle s'est arrêtée (0 : elle fume)
  claude: { dedans: boolean; depuis: number } // le mini Claude travaille dans le chalet, ou attend dehors ; secondes depuis qu'il est entré ou sorti
  evenement: Evenement | null
  graine: number // change chaque jour : le décor varie un peu
  temps: Temps | null // météo réelle (ou simulée), null sans météo
  vent: number // km/h
  clair: boolean // fond du terminal clair
}

export const AMBIANCE_DE_BASE: Ambiance = {
  cle: 'automne', avant: null, jour: 0, course: 0, activite: 'repos', ecoule: 0, fumee: [0, 0], claude: { dedans: false, depuis: 1e9 },
  evenement: null, graine: 0, temps: null, vent: 0, clair: false,
}

// Lever et coucher approximatifs (heures locales) par saison, à mi-latitude.
const SOLEIL: Record<CleSaison, readonly [number, number]> = {
  hiver: [7.5, 16.5],
  printemps: [6.5, 19.5],
  ete: [5.5, 20.5],
  automne: [7, 18],
}

const lisse = (a: number, b: number, x: number) => {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)))

  return k * k * (3 - 2 * k)
}

export function lumiere(d: Date, cle: CleSaison): { jour: number; course: number } {
  const h = d.getHours() + d.getMinutes() / 60
  const [lever, coucher] = SOLEIL[cle]
  const jour = Math.min(lisse(lever - 0.75, lever + 0.75, h), 1 - lisse(coucher - 0.75, coucher + 0.75, h))

  return { jour, course: Math.min(1, Math.max(0, (h - lever) / (coucher - lever))) }
}

// Les moments que `/saison` peut forcer.
export const MOMENTS = {
  nuit: { jour: 0, course: 0 },
  aube: { jour: 0.5, course: 0.03 },
  jour: { jour: 1, course: 0.5 },
  crepuscule: { jour: 0.5, course: 0.97 },
} as const

export function evenementDu(d: Date, debutSaison: number): Evenement | null {
  const m = d.getMonth()
  const j = d.getDate()
  if ((m === 11 && j === 31 && d.getHours() >= 18) || (m === 0 && j === 1)) return 'nouvel-an'
  if (d.getTime() - debutSaison < 86_400_000) return 'changement'
  if (m === 11 && j <= 30) return 'noel'
  if (m === 9 && j >= 24) return 'halloween'

  return null
}

export const graineDu = (d: Date) => d.getFullYear() * 372 + d.getMonth() * 31 + d.getDate()

// Codes météo WMO d'Open-Meteo.
export function tempsDuCode(code: number): Temps {
  if (code >= 95) return 'orage'
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'neige'
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return 'pluie'
  if (code >= 2) return 'nuages'

  return 'clair'
}

export const MESSAGES: Record<Evenement, string> = {
  noel: '🎄 Joyeuses fêtes !',
  halloween: '🎃 Joyeuse Halloween !',
  'nouvel-an': '🎆 Bonne année !',
  changement: '✨ La saison vient de changer.',
}
