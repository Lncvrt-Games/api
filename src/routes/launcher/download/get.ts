import { Context } from 'elysia'
import { files, launcherVersionManifest, mods } from '../../../lib/tables'
import {
  getDatabaseConnection,
  jsonResponse,
  permRedirect
} from '../../../lib/util'
import { eq, sql } from 'drizzle-orm'
import path from 'node:path'
import { lte, valid } from 'semver-ts'

export const handler = async (context: Context) => {
  const dbResult = getDatabaseConnection(0)
  if (!dbResult) return jsonResponse({ success: false, data: null }, 400)
  const { connection, db } = dbResult

  const requester =
    typeof context.headers.requester === 'string'
      ? context.headers.requester
      : undefined
  const clientVersion =
    typeof context.headers.clientversion === 'string'
      ? context.headers.clientversion
      : undefined

  const versionId = context.query.versionId
  const modId = context.query.modId
  const downloadId = context.query.downloadId
    ? Number(context.query.downloadId)
    : undefined
  const downloadPath = context.query.downloadPath

  if (!downloadId && !downloadPath) {
    connection.end()
    return jsonResponse(
      {
        success: false,
        data: null,
        message: 'Must provide a downloadId or downloadPath.'
      },
      400
    )
  }

  const result = await db
    .select({ path: files.path, hash: files.hash, host: files.host })
    .from(files)
    .where(eq(downloadId ? files.id : files.path, downloadId ?? downloadPath))
    .execute()

  if (result.length != 1) {
    connection.end()
    return jsonResponse(
      {
        success: false,
        data: null,
        message: 'Failed to find file based on ' + (downloadId ? 'ID' : 'Path')
      },
      400
    )
  }

  if (versionId)
    await db
      .update(launcherVersionManifest)
      .set({ downloadCount: sql`${launcherVersionManifest.downloadCount} + 1` })
      .where(eq(launcherVersionManifest.id, versionId))

  if (modId)
    await db
      .update(mods)
      .set({ downloadCount: sql`${mods.downloadCount} + 1` })
      .where(eq(mods.id, Number(modId)))

  connection.end()

  const url =
    result[0].host == 1
      ? 'https://github.com/' + result[0].path
      : `https://github.com/Lncvrt/lncvrt-games-artifacts/releases/download/${
          result[0].hash.split(':')[1]
        }/${path.basename(result[0].path.replace(' ', '.'))}`
  if (context.query.redirect) {
    return permRedirect(url)
  } else {
    return jsonResponse({
      success: true,
      data: {
        url,
        hash:
          requester == 'LncvrtGamesLauncherClient' &&
          clientVersion !== undefined &&
          valid(clientVersion) !== null &&
          lte(clientVersion, '1.10.1')
            ? result[0].hash.split(':')[1]
            : result[0].hash,
        fileName: path.basename(result[0].path)
      },
      message: null
    })
  }
}
