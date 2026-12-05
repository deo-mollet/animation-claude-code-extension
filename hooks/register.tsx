import type { EngineInterface, Register, Timer } from 'claude-code'

import { image } from './scene'
import { saisonDu, sgr } from './saison'

const maintenant = async ($: EngineInterface) => saisonDu(new Date(await $.clock.now()))

const RANGEES = 8 // 16 pixels de haut
const IMAGE_MS = 150

export const register: Register = on => {
  let taille = { colonnes: 0, cle: 'automne' as ReturnType<typeof saisonDu>['cle'] }
  let minuterie: Timer | undefined
  let t = 0

  // En haut de l'écran, au-dessus du logo : la scène animée, loin de la zone de saisie.
  on('ui.render', { component: 'Welcome' }, async ($, e, next) => {
    if (e.surface !== 'terminal') {
      return next(e)
    }
    const s = await maintenant($)
    const { Box, Text, Raster } = $.ui.resolve(e)
    const colonnes = Math.max(20, Math.min(e.viewport?.columns ?? 80, 120))

    if (e.props.isLive) {
      taille = { colonnes, cle: s.cle }
      // Une seule minuterie ; un blit refusé (en-tête hors écran) ne coûte rien.
      minuterie ??= $.clock.every(IMAGE_MS, () => {
        t += 1
        void $.ui.blit({ requestId: e.requestId, key: 'scene', cells: image(taille.cle, taille.colonnes, RANGEES, t) })
      })
    }

    return (
      <Box flexDirection="column">
        <Raster key="scene" columns={colonnes} rows={RANGEES} cells={image(s.cle, colonnes, RANGEES, t)} />
        {await next(e)}
        <Text bold color={s.couleurs[0]}>
          {s.emoji} {s.voeu} ! Encore {s.jours} jours de {s.nom.toLowerCase()}.
        </Text>
      </Box>
    )
  })

  on('ui.render', { component: 'Placeholder' }, async ($, e, next) =>
    next({ ...e, props: { ...e.props, text: (await maintenant($)).invite } }),
  )

  on('ui.render', { component: 'Spinner' }, async ($, e, next) =>
    next({ ...e, props: { ...e.props, suffix: `${e.props.suffix} ${(await maintenant($)).emoji}` } }),
  )

  on('ui.render', { component: 'StatusLine' }, async ($, e, next) => {
    if (e.props.maxRows === 0) {
      return next(e)
    }
    const s = await maintenant($)
    const etiquette = sgr(s.couleurs[0], `${s.emoji} ${s.nom}`) + sgr(s.couleurs[2], ` · J-${s.jours}`)
    const text = e.props.text ? `${etiquette}  ${e.props.text}` : etiquette

    return next({ ...e, props: { ...e.props, text } })
  })
}
