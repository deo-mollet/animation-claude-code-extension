import type { EngineInterface, Register, Timer } from 'claude-code'

import {
  evenementDu, graineDu, lumiere, MESSAGES, MOMENTS, tempsDuCode,
  type Activite, type Ambiance, type Evenement, type Temps,
} from './ambiance'
import { BANDE, colonneFumee, fond, RETRAIT, SOUS_LA_BARRE } from './decor'
import { image, regleFond } from './scene'
import { precedente, SAISONS, saisonDu, type CleSaison } from './saison'

const NOM = 'animation-claude-code-extension'
// De vrais raccourcis : ↑ rappelle le dernier message, Maj+Tab passe en mode plan, /config ouvre les réglages.
const RACCOURCIS = '↑ Rappel · ⇧⇥ Plan · ⚙ /config'
const RANGEES = 8 // 16 pixels de haut
const IMAGE_MS = 33 // 30 images par seconde
const METEO_MS = 30 * 60_000

const TEMPS: readonly Temps[] = ['clair', 'nuages', 'pluie', 'neige', 'orage']
const EVENEMENTS: readonly Evenement[] = ['noel', 'halloween', 'nouvel-an', 'changement']
const ACTIVITES: readonly Activite[] = ['reflexion', 'outil', 'erreur', 'fini']
const AIDE =
  '/saison                                  état du thème\n' +
  '/saison printemps | ete | automne | hiver  forcer une saison\n' +
  '/saison jour | nuit | aube | crepuscule    forcer un moment\n' +
  '/saison clair | nuages | pluie | neige | orage   simuler une météo\n' +
  '/saison noel | halloween | nouvel-an | changement   simuler une fête\n' +
  '/saison reflexion | outil | erreur | fini  rejouer une réaction\n' +
  '/saison auto                             tout remettre en automatique'

