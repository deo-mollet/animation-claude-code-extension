import { expect, test } from 'claude-code/testing'

import { AMBIANCE_DE_BASE, type Ambiance } from './ambiance'
import { decor, fond } from './decor'
import { attenue, image, pixels, regleFond, VIDE } from './scene'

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

test('le décor plein écran garde le ciel libre et pose le paysage en bas', () => {
  for (const cle of SAISONS) {
    for (const jour of [0, 1]) {
      const px = decor(nuit(cle, { jour, course: 0.5 }), 120, 60, 10)
      const ciel = px.slice(0, 120 * 20).filter(c => c === VIDE).length
      expect(ciel).toBeGreaterThan(120 * 20 * 0.85) // le haut reste presque vide
      expect(px.slice(120 * 40, 120 * 46).some(c => c !== VIDE)).toBe(true) // le paysage est juste au-dessus
    }
    for (const temps of [0, 7, 33]) {
      for (const plus of [{}, { temps: 'orage' as const }, { evenement: 'nouvel-an' as const }, { activite: 'fini' as const, ecoule: 0.5 }]) {
        expect(decor(nuit(cle, plus), 120, 60, temps).slice(120 * 42).every(c => c === VIDE)).toBe(true) // rien autour ni sous la barre
      }
    }
  }
  expect(atob(fond(nuit('hiver'), 120, 30, 0)).length).toBe(120 * 30 * 12)
})

test('le jour et la nuit, les fêtes, la météo et les réactions changent le décor', () => {
  const base = decor(nuit('hiver'), 120, 60, 10)
  const variantes: Partial<Ambiance>[] = [
    { jour: 1, course: 0.5 }, // soleil, plus d'étoiles
    { evenement: 'noel' },
    { evenement: 'halloween' },
    { temps: 'pluie' },
    { activite: 'outil' }, // le bûcheron
    { activite: 'reflexion' }, // fumée plus épaisse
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
