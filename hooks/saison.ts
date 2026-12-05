export type Saison = {
  nom: string
  emoji: string
  motif: string
  couleurs: readonly [string, string, string, string]
  voeu: string
}

const SAISONS = {
  printemps: { nom: 'Printemps', emoji: '✿', motif: '✿ · ❀ · ', couleurs: ['#ffafcc', '#b9fbc0', '#bde0fe', '#ffc8dd'], voeu: 'Bon printemps' },
  ete: { nom: 'Été', emoji: '☀', motif: '☀ ~ ≈ ~ ', couleurs: ['#ffd166', '#f8961e', '#f94144', '#90be6d'], voeu: 'Bel été' },
  automne: { nom: 'Automne', emoji: '❦', motif: '❦ · ⁂ · ', couleurs: ['#e76f51', '#f4a261', '#e9c46a', '#bc6c25'], voeu: 'Bel automne' },
  hiver: { nom: 'Hiver', emoji: '❄', motif: '❄ · ✻ · ', couleurs: ['#caf0f8', '#90e0ef', '#48cae4', '#ffffff'], voeu: 'Bel hiver' },
} satisfies Record<string, Saison>

// shortcut: dates astronomiques fixes (±1 jour selon l'année), hémisphère nord seulement ; ajouter une option si besoin du sud.
const DEBUTS = [
  { mois: 2, jour: 20, cle: 'printemps' },
  { mois: 5, jour: 21, cle: 'ete' },
  { mois: 8, jour: 22, cle: 'automne' },
  { mois: 11, jour: 21, cle: 'hiver' },
] as const

export function saisonDu(d: Date): Saison & { cle: keyof typeof SAISONS; jours: number } {
  const an = d.getFullYear()
  // L'hiver de l'an passé, les quatre débuts de l'année, puis le printemps suivant.
  const bornes = [
    { cle: 'hiver' as const, date: new Date(an - 1, 11, 21) },
    ...DEBUTS.map(s => ({ cle: s.cle, date: new Date(an, s.mois, s.jour) })),
    { cle: 'printemps' as const, date: new Date(an + 1, 2, 20) },
  ]
  const i = bornes.filter(s => s.date <= d).length - 1
  const actuelle = bornes[i]!
  const prochaine = bornes[i + 1]!
  const jours = Math.ceil((prochaine.date.getTime() - d.getTime()) / 86_400_000)

  return { ...SAISONS[actuelle.cle], cle: actuelle.cle, jours }
}