const sansAccent = (s: string) => s.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
const date = (ms: number) => new Date(ms).toLocaleString('fr-CA', { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' })

// Réglages (userConfig), relus à chaque chargement du module.
const reglages = { sud: false, anime: true, ville: '', avecMeteo: false, fond: 'auto', barre: true }
// Le fichier de ce terminal pour la barre de menus de macOS (barre/ClaudeBarre.swift), nommé par le pid de Claude.
let barre: { fichier: string; dossier: string } | undefined
// Ce que Claude fait ; l'heure de la dernière activité règle la cadence des images.
let activite = { etat: 'repos' as Activite, depuis: 0 }
let enCours = false
// La cheminée fume pendant que Claude réfléchit (heures en ms ; `fin` null tant qu'elle fume).
let cheminee: { debut: number; fin: number | null } = { debut: 0, fin: 0 }
let outils = 0
// Ce que `/saison` force, la météo réelle, le fond et NO_COLOR.
let force: { cle?: CleSaison; moment?: keyof typeof MOMENTS; temps?: Temps; evenement?: Evenement } = {}
let meteo: { temps: Temps; vent: number; lieu: string } | { erreur: string } | null = null
let clair = false
let sansCouleur = false
// Une seule minuterie dessine le décor plein écran et la scène d'accueil, à la cadence voulue.
const cibles: {
  fond?: { colonnes: number; rangees: number }
  bande?: { requestId: string; colonnes: number; rangees: number; ecran: number }
  scene?: { requestId: string; colonnes: number }
} = {}
let minuterie: Timer | undefined
let n = 0
let t = 0
let origine: number | undefined // le temps de la scène suit l'horloge : une image en retard ne fait pas sauter l'animation
let sale = false // une réaction ou un `/saison` : redessiner tout de suite

function ambianceA(ms: number): Ambiance {
  const d = new Date(ms)
  const s = saisonDu(d, reglages.sud)
  const cle = force.cle ?? s.cle
  const evenement = force.evenement ?? evenementDu(d, s.debut)
  const ecoule = (ms - activite.depuis) / 1000
  // Une étoile filante ou une rafale dure quelques secondes, puis on revient au calme (ou à la réflexion).
  const etat = (activite.etat === 'fini' || activite.etat === 'erreur') && ecoule > 4 ? (enCours ? 'reflexion' : 'repos') : activite.etat
  const vraie = meteo && 'temps' in meteo ? meteo : null

  return {
    cle,
    avant: evenement === 'changement' ? precedente(cle) : null,
    ...(force.moment ? MOMENTS[force.moment] : lumiere(d, cle)),
    activite: etat,
    ecoule,
    fumee: [(ms - cheminee.debut) / 1000, cheminee.fin === null ? 0 : (ms - cheminee.fin) / 1000],
    // Le mini Claude est dans le chalet tant que la cheminée fume : du message envoyé jusqu'à la fin de la réponse.
    claude: cheminee.fin === null ? { dedans: true, depuis: (ms - cheminee.debut) / 1000 } : { dedans: false, depuis: (ms - cheminee.fin) / 1000 },
    evenement,
    graine: graineDu(d),
    temps: force.temps ?? vraie?.temps ?? null,
    vent: vraie?.vent ?? 0,
    clair,
  }
}

const avecBande = (e: { viewport?: { isFullscreen?: boolean } }) => e.viewport?.isFullscreen === true && !sansCouleur
// Colonnes gardées libres à droite des réponses pour la fumée ; 0 sur un écran étroit : les réponses prennent tout.
const marge = (e: { viewport?: { isFullscreen?: boolean; columns?: number } }) => {
  const L = Math.min(e.viewport?.columns ?? 0, 512)
  const gauche = avecBande(e) ? colonneFumee(L) : null

  return gauche === null ? 0 : L - gauche
}
// Les rangées de la conversation : celles qui s'arrêtent avant la colonne de la fumée.
const CONVERSATION = ['Welcome', 'UserMessage', 'AssistantMessage', 'ToolUse', 'ToolResult', 'ToolGroup', 'ToolProgress', 'CommandOutput', 'InfoNotice', 'Spinner', 'TurnDuration', 'AgentRow', 'CommandRow'] as const

function signaler(etat: Activite, ms: number) {
  // Une commande qui échoue en plein tour ne coupe pas la fumée : la rafale la couche seulement.
  const fume = etat === 'reflexion' || etat === 'outil' || (etat === 'erreur' && enCours)
  if (fume && cheminee.fin !== null) cheminee = { debut: ms, fin: null }
  else if (!fume && cheminee.fin === null) cheminee.fin = ms
  if (activite.etat !== etat) {
    activite = { etat, depuis: ms }
    sale = true
  }
}

function demarrer($: EngineInterface) {
  minuterie ??= $.clock.every(IMAGE_MS, async () => {
    const ms = await $.clock.now()
    origine ??= ms - t * 200
    if (reglages.anime) t = (ms - origine) / 200
    // Sans animation : une image fixe, redessinée toutes les ~50 s pour suivre l'heure.
    const tous = reglages.anime ? 1 : 1500
    if (n++ % tous !== 0 && !sale) return
    sale = false
    const a = ambianceA(ms)
    if (cibles.fond) void $.ui.blit({ requestId: 'site:underlay', key: 'fond', cells: fond(a, cibles.fond.colonnes, cibles.fond.rangees, t, 'ciel') })
    if (cibles.bande) void $.ui.blit({ requestId: cibles.bande.requestId, key: 'paysage', cells: fond(a, cibles.bande.colonnes, cibles.bande.rangees, t, 'bande', cibles.fond?.rangees ?? cibles.bande.ecran) })
    if (cibles.scene) void $.ui.blit({ requestId: cibles.scene.requestId, key: 'scene', cells: image(a, cibles.scene.colonnes, RANGEES, (t * 4) / 3) })
  })
}

async function lireMeteo($: EngineInterface) {
  const ville = reglages.ville
  try {
    const geo = JSON.parse((await $.http.fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(ville)}&count=1&language=fr&format=json`)).text) as {
      results?: { latitude?: unknown; longitude?: unknown; name?: unknown }[]
    }
    const lieu = geo.results?.[0]
    if (typeof lieu?.latitude !== 'number' || typeof lieu.longitude !== 'number') {
      meteo = { erreur: `ville « ${ville} » introuvable` }

      return
    }
    // Coordonnées de la ville arrondies : on n'envoie jamais de position précise.
    const lat = lieu.latitude.toFixed(1)
    const lon = lieu.longitude.toFixed(1)
    const prevision = JSON.parse((await $.http.fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=weather_code,wind_speed_10m`)).text) as {
      current?: { weather_code?: unknown; wind_speed_10m?: unknown }
    }
    const code = prevision.current?.weather_code
    const vent = prevision.current?.wind_speed_10m
    if (typeof code !== 'number') {
      meteo = { erreur: 'réponse météo illisible' }

      return
    }
    meteo = { temps: tempsDuCode(code), vent: typeof vent === 'number' ? Math.min(vent, 80) : 0, lieu: String(lieu.name ?? ville) }
    sale = true
  } catch (err) {
    meteo = { erreur: `météo indisponible (${err instanceof Error ? err.message : 'erreur réseau'})` }
  }
}

