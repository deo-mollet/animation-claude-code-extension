import { expect, test } from 'claude-code/testing'

import { decor, fond } from './decor'
import { image, pixels } from './scene'

test('chaque saison dessine des arbres, un sol et bouge', () => {
  for (const cle of ['printemps', 'ete', 'automne', 'hiver'] as const) {
    const a = pixels(cle, 60, 16, 0)
    const vides = a.filter(c => c === 0x01000000).length
    expect(vides).toBeLessThan(a.length) // il y a du dessin
    expect(vides).toBeGreaterThan(a.length / 3) // le ciel reste transparent
    expect(a.slice(14 * 60).every(c => c !== 0x01000000)).toBe(true) // sol plein
    expect(pixels(cle, 60, 16, 40)).not.toEqual(a) // animée
  }
})

test('encode 12 octets par cellule', () => {
  expect(atob(image('automne', 30, 8, 3)).length).toBe(30 * 8 * 12)
})

test('le décor plein écran garde le ciel libre et pose le paysage en bas', () => {
  for (const cle of ['printemps', 'ete', 'automne', 'hiver'] as const) {
    const px = decor(cle, 120, 60, 10)
    const ciel = px.slice(0, 120 * 20).filter(c => c === 0x01000000).length
    expect(ciel).toBeGreaterThan(120 * 20 * 0.9) // le haut reste presque vide
    expect(px.slice(120 * 59).every(c => c !== 0x01000000)).toBe(true) // bande de sol tout en bas
    expect(px[50 * 120 + 60]).toBe(0x01000000) // la zone de saisie reste dégagée
  }
  expect(atob(fond('hiver', 120, 30, 0)).length).toBe(120 * 30 * 12)
})
