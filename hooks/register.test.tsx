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

test('en plein écran, le paysage a sa bande sous la barre de saisie', async ($, on) => {
  mock.clock(on, { now: MAINTENANT })
  const props = { isDraft: false, isWorking: false, hint: '? for shortcuts' }
  const plein = { columns: 100, rows: 60, isFullscreen: true }

  const bande = await $.ui.mount({ plugin: 'animation-claude-code-extension', surface: 'terminal', component: 'PromptHint', props, viewport: plein })
  expect((await bande.find({ type: 'Raster' }))?.props).toEqual(expect.objectContaining({ columns: 98, rows: 15 }))
  await bande.unmount()

  // Hors plein écran, la scène d'accueil suffit : pas de bande.
  const ecran = await $.ui.mount({ plugin: 'animation-claude-code-extension', surface: 'terminal', component: 'PromptHint', props, viewport: { ...plein, isFullscreen: false } })
  expect(await ecran.find({ type: 'Raster' })).toBe(undefined)
  await ecran.unmount()
})

test('sur un écran large, les réponses laissent la colonne de la fumée ; sur un écran étroit, elles prennent tout', async ($, on) => {
  mock.clock(on, { now: MAINTENANT })
  const props = { text: 'Bonjour', isFirstOfReply: true }
  const marge = async (columns: number) => {
    const r = await $.ui.mount({ plugin: 'animation-claude-code-extension', surface: 'terminal', component: 'AssistantMessage', props, viewport: { columns, rows: 50, isFullscreen: true } })
    const box = await r.find({ type: 'Box' })
    await r.unmount()

    return (box?.props as { paddingRight?: number } | undefined)?.paddingRight ?? 0
  }
  expect(await marge(180)).toBeGreaterThan(10)
  expect(await marge(110)).toBe(0)
})

test('sur macOS, chaque terminal a son fichier pour la barre de menus, qui suit l’état de Claude', async ($, on) => {
  mock.clock(on, { now: MAINTENANT })
  mock.env(on, { HOME: '/Users/moi' })
  const ecrits: { path: string; text: string }[] = []
  const lances: (readonly string[])[] = []
  on('command.register', () => ({ value: { command: 'saison' } }))
  on('config.list', () => ({ value: [] }))
  on('session.machine', () => ({ value: { sysname: 'Darwin', release: '27.2.0', machine: 'arm64', tools: [] } as never }))
  on('process.hookEnv', () => ({ value: { CLAUDE_PID: '4242', CLAUDE_PLUGIN_ROOT: '/mod' } }))
  on('fs.write', (_, e) => (ecrits.push({ path: e.path, text: e.text }), { value: undefined }))
  on('process.run', (_, e) => (lances.push(e.argv), { value: { stdout: '', stderr: '', code: 0 } as never }))
  on('session.state', (_, e) => ({ status: e.status }) as never)
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  await $.session.start({ cwd: '/projets/chalet', surface: 'terminal', isInteractive: true })

  expect(lances).toEqual([['/bin/sh', '/mod/barre/lance.sh']])
  await $.session.state({ status: 'busy' } as never)
  expect(ecrits.map(w => w.path)).toEqual(['/Users/moi/.claude/barre-claude/4242.json', '/Users/moi/.claude/barre-claude/4242.json'])
  expect(JSON.parse(ecrits[1]?.text ?? '')).toEqual({ etat: 'busy', dossier: '/projets/chalet' })
})
