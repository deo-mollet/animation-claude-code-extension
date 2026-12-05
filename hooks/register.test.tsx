import { expect, mock, test } from 'claude-code/testing'

// Le 5 déc. 2026 à 22 h (heure locale) : automne, la nuit, aucune fête sinon Noël.
const MAINTENANT = new Date(2026, 11, 5, 22).getTime()
const saison = (args: string) => ({ command: 'saison', args, origin: { kind: 'composer' }, presentation: { isFullscreen: false, columns: 100 } }) as const

test('/saison force une saison, une météo, puis revient en automatique', async ($, on) => {
  mock.clock(on, { now: MAINTENANT })
  mock.env(on, {})
  on('command.register', () => ({ value: { command: 'saison' } }))
  on('config.list', () => ({ value: [] }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })

  const etat = await $.command.run(saison(''))
  expect(etat.text).toContain('Automne')
  expect(etat.text).toContain('hémisphère nord')

  expect((await $.command.run(saison('Été'))).text).toContain('Été (forcée)')
  expect((await $.command.run(saison('orage'))).text).toContain('temps = orage')
  expect((await $.command.run(saison('n’importe quoi'))).text).toContain('Je ne connais pas')

  const auto = await $.command.run(saison('auto'))
  expect(auto.text).toContain('Automne')
  expect(auto.text).not.toContain('Forcé')
})

test('les options : hémisphère sud et thème clair', { options: { hemisphere: 'sud', fond: 'clair' } }, async ($, on) => {
  mock.clock(on, { now: MAINTENANT })
  mock.env(on, {})
  on('command.register', () => ({ value: { command: 'saison' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })

  const etat = await $.command.run(saison(''))
  expect(etat.text).toContain('Printemps')
  expect(etat.text).toContain('Fond : clair')
})

test('un outil observé tourne une seule fois et rend son résultat', async ($, on) => {
  mock.clock(on, { now: MAINTENANT })
  let appels = 0
  on('tool.call', () => {
    appels++

    return { result: { stdout: 'ok' } }
  })
  const r = await $.tool.call({ tool: 'Bash', command: 'ls' })
  expect(appels).toBe(1)
  expect(r).toEqual(expect.objectContaining({ result: expect.objectContaining({ stdout: 'ok' }) }))
})

test('en plein écran, le paysage a sa bande au-dessus de la barre ; derrière le texte, seulement le ciel', async ($, on) => {
  mock.clock(on, { now: MAINTENANT })
  const props = { hasSurvey: false, isCollapsed: false, isWorking: false, maxRows: 30, bodyColumns: 100, scroll: { offset: 0, bodyRows: 30 }, view: {} }
  const plein = { columns: 105, rows: 60, isFullscreen: true }

  const bande = await $.ui.mount({ plugin: 'animation-claude-code-extension', surface: 'terminal', component: 'AbovePrompt', props, viewport: plein })
  const raster = await bande.find({ type: 'Raster' })
  expect(raster?.props).toEqual(expect.objectContaining({ columns: 100, rows: 12 }))
  await bande.unmount()

  // Hors plein écran, la scène d'accueil suffit : pas de bande.
  const ecran = await $.ui.mount({ plugin: 'animation-claude-code-extension', surface: 'terminal', component: 'AbovePrompt', props, viewport: { ...plein, isFullscreen: false } })
  expect(await ecran.find({ type: 'Raster' })).toBe(undefined)
  await ecran.unmount()
})
