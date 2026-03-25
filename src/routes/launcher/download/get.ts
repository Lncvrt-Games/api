import { Context } from 'elysia'
import { cdnFiles, launcherVersionManifest, mods } from '../../../lib/tables'
import { getDatabaseConnection, jsonResponse } from '../../../lib/util'
import { eq, sql } from 'drizzle-orm'

export const handler = async (context: Context) => {
  const dbResult = getDatabaseConnection(0)
  if (!dbResult) return jsonResponse({ success: false, data: null }, 400)
  const { connection, db } = dbResult

  const versionId = context.query.versionId
  const modId = context.query.modId
  const downloadId = Number(context.query.downloadId)

  const result = await db
    .select({ path: cdnFiles.path, hash: cdnFiles.hash })
    .from(cdnFiles)
    .where(eq(cdnFiles.id, downloadId))
    .execute()

  if (result.length != 1)
    return jsonResponse({ success: false, data: null }, 400)

  if (versionId)
    await db
      .update(launcherVersionManifest)
      .set({
        downloads: sql`${launcherVersionManifest.downloads} + 1`
      })
      .where(eq(launcherVersionManifest.id, versionId))

  if (modId)
    await db
      .update(mods)
      .set({
        downloadCount: sql`${mods.downloadCount} + 1`
      })
      .where(eq(mods.id, Number(modId)))

  connection.end()

  return jsonResponse({
    success: true,
    data: {
      url: 'https://games-r2.lncvrt.xyz/' + result[0].path,
      hash: result[0].hash
    }
  })
}
