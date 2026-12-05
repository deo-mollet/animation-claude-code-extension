import { expect, test } from 'claude-code/testing'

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
