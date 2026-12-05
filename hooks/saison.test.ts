import { expect, test } from 'claude-code/testing'

import { astre, saisonDu } from './saison'

const MINUTE = 60_000

test('équinoxes et solstices 2026 à quelques minutes près', () => {
  // Heures UTC publiées (US Naval Observatory).
  expect(Math.abs(astre(2026, 0) - Date.UTC(2026, 2, 20, 14, 46))).toBeLessThan(5 * MINUTE)
  expect(Math.abs(astre(2026, 1) - Date.UTC(2026, 5, 21, 8, 24))).toBeLessThan(5 * MINUTE)
  expect(Math.abs(astre(2026, 2) - Date.UTC(2026, 8, 23, 0, 5))).toBeLessThan(5 * MINUTE)
  expect(Math.abs(astre(2026, 3) - Date.UTC(2026, 11, 21, 20, 50))).toBeLessThan(5 * MINUTE)
})

test('chaque saison tombe au bon moment, au nord comme au sud', () => {
  const midi = (m: number, j: number) => new Date(Date.UTC(2026, m, j, 12))
  expect(saisonDu(midi(0, 5)).nom).toBe('Hiver')
  expect(saisonDu(midi(2, 21)).nom).toBe('Printemps')
  expect(saisonDu(midi(6, 14)).nom).toBe('Été')
  expect(saisonDu(midi(11, 5)).nom).toBe('Automne')
  expect(saisonDu(midi(11, 25)).nom).toBe('Hiver')
  expect(saisonDu(midi(6, 14), true).nom).toBe('Hiver')
  expect(saisonDu(midi(11, 25), true).nom).toBe('Été')
})

test('compte les jours jusqu’à l’instant exact du changement', () => {
  const s = saisonDu(new Date(Date.UTC(2026, 11, 5, 12)))
  expect(s.jours).toBe(17) // solstice le 21 déc. à 20 h 50 UTC
  expect(Math.abs(s.fin - Date.UTC(2026, 11, 21, 20, 50))).toBeLessThan(5 * MINUTE)
})