async function ouvrirBarre($: EngineInterface, dossier: string) {
  const env = await $.process.hookEnv()
  const maison = await $.env.get('HOME')
  if (!maison || !env.CLAUDE_PID || !env.CLAUDE_PLUGIN_ROOT) return
  barre = { fichier: `${maison}/.claude/barre-claude/${env.CLAUDE_PID}.json`, dossier }
  await $.fs.write(barre.fichier, JSON.stringify({ etat: 'idle', dossier }))
  // La première fois, compile l'app (quelques secondes) : on n'attend pas.
  void $.process.run(['/bin/sh', `${env.CLAUDE_PLUGIN_ROOT}/barre/lance.sh`], { env, timeoutMs: 180_000 }).catch(() => undefined)
}

async function reglerFond($: EngineInterface) {
  if (reglages.fond === 'clair' || reglages.fond === 'sombre') clair = reglages.fond === 'clair'
  else {
    const theme = (await $.config.list()).find(row => row.key === 'theme')?.value
    clair = typeof theme === 'string' && theme.includes('light')
  }
  regleFond(clair)
  sale = true
}

export const register: Register = (on, options) => {
  reglages.sud = options.hemisphere === 'sud'
  reglages.anime = options.animations !== false
  reglages.ville = typeof options.ville === 'string' ? options.ville.trim() : ''
  reglages.avecMeteo = options.meteo === true && reglages.ville !== ''
  reglages.fond = typeof options.fond === 'string' ? options.fond : 'auto'
  reglages.barre = options.barre !== false

  on('session.start', async ($, e, next) => {
    sansCouleur = ((await $.env.get('NO_COLOR')) ?? '') !== ''
    await reglerFond($).catch(() => undefined)
    await $.command.register({ name: 'saison', description: 'Thème de saison : état, aperçu d’une saison, d’un moment, d’une météo ou d’une fête', argumentHint: '[saison | moment | météo | fête | auto]' })
    if (reglages.avecMeteo) {
      void lireMeteo($)
      $.clock.every(METEO_MS, () => void lireMeteo($))
    }
    if (reglages.barre && e.isInteractive && (await $.session.machine()).sysname === 'Darwin') await ouvrirBarre($, e.cwd).catch(() => undefined)

    return next(e)
  })

  // Le thème de Claude Code passe en clair ou en sombre : le décor suit.
  on('config.set', { key: 'theme' }, async ($, e, next) => {
    const r = await next(e)
    await reglerFond($).catch(() => undefined)

    return r
  }).catch(($, e, next) => next(e)) // observe seulement : ne refuse jamais un réglage

  // L'icône de la barre de menus suit l'état de la session : busy (travaille), waiting (t'attend), idle (prêt).
  on('session.state', async ($, e, next) => {
    if (barre) await $.fs.write(barre.fichier, JSON.stringify({ etat: e.status, dossier: barre.dossier })).catch(() => undefined)

    return next(e)
  })
  on('session.end', async ($, e, next) => {
    // Mod désactivé : l'icône part. Fin de Claude : l'app voit le pid disparaître et retire l'icône seule.
    if (barre && e.reason === 'unload') await $.fs.remove(barre.fichier).catch(() => undefined)

    return next(e)
  })

  // Ce que fait Claude, pour que le décor réagisse.
  on('turn.start', async ($, e, next) => {
    if (e.agentId === undefined) {
      enCours = true
      signaler('reflexion', await $.clock.now())
    }

    return next(e)
  })
  on('tool.call', async ($, e, next) => {
    outils++
    signaler('outil', await $.clock.now())
    let r
    try {
      r = await next(e)
    } finally {
      outils--
    }
    signaler((r as { isError?: boolean }).isError === true ? 'erreur' : outils > 0 ? 'outil' : 'reflexion', await $.clock.now())

    return r
  }).catch(($, e, next) => next(e)) // observe seulement : un échec ici laisse l'outil tourner, une seule fois
  on('turn.complete', async ($, e, next) => {
    if (e.agentId === undefined) {
      enCours = false
      signaler(e.reason === 'answer' ? 'fini' : e.reason === 'aborted' ? 'repos' : 'erreur', await $.clock.now())
    }

    return next(e)
  })

  on('command.run', { command: 'saison' }, async ($, e) => {
    const mot = sansAccent(e.args)
    const ms = await $.clock.now()
    if (mot === 'auto') force = {}
    else if (mot in SAISONS) force.cle = mot as CleSaison
    else if (mot in MOMENTS) force.moment = mot as keyof typeof MOMENTS
    else if ((TEMPS as readonly string[]).includes(mot)) force.temps = mot as Temps
    else if ((EVENEMENTS as readonly string[]).includes(mot)) force.evenement = mot as Evenement
    else if ((ACTIVITES as readonly string[]).includes(mot)) signaler(mot as Activite, ms)
    else if (mot !== '') return { text: `Je ne connais pas « ${e.args.trim()} ».\n${AIDE}` }
    sale = true

    const s = saisonDu(new Date(ms), reglages.sud)
    const a = ambianceA(ms)
    const moment = a.jour > 0.9 ? 'jour' : a.jour < 0.1 ? 'nuit' : a.course < 0.5 ? 'aube' : 'crépuscule'
    const forces = Object.entries(force).map(([k, v]) => `${k} = ${v}`)
    const ciel = meteo === null ? (reglages.avecMeteo ? 'en cours de lecture' : 'désactivée (réglage « meteo » dans /config)') : 'erreur' in meteo ? meteo.erreur : `${meteo.temps}, vent ${Math.round(meteo.vent)} km/h (${meteo.lieu})`

    return {
      text: [
        `${SAISONS[a.cle].emoji} ${SAISONS[a.cle].nom}${force.cle ? ' (forcée)' : ''} · hémisphère ${reglages.sud ? 'sud' : 'nord'}`,
        `Saison réelle : ${s.nom.toLowerCase()} jusqu'au ${date(s.fin)}`,
        `Moment : ${moment} · Fête : ${a.evenement ?? 'aucune'} · Météo : ${ciel}`,
        `Fond : ${clair ? 'clair' : 'sombre'} · Animations : ${sansCouleur ? 'coupées (NO_COLOR)' : reglages.anime ? 'oui' : 'image fixe'}`,
        forces.length > 0 ? `Forcé : ${forces.join(', ')} (/saison auto pour revenir)` : '',
        '',
        AIDE,
      ].filter((l, i) => l !== '' || i === 5).join('\n'),
    }
  })

  // Mode plein écran (/tui) : derrière le texte, seulement le ciel (points d'un pixel : étoiles, neige, feuilles).
  // Le terminal ne les montre que dans les cases vides, et rien de plein ne laisse de case noire autour d'une lettre.
  on('ui.render', { component: 'Underlay' }, async ($, e, next) => {
    if (e.surface !== 'terminal' || e.plugin !== NOM || sansCouleur) {
      return next(e)
    }
    const colonnes = Math.min(e.props.columns, 512)
    const rangees = Math.min(e.props.rows, 256)
    cibles.fond = { colonnes, rangees }
    demarrer($)
    const { Raster } = $.ui.resolve(e)

    return <Raster key="fond" columns={colonnes} rows={rangees} cells={fond(ambianceA(await $.clock.now()), colonnes, rangees, t, 'ciel')} />
  })

  // En haut de l'écran, au-dessus du logo : la scène animée, loin de la zone de saisie.
  on('ui.render', { component: 'Welcome' }, async ($, e, next) => {
    if (e.surface !== 'terminal') {
      return next(e)
    }
    const ms = await $.clock.now()
    const a = ambianceA(ms)
    const s = saisonDu(new Date(ms), reglages.sud)
    const saison = SAISONS[a.cle]
    const { Box, Text, Raster } = $.ui.resolve(e)
    const colonnes = Math.max(20, Math.min(e.viewport?.columns ?? 80, 120))
    // En plein écran, le décor de fond prend le relais : on garde juste le logo et le message.
    const avecScene = e.viewport?.isFullscreen !== true && !sansCouleur

    if (e.props.isLive && avecScene) {
      cibles.scene = { requestId: e.requestId, colonnes }
      demarrer($)
    }
    const reste = force.cle ? '' : s.jours <= 1 ? ` Dernier jour de ${saison.nom.toLowerCase()}.` : ` Encore ${s.jours} jours de ${saison.nom.toLowerCase()}.`

    return (
      <Box flexDirection="column">
        {avecScene ? <Raster key="scene" columns={colonnes} rows={RANGEES} cells={image(a, colonnes, RANGEES, t)} /> : null}
        {await next(e)}
        <Text bold color={sansCouleur ? undefined : saison.couleurs[0]}>
          {saison.emoji} {saison.voeu} !{reste}
          {a.evenement ? ` ${MESSAGES[a.evenement]}` : ''}
        </Text>
      </Box>
    )
  })

  // La barre de saisie, plus courte : la case posée à sa droite lui prend ses colonnes. Le coin arrondi flotte
  // d'une colonne vers la gauche pour rejoindre ses traits, et les raccourcis suivent, hors de la barre.
  // Claude Code ne laisse flotter qu'à `floatColumns` du bord droit : c'est ce qui fixe la longueur gagnée.
  on('ui.render', { component: 'BesidePrompt' }, ($, e, next) => {
    const largeur = e.props.floatColumns - 1
    // La case couvre la barre, la ligne d'aide et les rangées dessous (le paysage en plein écran) ; les raccourcis restent en haut.
    const dessous = avecBande(e) ? BANDE : SOUS_LA_BARRE
    if (e.surface !== 'terminal' || e.plugin !== NOM || largeur < RACCOURCIS.length + 4 || e.props.maxColumns < largeur) {
      return next(e)
    }
    const { Box, Text } = $.ui.resolve(e)

    return (
      <Box width={largeur} height={4 + dessous}>
        <Box position="absolute" left={-1} bottom={1 + dessous} width={RACCOURCIS.length + 5} flexDirection="column">
          <Text color="promptBorder">─╮</Text>
          <Text>
            <Text color="promptBorder"> │</Text>
            <Text color={clair ? '#4a5170' : '#c8cde8'}>  {RACCOURCIS}</Text>
          </Text>
          <Text color="promptBorder">─╯</Text>
        </Box>
      </Box>
    )
  })

  // Sous la ligne d'aide : en plein écran, le paysage (chalet, sapin, montagne, fumée, bûcheron, fêtes) dans sa
  // propre bande, où aucun texte ne passe ; ailleurs, des rangées vides qui remontent la barre.
  on('ui.render', { component: 'PromptHint' }, async ($, e, next) => {
    if (e.surface !== 'terminal') {
      return next(e)
    }
    const { Box, Text, Raster } = $.ui.resolve(e)
    if (avecBande(e)) {
      // La bande commence après le retrait de la ligne d'aide : elle s'arrête au bord droit, alignée sur le ciel.
      const colonnes = Math.min(e.viewport?.columns ?? 80, 512) - RETRAIT
      // La hauteur de l'écran vue par l'Underlay est à jour même quand seule la hauteur change ; viewport.rows non.
      const ecran = cibles.fond?.rangees ?? Math.min(e.viewport?.rows ?? 0, 256)
      cibles.bande = { requestId: e.requestId, colonnes, rangees: BANDE, ecran }
      demarrer($)

      return (
        <Box flexDirection="column">
          {await next(e)}
          <Raster key="paysage" columns={colonnes} rows={BANDE} cells={fond(ambianceA(await $.clock.now()), colonnes, BANDE, t, 'bande', ecran)} />
        </Box>
      )
    }

    return (
      <Box flexDirection="column">
        {await next(e)}
        {Array.from({ length: SOUS_LA_BARRE }, (_, i) => <Text key={String(i)}> </Text>)}
      </Box>
    )
  })

  // Marge droite plutôt qu'une largeur fixe, que Claude Code refuse autour de ses rangées ; redessinées à chaque
  // redimensionnement, elles reprennent toute la largeur dès que la colonne de la fumée disparaît.
  on('ui.render', { component: CONVERSATION }, async ($, e, next) => {
    const droite = e.surface === 'terminal' ? marge(e) : 0
    if (droite === 0) return next(e)
    const { Box } = $.ui.resolve(e)

    return <Box paddingRight={droite}>{await next(e)}</Box>
  })

  // La barre de saisie est la même toute l'année : un texte d'invite neutre, sans décor de saison autour.
  on('ui.render', { component: 'Placeholder' }, ($, e, next) => next({ ...e, props: { ...e.props, text: 'Écris ton message…' } }))
}
