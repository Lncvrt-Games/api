import { defineRoute } from '../../../lib/route'
import { Failure, Success } from '../../../lib/schemas'
import { t } from 'elysia'

const USER_AGENT =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36'

const Song = t.Object({
  id: t.Number(),
  name: t.String(),
  authorId: t.Number(),
  authorName: t.String(),
  sizeMb: t.Number(),
  downloadUrl: t.String()
})

type Song = typeof Song.static

class UpstreamError extends Error {}

async function fetchSizeMb (url: string): Promise<number | null> {
  const res = await fetch(url, {
    method: 'HEAD',
    headers: { 'User-Agent': USER_AGENT },
    signal: AbortSignal.timeout(5000)
  })
  if (!res.ok) return null

  const bytes = Number(res.headers.get('content-length'))
  if (!Number.isFinite(bytes) || bytes <= 0) return null

  return Math.round((bytes / (1024 * 1024)) * 100) / 100
}

async function fetchFromNewgrounds (songId: number): Promise<Song | null> {
  const res = await fetch(`https://www.newgrounds.com/audio/listen/${songId}`, {
    headers: {
      'User-Agent': USER_AGENT,
      Accept: 'text/html,application/xhtml+xml'
    },
    signal: AbortSignal.timeout(5000)
  })
  if (!res.ok) throw new UpstreamError(`Newgrounds returned HTTP ${res.status}`)

  const html = await res.text()

  const audioMatch = html.match(
    /https:\\?\/\\?\/audio\.ngfiles\.com\\?\/[^"'\s<>]+?\.mp3[^"'\s<>]*/
  )
  if (!audioMatch) return null
  const downloadUrl = audioMatch[0].replace(/\\\//g, '/')

  const authorBlock = html.match(
    /data-authorlinks="(\d+)"([\s\S]*?)<h4[^>]*>\s*<a[^>]*>([^<]+)<\/a>/
  )
  const titleMatch = html.match(/<title>([^<]+)<\/title>/)

  const sizeMb = await fetchSizeMb(downloadUrl)
  if (sizeMb === null) return null

  return {
    id: songId,
    name: titleMatch?.[1]?.trim() ?? '',
    authorId: authorBlock ? Number(authorBlock[1]) : 0,
    authorName: authorBlock?.[3]?.trim() ?? '',
    sizeMb,
    downloadUrl
  }
}

export const route = defineRoute(
  'get',
  '/info/:id',
  {
    detail: { hide: true },
    params: t.Object({ id: t.Numeric({ minimum: 1 }) }),
    response: {
      200: Success(Song, t.Null()),
      400: Failure,
      404: Failure,
      502: Failure
    }
  },
  async ({ params, set }) => {
    let song: Song | null
    try {
      song = await fetchFromNewgrounds(params.id)
    } catch (err) {
      console.error(err)
      set.status = 502
      return {
        success: false as const,
        message: 'Failed to get the song from Newgrounds',
        data: null
      }
    }

    if (!song) {
      set.status = 404
      return { success: false as const, message: 'Song not found', data: null }
    }

    return { success: true as const, message: null, data: song }
  }
)
