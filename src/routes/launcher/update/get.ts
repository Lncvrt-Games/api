import { defineRoute } from '../../../lib/route'
import { UpdaterManifest as UpdaterManifestSchema } from '../../../lib/schemas'
import { t } from 'elysia'
import axios from 'axios'

interface GitHubAsset {
  id: number
  name: string
  browser_download_url: string
}

interface GitHubRelease {
  tag_name: string
  assets: GitHubAsset[]
}

interface PlatformEntry {
  url?: string
  signature?: string
}

interface UpdaterManifest {
  version: string
  notes?: string
  pub_date?: string
  platforms?: Record<string, PlatformEntry>
}

const GITHUB_ASSET_RE =
  /^https:\/\/api\.github\.com\/repos\/([^/]+)\/([^/]+)\/releases\/assets\/(\d+)$/

let cachedManifest: {
  key: string
  expiresAt: number
  data: UpdaterManifest
} | null = null

function parseSemver (version: string): [number, number, number] {
  const cleaned = version.trim().replace(/^v/i, '').split('-')[0]
  const parts = cleaned.split('.').map(n => Number.parseInt(n, 10) || 0)
  return [parts[0] ?? 0, parts[1] ?? 0, parts[2] ?? 0]
}

function compareSemver (a: string, b: string): number {
  const pa = parseSemver(a)
  const pb = parseSemver(b)
  for (let i = 0; i < 3; i++) {
    if (pa[i] !== pb[i]) return pa[i] - pb[i]
  }
  return 0
}

function normalizePlatformsForRequest (
  platforms: Record<string, PlatformEntry>,
  target?: string,
  arch?: string,
  currentVersion?: string
): Record<string, PlatformEntry> {
  const normalized: Record<string, PlatformEntry> = { ...platforms }

  for (const [key, entry] of Object.entries(platforms)) {
    const darwinMatch = key.match(/^darwin-(.+?)(-app)?$/)
    if (darwinMatch) {
      const aliasKey = `macos-${darwinMatch[1]}`
      if (!normalized[aliasKey]) {
        normalized[aliasKey] = entry
      }
    }
  }

  const isV110OrNewer =
    currentVersion !== undefined && compareSemver(currentVersion, '1.10.0') >= 0

  if (isV110OrNewer && target && !target.includes('-') && arch) {
    const osKey = target === 'darwin' ? 'macos' : target
    const combined = `${osKey}-${arch}`
    const source =
      normalized[combined] ??
      normalized[`${target}-${arch}`] ??
      normalized[`${target}-${arch}-app`]
    if (source) {
      normalized[combined] = source
    }
  }

  return normalized
}

export const route = defineRoute(
  'get',
  '/update',
  {
    detail: {
      description: "The endpoint for getting the launcher's update data."
    },
    query: t.Object({
      target: t.Optional(t.String()),
      arch: t.Optional(t.String()),
      currentVersion: t.Optional(t.String())
    }),
    response: { 200: UpdaterManifestSchema }
  },
  async ({ query }) => {
    const target = query.target
    const arch = query.arch
    const currentVersion = query.currentVersion

    const cacheKey = `${target ?? ''}|${arch ?? ''}|${currentVersion ?? ''}`
    const now = Date.now()
    if (
      cachedManifest &&
      cachedManifest.key === cacheKey &&
      cachedManifest.expiresAt > now
    ) {
      return cachedManifest.data
    }

    const latestJsonRes = await axios.get<UpdaterManifest>(
      'https://github.com/Lncvrt-Games/launcher/releases/latest/download/latest.json'
    )
    const updateData: UpdaterManifest = structuredClone(latestJsonRes.data)

    const releaseRes = await axios.get<GitHubRelease>(
      'https://api.github.com/repos/Lncvrt-Games/launcher/releases/latest'
    )

    const assetById = new Map<string, string>()
    const assetByName = new Map<string, string>()
    for (const asset of releaseRes.data?.assets ?? []) {
      assetById.set(String(asset.id), asset.browser_download_url)
      assetByName.set(asset.name, asset.browser_download_url)
    }

    if (updateData?.platforms && typeof updateData.platforms === 'object') {
      for (const platform of Object.values(updateData.platforms)) {
        if (!platform?.url) continue

        const match = platform.url.match(GITHUB_ASSET_RE)
        if (match) {
          const mapped = assetById.get(match[3])
          if (mapped) {
            platform.url = mapped
            continue
          }
        }

        const filename = platform.url.split('/').pop()
        if (filename) {
          const mapped = assetByName.get(filename)
          if (mapped) {
            platform.url = mapped
          }
        }
      }

      updateData.platforms = normalizePlatformsForRequest(
        updateData.platforms,
        target,
        arch,
        currentVersion
      )
    }

    cachedManifest = {
      key: cacheKey,
      expiresAt: now + 60_000,
      data: updateData
    }

    return updateData
  }
)
