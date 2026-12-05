import { expect, test } from 'claude-code/testing'

import { evenementDu, lumiere, tempsDuCode } from './ambiance'

test('le jour se lève et se couche', () => {
  expect(lumiere(new Date(2026, 0, 5, 13), 'hiver').jour).toBe(1)
  expect(lumiere(new Date(2026, 0, 5, 23), 'hiver').jour).toBe(0)
  expect(lumiere(new Date(2026, 0, 5, 3), 'hiver').jour).toBe(0)
  const aube = lumiere(new Date(2026, 0, 5, 7, 30), 'hiver')
  expect(aube.jour).toBeGreaterThan(0.2)
  expect(aube.jour).toBeLessThan(0.8)
  expect(Math.abs(lumiere(new Date(2026, 6, 5, 13), 'ete').course - 0.5)).toBeLessThan(0.05)
})

test('les fêtes', () => {
  const loin = 0 // début de saison lointain
  expect(evenementDu(new Date(2026, 11, 24, 20), loin)).toBe('noel')
  expect(evenementDu(new Date(2026, 11, 31, 23), loin)).toBe('nouvel-an')
  expect(evenementDu(new Date(2027, 0, 1, 10), loin)).toBe('nouvel-an')
  expect(evenementDu(new Date(2026, 9, 31, 20), loin)).toBe('halloween')
  expect(evenementDu(new Date(2026, 6, 14), loin)).toBe(null)
  const debut = new Date(2026, 2, 20, 10).getTime()
  expect(evenementDu(new Date(debut + 3_600_000), debut)).toBe('changement')
})

test('codes météo', () => {
  expect(tempsDuCode(0)).toBe('clair')
  expect(tempsDuCode(3)).toBe('nuages')
  expect(tempsDuCode(61)).toBe('pluie')
  expect(tempsDuCode(73)).toBe('neige')
  expect(tempsDuCode(95)).toBe('orage')
})
