import { defineRoute } from '../../../lib/route'
import { Png } from '../../../lib/schemas'
import { t } from 'elysia'
import sharp from 'sharp'
import fs from 'fs'

const parseIntParam = (value: string): number | null => {
  const parsed = Number(value)
  if (isNaN(parsed)) return null
  return parsed
}

const clamp = (n: number): number => Math.max(0, Math.min(255, n))

const recolor = async (imgBuffer: Buffer, color: number[]): Promise<Buffer> => {
  const [r, g, b] = color

  const image = sharp(imgBuffer)

  const raw = await image
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })

  const pixels = raw.data
  const { width: w, height: h } = raw.info

  for (let i = 0; i < pixels.length; i += 4) {
    pixels[i] = Math.round((pixels[i] / 255) * r)
    pixels[i + 1] = Math.round((pixels[i + 1] / 255) * g)
    pixels[i + 2] = Math.round((pixels[i + 2] / 255) * b)
  }

  return sharp(pixels, {
    raw: { width: w, height: h!, channels: 4 }
  })
    .png()
    .toBuffer()
}

export const route = defineRoute(
  'get',
  '/render-icon',
  {
    detail: {
      description: 'The endpoint for rendering icons like in-game.',
      tags: ['Berry Dash', 'Icons'],
      responses: Png('The rendered icon')
    },
    query: t.Object({
      icon: t.String(),
      overlay: t.String(),
      birdR: t.String(),
      birdG: t.String(),
      birdB: t.String(),
      overlayR: t.String(),
      overlayG: t.String(),
      overlayB: t.String()
    }),
    response: {
      200: t.String({ format: 'binary', description: 'The rendered icon' })
    }
  },
  async ({ query }) => {
    const icon = Math.max(-4, Math.min(8, parseIntParam(query.icon) ?? 1))
    const overlay = Math.max(0, Math.min(14, parseIntParam(query.overlay) ?? 0))
    const birdColor = [
      clamp(parseIntParam(query.birdR) ?? 255),
      clamp(parseIntParam(query.birdG) ?? 255),
      clamp(parseIntParam(query.birdB) ?? 255)
    ]
    const overlayColor = [
      clamp(parseIntParam(query.overlayR) ?? 255),
      clamp(parseIntParam(query.overlayG) ?? 255),
      clamp(parseIntParam(query.overlayB) ?? 255)
    ]

    const iconImg: Buffer = fs.readFileSync(
      `src/assets/berrydash/icons/bird_${icon}.png`
    )
    let overlayImg: Buffer | null = null
    if (overlay !== 0) {
      try {
        overlayImg = fs.readFileSync(
          `src/assets/berrydash/overlays/overlay_${overlay}.png`
        )
      } catch {}
    }

    let result = await recolor(iconImg, birdColor)

    if (overlayImg) {
      const recoloredOverlay = await recolor(overlayImg, overlayColor)

      result = await sharp(result)
        .composite([
          {
            input: recoloredOverlay,
            top: overlay == 8 ? 25 : 13,
            left: overlay == 8 ? 10 : 15,
            blend: 'over'
          }
        ])
        .png()
        .toBuffer()
    }

    return new Response(new Uint8Array(result), {
      headers: { 'Content-Type': 'image/png' }
    })
  }
)
