import { t, TSchema } from 'elysia'

export const Nullable = <T extends TSchema>(schema: T) =>
  t.Union([schema, t.Null()])

export const Success = <T extends TSchema, M extends TSchema>(
  data: T,
  message: M
) => t.Object({ success: t.Literal(true), message, data })

export const Failure = t.Object({
  success: t.Literal(false),
  message: t.String(),
  data: t.Null()
})

export const MessageFailure = t.Object({
  success: t.Literal(false),
  message: t.String()
})

export const Done = t.Object({ success: t.Literal(true), message: t.Null() })

export const NewSession = Success(
  t.String({ description: 'The new session token' }),
  t.Null()
)

export const PlainText = (description: string) => t.String({ description })

export const Png = (description: string) => ({
  200: {
    description,
    content: {
      'image/png': {
        schema: { type: 'string' as const, format: 'binary' }
      }
    }
  }
})

export const SessionHeaders = t.Object({
  authorization: t.String({ description: 'This is your session token' })
})

const Color = t.Array(t.Number(), { description: 'RGB, 0-255' })
const FileIds = t.Record(t.String(), t.Number(), {
  description: 'Platform name to file ID'
})

export const Mod = t.Object({
  id: t.Number(),
  name: t.String(),
  description: Nullable(t.String()),
  creators: t.Array(t.String()),
  downloads: t.Number(),
  released: t.Number(),
  updated: t.Number(),
  latestVersion: t.String(),
  latestDownload: t.Number(),
  changelog: Nullable(t.String())
})

export const PlatformError = t.Object({
  message: t.String(),
  versions: t.Null(),
  games: t.Null()
})

export const LauncherVersion = t.Object({
  id: t.String(),
  displayName: t.String(),
  releaseDate: t.Number(),
  game: t.Number(),
  place: t.Number(),
  changelog: Nullable(t.String()),
  category: t.Number(),
  lastRevision: t.Number(),
  executables: t.Optional(t.Array(Nullable(t.String()))),
  downloads: t.Optional(FileIds),
  subfolders: t.Optional(t.Record(t.String(), t.Any())),
  modSupportDownloads: t.Optional(FileIds),
  executable: t.Optional(Nullable(t.String())),
  download: t.Optional(t.Number()),
  subfolder: t.Optional(t.Any()),
  modSupportDownload: t.Optional(t.Number()),
  wine: t.Optional(t.Boolean())
})

export const Game = t.Object({
  id: t.Number(),
  name: t.String(),
  icon: Nullable(t.Number()),
  official: t.Boolean(),
  verified: t.Boolean(),
  developer: Nullable(t.String()),
  categoryNames: t.Record(t.String(), t.Any())
})

export const UpdaterManifest = t.Object({
  version: t.String(),
  notes: t.Optional(t.String()),
  pub_date: t.Optional(t.String()),
  platforms: t.Optional(
    t.Record(
      t.String(),
      t.Object({
        url: t.Optional(t.String()),
        signature: t.Optional(t.String())
      })
    )
  )
})

export const Download = t.Object({
  id: t.Number(),
  url: t.String(),
  fileName: t.String(),
  hash: t.String(),
  size: t.Number(),
  mimeType: Nullable(t.String())
})

export const Session = t.Object({
  session: t.String(),
  username: t.String(),
  id: t.Number(),
  admin: t.Boolean()
})

const iconFields = {
  icon: t.Number(),
  overlay: t.Number(),
  birdColor: Color,
  overlayColor: Color,
  customIcon: Nullable(t.String())
}

export const LeaderboardEntry = t.Object({
  id: t.Number(),
  username: t.String(),
  value: t.Number(),
  ...iconFields
})

const count = t.String({ description: 'Integer as a string' })

export const BerryDashUser = t.Object({
  id: t.Number(),
  username: t.String(),
  memberFor: t.String(),
  ...iconFields,
  stats: t.Object({
    highScore: count,
    totalNormalBerries: count,
    totalPoisonBerries: count,
    totalSlowBerries: count,
    totalUltraBerries: count,
    totalSpeedyBerries: count,
    totalCoinBerries: count,
    totalRandomBerries: count,
    totalAntiBerries: count,
    totalGoldenBerries: count,
    coins: count
  })
})

export const Post = t.Object({
  id: t.Number(),
  content: t.String(),
  timestamp: t.String({ description: 'Relative time, such as `1 day ago`' }),
  likes: t.Number()
})

export const MarketplaceIcon = t.Object({
  username: t.String(),
  userId: t.Number(),
  id: t.String(),
  price: t.Number(),
  name: t.String()
})

export const MarketplaceIconData = t.Composite([
  MarketplaceIcon,
  t.Object({
    data: Nullable(t.String({ description: 'Base64 PNG' })),
    hash: Nullable(t.String())
  })
])

export const SaveData = t.Record(t.String(), t.Any(), {
  description: 'The save file'
})

export const SplashText = t.Object({
  content: t.String(),
  attributes: t.Record(t.String(), t.Any())
})

export const ChatMessage = t.Object({
  id: t.Number(),
  username: t.String(),
  userId: t.Number(),
  content: t.String(),
  icon: t.Number(),
  overlay: t.Number(),
  birdColor: Color,
  overlayColor: Color,
  customIcon: Nullable(t.String()),
  timestamp: t.Number(),
  editedAt: t.Number()
})
