import type { EngineInterface, Register, Timer } from 'claude-code'

import { fond, MARGE_DROITE, SOUS_LA_BARRE } from './decor'
import { image } from './scene'
import { saisonDu } from './saison'

const maintenant = async ($: EngineInterface) => saisonDu(new Date(await $.clock.now()))

// De vrais raccourcis : ↑ rappelle le dernier message, Maj+Tab passe en mode plan, /config ouvre les réglages.
const RACCOURCIS = '↑ Re-ask · ⇧⇥ Plan · ⚙ /config'
const RANGEES = 8 // 16 pixels de haut
const IMAGE_MS = 80 // ~12 images par seconde ; le temps de la scène avance en continu

export const register: Register = on => {
  let taille = { colonnes: 0, cle: 'automne' as ReturnType<typeof saisonDu>['cle'] }
  let minuterie: Timer | undefined
  let t = 0
  let decor = { colonnes: 0, rangees: 0, cle: 'automne' as ReturnType<typeof saisonDu>['cle'] }
  let minuterieFond: Timer | undefined
  let tFond = 0

  // Mode plein écran (/tui) : le décor de saison derrière toute l'interface.
  // Le terminal ne le montre que dans les cases vides : jamais sur le texte ni la zone de saisie.
  on('ui.render', { component: 'Underlay' }, async ($, e, next) => {
    if (e.surface !== 'terminal' || e.plugin !== 'animation-claude-code-extension') {
      return next(e)
    }
    const s = await maintenant($)
    const colonnes = Math.min(e.props.columns, 512)
    const rangees = Math.min(e.props.rows, 256)
    decor = { colonnes, rangees, cle: s.cle }
    minuterieFond ??= $.clock.every(IMAGE_MS, () => {
      tFond += IMAGE_MS / 200
      void $.ui.blit({ requestId: 'site:underlay', key: 'fond', cells: fond(decor.cle, decor.colonnes, decor.rangees, tFond) })
    })
    const { Raster } = $.ui.resolve(e)

    return <Raster key="fond" columns={colonnes} rows={rangees} cells={fond(s.cle, colonnes, rangees, tFond)} />
  })

  // En haut de l'écran, au-dessus du logo : la scène animée, loin de la zone de saisie.
  on('ui.render', { component: 'Welcome' }, async ($, e, next) => {
    if (e.surface !== 'terminal') {
      return next(e)
    }
    const s = await maintenant($)
    const { Box, Text, Raster } = $.ui.resolve(e)
    const colonnes = Math.max(20, Math.min(e.viewport?.columns ?? 80, 120))

    // En plein écran, le décor de fond prend le relais : on garde juste le logo et le message.
    const pleinEcran = e.viewport?.isFullscreen === true

    if (e.props.isLive && !pleinEcran) {
      taille = { colonnes, cle: s.cle }
      // Une seule minuterie ; un blit refusé (en-tête hors écran) ne coûte rien.
      minuterie ??= $.clock.every(IMAGE_MS, () => {
        t += IMAGE_MS / 150
        void $.ui.blit({ requestId: e.requestId, key: 'scene', cells: image(taille.cle, taille.colonnes, RANGEES, t) })
      })
    }

    return (
      <Box flexDirection="column">
        {pleinEcran ? null : <Raster key="scene" columns={colonnes} rows={RANGEES} cells={image(s.cle, colonnes, RANGEES, t)} />}
        {await next(e)}
        <Text bold color={s.couleurs[0]}>
          {s.emoji} {s.voeu} ! Encore {s.jours} jours de {s.nom.toLowerCase()}.
        </Text>
      </Box>
    )
  })

  // Une marge de chaque côté des réponses seulement : le texte ne colle plus aux bords.
  on('ui.render', { component: 'AssistantMessage' }, async ($, e, next) => {
    if (e.surface !== 'terminal') {
      return next(e)
    }
    const { Box } = $.ui.resolve(e)

    return <Box paddingX={3}>{await next(e)}</Box>
  })

  // La barre de saisie comme sur la scène de référence : bout droit arrondi avec les raccourcis, puis une marge.
  // Posée à droite de la saisie, la case lui prend ses colonnes : la barre est plus courte. Même en toute saison.
  on('ui.render', { component: 'BesidePrompt' }, ($, e, next) => {
    const largeur = RACCOURCIS.length + 3 + MARGE_DROITE
    if (e.surface !== 'terminal' || e.plugin !== 'animation-claude-code-extension' || e.props.maxColumns < largeur || e.props.floatColumns < largeur + 1) {
      return next(e)
    }
    const { Box, Text } = $.ui.resolve(e)
    const trait = '─'.repeat(RACCOURCIS.length + 3) // + la colonne vide entre la saisie et la case

    // La case tient les rangées de la barre, de l'aide et du dessous ; le dessin flotte d'une colonne
    // vers la gauche pour rejoindre les traits de la saisie sans trou.
    return (
      <Box width={largeur} height={4 + SOUS_LA_BARRE}>
        <Box position="absolute" left={-1} bottom={1 + SOUS_LA_BARRE} width={RACCOURCIS.length + 4} flexDirection="column">
          <Text color="promptBorder">{trait}╮</Text>
          <Text>
            <Text color="#c8cde8">  {RACCOURCIS} </Text>
            <Text color="promptBorder">│</Text>
          </Text>
          <Text color="promptBorder">{trait}╯</Text>
        </Box>
      </Box>
    )
  })

  // Des rangées vides sous la ligne d'aide remontent la barre ; le décor y met du sol.
  on('ui.render', { component: 'PromptHint' }, async ($, e, next) => {
    if (e.surface !== 'terminal') {
      return next(e)
    }
    const { Box, Text } = $.ui.resolve(e)

    return (
      <Box flexDirection="column">
        {await next(e)}
        {Array.from({ length: SOUS_LA_BARRE }, (_, i) => <Text key={String(i)}> </Text>)}
      </Box>
    )
  })

  // La barre de saisie est la même toute l'année : un texte d'invite neutre, sans décor de saison autour.
  on('ui.render', { component: 'Placeholder' }, ($, e, next) => next({ ...e, props: { ...e.props, text: 'Type your message...' } }))
}
