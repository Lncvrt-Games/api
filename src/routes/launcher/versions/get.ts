import { defineRoute } from '../../../lib/route'
import { Game, LauncherVersion, PlatformError } from '../../../lib/schemas'
import { t } from 'elysia'
import { gamesDb } from '../../../lib/db'
import { games, launcherVersionManifest } from '../../../lib/tables'
import { asc, desc, eq } from 'drizzle-orm'

export const route = defineRoute(
  'get',
  '/versions',
  {
    detail: { description: 'The endpoint for getting the launcher manifest.' },
    headers: t.Object({ clientplatform: t.Optional(t.String()) }),
    response: {
      200: t.Object({
        versions: t.Array(LauncherVersion),
        games: t.Array(Game)
      }),
      400: PlatformError
    }
  },
  async ({ headers, set }) => {
    const clientPlatform =
      typeof headers.clientplatform === 'string'
        ? headers.clientplatform
        : undefined
    const platform = clientPlatform?.split('-')[0]
    const arch = clientPlatform?.split('-')[1]

    let showAll = false
    if (!platform || !arch) showAll = true

    let platformsToShow: string[] | null = null
    if (!showAll) {
      if (platform == 'windows') {
        if (arch == 'x86') platformsToShow = ['windows-x86']
        else if (arch == 'x86_64' || arch == 'x64')
          platformsToShow = ['windows-x64', 'windows-x86']
        else if (arch == 'aarch64' || arch == 'arm64')
          platformsToShow = ['windows-arm64']
        else {
          set.status = 400
          return {
            message: 'Unsupported architecture for Windows',
            versions: null,
            games: null
          }
        }
      } else if (platform == 'linux') {
        if (arch == 'x86') platformsToShow = ['linux-x86']
        else if (arch == 'x86_64' || arch == 'x64')
          platformsToShow = [
            'linux-x64',
            'linux-x86',
            'windows-x64',
            'windows-x86'
          ]
        else if (arch == 'aarch64' || arch == 'arm64')
          platformsToShow = ['linux-arm64']
        else {
          set.status = 400
          return {
            message: 'Unsupported architecture for Linux',
            versions: null,
            games: null
          }
        }
      } else if (platform == 'macos') {
        if (arch == 'x86_64' || arch == 'x64')
          platformsToShow = ['macos-x64', 'macos-universal']
        else if (arch == 'aarch64' || arch == 'arm64')
          platformsToShow = ['macos-arm64', 'macos-universal', 'macos-x64']
        else {
          set.status = 400
          return {
            message: 'Unsupported architecture for macOS',
            versions: null,
            games: null
          }
        }
      } else if (platform == 'android') platformsToShow = ['android']
      else if (platform == 'ios') platformsToShow = ['ios']
      else {
        set.status = 400
        return { message: 'Unsupported platform', versions: null, games: null }
      }
    }

    const versionsRaw = await gamesDb
      .select({
        id: launcherVersionManifest.id,
        displayName: launcherVersionManifest.displayName,
        releaseDate: launcherVersionManifest.releaseDate,
        game: launcherVersionManifest.game,
        versionName: launcherVersionManifest.versionName,
        downloads: launcherVersionManifest.downloads,
        subfolders: launcherVersionManifest.subfolders,
        executables: launcherVersionManifest.executables,
        modSupportDownloads: launcherVersionManifest.modSupportDownloads,
        place: launcherVersionManifest.place,
        changelog: launcherVersionManifest.changelog,
        category: launcherVersionManifest.category,
        lastRevision: launcherVersionManifest.lastRevision
      })
      .from(launcherVersionManifest)
      .where(eq(launcherVersionManifest.hidden, false))
      .orderBy(
        asc(launcherVersionManifest.game),
        desc(launcherVersionManifest.place)
      )
      .execute()

    const versions = versionsRaw
      .map(v => {
        const downloads: Record<string, number> = JSON.parse(v.downloads)
        const subfolders: Record<string, number> | undefined = v.subfolders
          ? JSON.parse(v.subfolders) ?? undefined
          : undefined
        const executables: (string | null)[] = JSON.parse(v.executables)
        const modSupportDownload: Record<string, number> = JSON.parse(
          v.modSupportDownloads
        )

        let download: string | undefined = undefined
        let subfolder: string | undefined = undefined
        let executable: string | null | undefined = undefined

        if (platformsToShow) {
          const downloadKeys = Object.keys(downloads)
          for (const key of platformsToShow) {
            if (key in downloads) {
              download = key
              const idx = downloadKeys.indexOf(key)
              executable = executables[idx] ?? null
              break
            }
          }

          if (subfolders) {
            for (const key of platformsToShow) {
              if (Object.prototype.hasOwnProperty.call(subfolders, key)) {
                subfolder = key
                break
              }
            }
          }
        }

        const { versionName, ...rest } = v
        return {
          ...rest,
          executables: platformsToShow ? undefined : executables,
          executable: platformsToShow ? executable : undefined,
          downloads: platformsToShow ? undefined : downloads,
          subfolders: platformsToShow ? undefined : subfolders,
          modSupportDownloads: platformsToShow ? undefined : modSupportDownload,
          download: platformsToShow
            ? download
              ? downloads[download]
              : undefined
            : undefined,
          subfolder:
            platformsToShow && subfolder && subfolders
              ? subfolders[subfolder]
              : undefined,
          modSupportDownload: platformsToShow
            ? download
              ? modSupportDownload[download]
              : undefined
            : undefined,
          wine:
            platformsToShow &&
            platform == 'linux' &&
            download?.startsWith('windows')
              ? true
              : undefined
        }
      })
      .filter(v => {
        if (!platformsToShow) return true
        return v.download !== undefined
      })

    const gamesListRaw = await gamesDb.select().from(games).execute()
    const gamesList = gamesListRaw.map(v => ({
      ...v,
      categoryNames: JSON.parse(v.categoryNames)
    }))

    return { versions, games: gamesList }
  }
)
