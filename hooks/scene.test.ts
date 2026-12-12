import { expect, test } from 'claude-code/testing'

import { AMBIANCE_DE_BASE, type Ambiance } from './ambiance'
import { BANDE, colonneFumee, decor, fond, RETRAIT } from './decor'
import { attenue, image, pixels, regleFond, VIDE, VIF } from './scene'

const SAISONS = ['printemps', 'ete', 'automne', 'hiver'] as const
const nuit = (cle: Ambiance['cle'], plus: Partial<Ambiance> = {}): Ambiance => ({ ...AMBIANCE_DE_BASE, cle, ...plus })
const differe = (a: readonly number[], b: readonly number[]) => a.some((c, i) => c !== b[i])

test('chaque saison dessine des arbres, un sol et bouge', () => {
  for (const cle of SAISONS) {
    const a = pixels(nuit(cle), 60, 16, 0)
    const vides = a.filter(c => c === VIDE).length
    expect(vides).toBeLessThan(a.length) // il y a du dessin
    expect(vides).toBeGreaterThan(a.length / 3) // le ciel reste transparent
    expect(a.slice(14 * 60).every(c => c !== VIDE)).toBe(true) // sol plein
    expect(differe(pixels(nuit(cle), 60, 16, 40), a)).toBe(true) // animée
  }
})

test('encode 12 octets par cellule', () => {
  expect(atob(image(nuit('automne'), 30, 8, 3)).length).toBe(30 * 8 * 12)
})

test('derrière le texte, le ciel n’a que des points : jamais de bloc plein ni rien sous la barre', () => {
  // Un bloc plein de 4×4 pixels (4 cases sur 2 rangées) donnerait des cases noires autour des lettres posées dessus.
  const bloc = (px: readonly number[], L: number, H: number) => {
    for (let y = 0; y + 3 < H; y++) {
      for (let x = 0; x + 3 < L; x++) {
        let plein = true
        for (let dy = 0; dy < 4 && plein; dy++) for (let dx = 0; dx < 4 && plein; dx++) plein = px[(y + dy) * L + x + dx] !== VIDE
        if (plein) return true
      }
    }

    return false
  }
  for (const cle of SAISONS) {
    for (const plus of [{}, { jour: 1, course: 0.5 }, { temps: 'pluie' as const }, { evenement: 'nouvel-an' as const }, { activite: 'fini' as const, ecoule: 0.5 }]) {
      for (const temps of [0, 7, 33]) {
        const px = decor(nuit(cle, plus), 120, 60, temps, 'ciel')
        expect(bloc(px, 120, 60)).toBe(false)
        expect(px.slice(120 * 42).every(c => c === VIDE)).toBe(true) // rien autour ni sous la barre
        expect(px).toEqual(decor(nuit(cle, { ...plus, temps: null, evenement: null, activite: 'repos' }), 120, 60, temps, 'ciel')) // rien ne tombe ni ne passe
      }
    }
  }
})

test('sur un écran large, la fumée monte jusqu’en haut dans sa colonne ; sur un écran étroit, elle reste dans la bande', () => {
  const L = 180
  const H = 100
  const jour = nuit('hiver', { jour: 1, course: 0.5, fumee: [600, 0] }) // le jour, le ciel derrière le texte n'a que la fumée
  const gauche = colonneFumee(L)!
  expect(gauche).toBeGreaterThanOrEqual(100)
  for (const temps of [0, 13]) {
    const fumee = decor(jour, L, H, temps, 'ciel').flatMap((c, i) => (c !== VIDE ? [[i % L, Math.floor(i / L)] as const] : []))
    expect(fumee.some(([, y]) => y < H * 0.2)).toBe(true) // jusqu'en haut de l'écran
    expect(fumee.every(([x]) => x >= gauche)).toBe(true) // rien sur les réponses
    expect(fumee.some(([, y]) => y >= H - BANDE * 2 - 2)).toBe(true) // sans trou jusqu'au paysage
    expect(fumee.every(([, y]) => y < H - BANDE * 2)).toBe(true) // la bande dessine la sienne
  }
  expect(differe(decor(jour, L, H, 0, 'ciel'), decor(jour, L, H, 13, 'ciel'))).toBe(true) // elle ondule
  // La bande la fait monter jusqu'à son bord haut pour qu'elle rejoigne celle du ciel.
  const seule = decor(jour, L, BANDE * 2, 0)
  expect(decor(jour, L, BANDE * 2, 0, 'bande', H).slice(0, L).some((c, x) => c !== seule[x])).toBe(true)

  expect(colonneFumee(110)).toBe(null)
  expect(decor(jour, 110, H, 0, 'ciel').every(c => c === VIDE)).toBe(true)

  // Au raccord, la bande (décalée du retrait) et le ciel posent la fumée aux mêmes colonnes, à chaque image.
  for (const temps of [0, 7.3, 40]) {
    const milieu = (xs: number[]) => xs.reduce((m, x) => m + x, 0) / xs.length
    const cielBas = decor(jour, L, H, temps, 'ciel').flatMap((c, i) => (c !== VIDE && Math.floor(i / L) >= H - BANDE * 2 - 4 ? [i % L] : []))
    const longue = decor(jour, L - RETRAIT, BANDE * 2, temps, 'bande', H)
    const courte = decor(jour, L - RETRAIT, BANDE * 2, temps)
    const bandeHaut = longue.flatMap((c, i) => (i < (L - RETRAIT) * 3 && c !== courte[i] ? [(i % (L - RETRAIT)) + RETRAIT] : []))
    expect(cielBas.length > 0 && bandeHaut.length > 0).toBe(true)
    expect(Math.abs(milieu(cielBas) - milieu(bandeHaut))).toBeLessThan(2)
  }
})

