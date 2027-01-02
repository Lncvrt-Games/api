import { gamesDb } from '../../../lib/db'
import { files, launcherVersionManifest, mods } from '../../../lib/tables'
import { permRedirect } from '../../../lib/util'
import { defineRoute } from '../../../lib/route'
import { Download } from '../../../lib/schemas'
import { eq, sql } from 'drizzle-orm'
import path from 'node:path'
import { t } from 'elysia'

export const route = defineRoute(
  'get',
  '/download',
  {
    detail: {
      description:
        'The endpoint for getting download data\n\nMust have either `downloadId` or `downloadPath` provided.'
    },
    query: t.Object({
      versionId: t.Optional(t.String({ hide: true })),
      modId: t.Optional(t.String({ hide: true })),
      redirect: t.Optional(
        t.String({ description: 'If any value is set, it will redirect' })
      ),
      downloadId: t.Optional(t.String()),
      downloadPath: t.Optional(t.String())
    }),
    response: {
      200: t.Object({
        success: t.Literal(true),
        data: Download,
        message: t.Null()
      }),
      301: t.Null({
        description: 'Redirect to the file, if `redirect` is set'
      }),
      400: t.Object({
        success: t.Literal(false),
        data: t.Null(),
        message: t.String()
      })
    }
  },
  async ({ query, set }) => {
    const downloadId = query.downloadId ? Number(query.downloadId) : undefined
    const downloadPath = query.downloadPath

    if (!downloadId && !downloadPath) {
      set.status = 400
      return {
        success: false as const,
        data: null,
        message: 'Must provide a downloadId or downloadPath.'
      }
    }

    const result = await gamesDb
      .select()
      .from(files)
      .where(eq(downloadId ? files.id : files.path, downloadId ?? downloadPath))
      .execute()

    if (result.length != 1) {
      set.status = 400
      return {
        success: false as const,
        data: null,
        message: 'Failed to find file based on ' + (downloadId ? 'ID' : 'Path')
      }
    }

    if (query.versionId)
      await gamesDb
        .update(launcherVersionManifest)
        .set({
          downloadCount: sql`${launcherVersionManifest.downloadCount} + 1`
        })
        .where(eq(launcherVersionManifest.id, query.versionId))

    if (query.modId)
      await gamesDb
        .update(mods)
        .set({ downloadCount: sql`${mods.downloadCount} + 1` })
        .where(eq(mods.id, Number(query.modId)))

    const url =
      result[0].host == 1
        ? result[0].path
        : result[0].host == 2
        ? 'https://games-r2.lncvrt.xyz/' + result[0].path
        : `https://github.com/Lncvrt/lncvrt-games-artifacts/releases/download/${
            result[0].hash.split(':')[1]
          }/${path.basename(result[0].path.replaceAll(' ', '.'))}`

    if (query.redirect) return permRedirect(url)

    return {
      success: true as const,
      data: {
        id: result[0].id,
        url,
        fileName: path.basename(result[0].path),
        hash: result[0].hash,
        size: result[0].size,
        mimeType: result[0].mimeType
      },
      message: null
    }
  }
)
