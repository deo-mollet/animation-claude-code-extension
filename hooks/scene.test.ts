import { expect, test } from 'claude-code/testing'

import { decor, fond, MARGE_DROITE, SOUS_LA_BARRE } from './decor'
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
    expect(px.slice(120 * 40, 120 * 46).some(c => c !== 0x01000000)).toBe(true) // le paysage est juste au-dessus
    const bas = 60 - SOUS_LA_BARRE * 2
    expect(px.slice(120 * bas).every(c => c !== 0x01000000)).toBe(true) // sol fixe sous la barre
    for (const temps of [0, 7, 33]) {
      const image = decor(cle, 120, 60, temps)
      for (let y = 42; y < bas; y++) for (let x = 0; x < 120 - MARGE_DROITE; x++) expect(image[y * 120 + x]).toBe(0x01000000) // rien sur la barre ni l'état
      expect(image.slice(120 * bas)).toEqual(px.slice(120 * bas)) // le dessous ne bouge pas
    }
  }
  expect(atob(fond('hiver', 120, 30, 0)).length).toBe(120 * 30 * 12)
})
