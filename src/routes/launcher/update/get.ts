import { files, v2LauncherUpdates } from '../../../lib/tables'
import { desc, eq } from 'drizzle-orm'
import { getDatabaseConnection, jsonResponse } from '../../../lib/util'
import { Context } from 'elysia'

export const handler = async (context: Context) => {
  const dbResult = getDatabaseConnection(0)
  if (!dbResult) return
  const { connection, db } = dbResult

  const target = context.query.target
  const arch = context.query.arch
  // const currentVersion = context.query.currentVersion

  const versionsData = await db
    .select({
      version: v2LauncherUpdates.version,
      notes: v2LauncherUpdates.notes,
      releaseDate: v2LauncherUpdates.releaseDate,
      downloadData: v2LauncherUpdates.downloadData
    })
    .from(v2LauncherUpdates)
    .orderBy(desc(v2LauncherUpdates.id))
    .limit(1)
    .execute()

  if (versionsData.length != 1) return

  const downloadData = JSON.parse(versionsData[0].downloadData)[
    (target + '-' + arch)
      .replace('windows', 'win')
      .replace('darwin', 'macos')
      .replace('x86_64', 'x64')
      .replace('i686', 'x86')
      .replace('aarch64', 'arm64')
      .replace('armv7', 'arm32')
  ]

  if (!downloadData) return

  const fileInfo = await db
    .select({ path: files.path })
    .from(files)
    .where(eq(files.id, downloadData.download))

  if (fileInfo.length != 1) return

  console.log({
    version: versionsData[0].version,
    notes: versionsData[0].notes,
    pub_date: versionsData[0].releaseDate,
    url: 'https://games-r2.lncvrt.xyz/' + fileInfo[0].path,
    signature: downloadData.signature
  })

  connection.end()
  return jsonResponse({
    version: versionsData[0].version,
    notes: versionsData[0].notes,
    pub_date: versionsData[0].releaseDate,
    url: 'https://games-r2.lncvrt.xyz/' + fileInfo[0].path,
    signature: downloadData.signature
  })
}