test('la cheminée ne fume que pendant que Claude réfléchit, et la fumée monte sans apparaître d’un coup', () => {
  const bouffees = (fumee: readonly [number, number]) => {
    const px = decor(nuit('hiver', { jour: 1, course: 0.5, fumee }), 180, 100, 50, 'ciel')
    return px.flatMap((c, i) => (c !== VIDE ? [Math.floor(i / 180)] : []))
  }
  expect(bouffees([0, 0])).toEqual([]) // au repos : rien
  expect(bouffees([600, 600])).toEqual([]) // arrêtée depuis longtemps : partie
  const toute = bouffees([600, 0])
  expect(toute.some(y => y < 20)).toBe(true) // elle fume depuis longtemps : jusqu'en haut
  const debut = bouffees([3, 0]) // vient de commencer : la colonne monte, sans encore atteindre le haut
  expect(debut.length).toBeGreaterThan(0)
  expect(Math.min(...debut)).toBeGreaterThan(Math.min(...toute) + 20)
  const fin = bouffees([600, 3]) // vient de s'arrêter : les dernières bouffées montent, plus rien près de la cheminée
  expect(fin.length).toBeGreaterThan(0)
  expect(Math.max(...fin)).toBeLessThan(Math.max(...toute) - 20)
})

test('la bande pose le paysage en bas et garde du ciel en haut', () => {
  for (const cle of SAISONS) {
    const px = decor(nuit(cle), 120, 24, 10)
    expect(px.slice(120 * 22).every(c => c !== VIDE)).toBe(true) // sol plein
    expect(px.slice(0, 120 * 4).filter(c => c === VIDE).length).toBeGreaterThan(120 * 4 * 0.6)
  }
  expect(atob(fond(nuit('hiver'), 120, 12, 0)).length).toBe(120 * 12 * 12)
  expect(atob(fond(nuit('hiver'), 120, 30, 0, 'ciel')).length).toBe(120 * 30 * 12)
})

test('le jour et la nuit, les fêtes, la météo et les réactions changent le décor', () => {
  const base = decor(nuit('hiver'), 120, 60, 10)
  const variantes: Partial<Ambiance>[] = [
    { jour: 1, course: 0.5 }, // soleil, plus d'étoiles
    { evenement: 'noel' },
    { evenement: 'halloween' },
    { temps: 'pluie' },
    { activite: 'outil' }, // le bûcheron
    { activite: 'reflexion' }, // fenêtres qui vacillent
    { fumee: [600, 0] }, // la cheminée fume
    { activite: 'fini', ecoule: 0.5 }, // étoile filante
    { activite: 'erreur', ecoule: 1.5 }, // rafale
    { graine: 42 }, // un autre jour
  ]
  for (const v of variantes) expect(differe(decor(nuit('hiver', v), 120, 60, 10), base)).toBe(true)
})

test('sur fond clair, la neige est foncée pour rester visible', () => {
  regleFond(true)
  const clair = pixels(nuit('hiver', { clair: true }), 60, 16, 5)
  regleFond(false)
  const sombre = pixels(nuit('hiver'), 60, 16, 5)
  expect(differe(clair, sombre)).toBe(true)
})

test('les couleurs sont atténuées pour laisser le texte lisible', () => {
  const canaux = (c: number) => [(c >> 16) & 255, (c >> 8) & 255, c & 255] as const
  expect(Math.max(...canaux(attenue(0xffffff)))).toBeLessThan(160) // le blanc devient un gris discret
  const [r, v, b] = canaux(attenue(0xff0000))
  expect(r - Math.max(v, b)).toBeLessThan(90) // le rouge vif perd la moitié de sa saturation
  expect(attenue(VIDE)).toBe(VIDE) // le fond du terminal reste transparent
})

test('le mini Claude attend dehors, entre dans le chalet pendant qu’il travaille et ressort quand il a fini', () => {
  const ORANGE = 0xd97757 | VIF
  const L = 160
  const H = BANDE * 2
  const vu = (dedans: boolean, depuis: number) => {
    const px = decor(nuit('hiver', { claude: { dedans, depuis } }), L, H, 0)
    // Colonnes où l'on voit son corps, dehors à gauche du chalet ou devant la porte (la vitre est plus à droite).
    return px.flatMap((c, i) => (c === ORANGE ? [i % L] : []))
  }
  const dehors = vu(false, 100)
  expect(dehors.length).toBeGreaterThan(10)
  expect(vu(true, 0.6).length).toBeGreaterThan(10) // il marche vers la porte…
  expect(Math.min(...vu(true, 0.6))).toBeGreaterThan(Math.min(...dehors)) // …vers la droite
  const fenetre = vu(true, 30) // dedans : seulement derrière la vitre, à droite de la porte
  expect(fenetre.length).toBeGreaterThan(5)
  expect(Math.min(...fenetre)).toBeGreaterThan(Math.max(...vu(true, 0.6)))
  expect(vu(false, 0.45).length).toBeGreaterThan(10) // il ressort par la porte
})
