import { expect, test } from 'claude-code/testing'

import { saisonDu } from './saison'

test('chaque saison tombe au bon moment', () => {
  expect(saisonDu(new Date(2026, 0, 5)).nom).toBe('Hiver')
  expect(saisonDu(new Date(2026, 2, 20)).nom).toBe('Printemps')
  expect(saisonDu(new Date(2026, 6, 14)).nom).toBe('Été')
  expect(saisonDu(new Date(2026, 11, 5)).nom).toBe('Automne')
  expect(saisonDu(new Date(2026, 11, 25)).nom).toBe('Hiver')
})

test('compte les jours avant la saison suivante', () => {
  expect(saisonDu(new Date(2026, 11, 5)).jours).toBe(16)
  expect(saisonDu(new Date(2026, 11, 25)).jours).toBe(85)
})
