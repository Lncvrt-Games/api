import {
  bigint,
  boolean,
  char,
  int,
  longtext,
  mysqlTable,
  text,
  timestamp,
  tinyint,
  varchar
} from 'drizzle-orm/mysql-core'

// lncvrtgames

export const users = mysqlTable('users', {
  id: bigint('id', { mode: 'number' }).primaryKey().autoincrement().notNull(),
  username: varchar('username', { length: 255 }).notNull(),
  password: varchar('password', { length: 60 }).notNull(),
  email: varchar('email', { length: 255 }).notNull(),
  token: varchar('token', { length: 512 }).notNull(),
  latestIp: varchar('latest_ip', { length: 255 }),
  registerTime: bigint('register_time', { mode: 'number' }).notNull(),
  admin: boolean('admin').default(false).notNull(),
  leaderboardsBanned: boolean('leaderboards_banned').default(false).notNull()
})

export const launcherUpdates = mysqlTable('launcherupdates', {
  id: varchar('id', { length: 24 }).primaryKey().notNull(),
  releaseDate: bigint('releaseDate', { mode: 'number' }).notNull(),
  downloadUrls: text('downloadUrls').notNull(),
  platforms: text('platforms').notNull(),
  executables: text('executables').notNull(),
  hidden: boolean('hidden').default(false).notNull(),
  place: bigint('place', { mode: 'number' }).default(0).notNull(),
  sha512sums: text('sha512sums').default('[]').notNull()
})

export const loaderUpdates = mysqlTable('loaderupdates', {
  id: varchar('id', { length: 24 }).primaryKey().notNull(),
  releaseDate: bigint('releaseDate', { mode: 'number' }).notNull(),
  hidden: boolean('hidden').default(false).notNull(),
  place: bigint('place', { mode: 'number' }).default(0).notNull()
})

export const games = mysqlTable('games', {
  id: bigint('id', { mode: 'number' }).primaryKey().autoincrement().notNull(),
  name: text('name').notNull(),
  official: boolean('official').default(false).notNull(),
  verified: boolean('verified').default(false).notNull(),
  developer: varchar('developer', { length: 32 }),
  categoryNames: text('categoryNames').default('{}').notNull()
})

export const launcherVersionManifest = mysqlTable('launcherversionmanifest', {
  id: varchar('id', { length: 24 }).primaryKey().notNull(),
  displayName: text('displayName').notNull(),
  versionName: text('versionName').notNull(),
  downloads: text('downloads').default('{}').notNull(),
  executables: text('executables').default('[]').notNull(),
  modSupportDownloads: text('modSupportDownloads').default('{}').notNull(),
  releaseDate: bigint('releaseDate', { mode: 'number' }).notNull(),
  hidden: boolean('hidden').default(false).notNull(),
  game: bigint('game', { mode: 'number' })
    .default(0)
    .references(() => games.id)
    .notNull(),
  place: bigint('place', { mode: 'number' }).default(0).notNull(),
  changelog: text('changelog'),
  category: int('category').notNull().default(-1),
  lastRevision: bigint('lastRevision', { mode: 'number' }).notNull().default(0),
  downloadCount: bigint('downloadCount', { mode: 'number' })
    .notNull()
    .default(0)
})

export const verifyCodes = mysqlTable('verifycodes', {
  id: bigint('id', { mode: 'number' }).primaryKey().autoincrement().notNull(),
  code: varchar('code', { length: 16 }).notNull(),
  ip: varchar('ip', { length: 255 }),
  timestamp: bigint('timestamp', { mode: 'number' }).notNull(),
  usedTimestamp: bigint('usedTimestamp', { mode: 'number' })
    .default(0)
    .notNull()
})

export const resetCodes = mysqlTable('resetcodes', {
  id: bigint('id', { mode: 'number' }).primaryKey().autoincrement().notNull(),
  code: varchar('code', { length: 64 }).notNull(),
  userId: bigint('userId', { mode: 'number' }).notNull(),
  ip: varchar('ip', { length: 255 }),
  timestamp: bigint('timestamp', { mode: 'number' }).notNull(),
  usedTimestamp: bigint('usedTimestamp', { mode: 'number' })
    .default(0)
    .notNull(),
  type: int('type').notNull()
})

export const files = mysqlTable('files', {
  id: bigint('id', { mode: 'number' }).primaryKey().autoincrement().notNull(),
  path: varchar('path', { length: 4096 }).notNull(),
  hash: char('hash', { length: 128 }).notNull(),
  size: bigint('size', { mode: 'number' }).notNull(),
  host: int('host').notNull().default(0),
  mimeType: varchar('mimeType', { length: 255 })
})

export const mods = mysqlTable('mods', {
  id: bigint('id', { mode: 'number' }).primaryKey().autoincrement().notNull(),
  name: text('name').notNull(),
  creators: text('creators').default('{}').notNull(),
  description: text('description').notNull(),
  downloadCount: bigint('downloadCount', { mode: 'number' })
    .notNull()
    .default(0),
  hidden: boolean('hidden').default(false).notNull()
})

export const modVersions = mysqlTable('modversions', {
  id: text('id').primaryKey().notNull(),
  downloads: text('downloads').default('{}').notNull(),
  gameVersion: varchar('gameVersion', { length: 24 })
    .notNull()
    .references(() => launcherVersionManifest.id),
  releaseDate: bigint('releaseDate', { mode: 'number' }).notNull(),
  changelog: text('changelog'),
  hidden: boolean('hidden').default(false).notNull()
})

export const v2LauncherUpdates = mysqlTable('v2launcherupdates', {
  id: bigint('id', { mode: 'number' }).primaryKey().autoincrement().notNull(),
  version: varchar('version', { length: 32 }).notNull(),
  notes: text('notes').notNull(),
  releaseDate: timestamp('release_date').notNull(),
  downloadData: text('download_data').notNull()
})

// berrydashdatabase

export const berryDashUserData = mysqlTable('userdata', {
  id: bigint('id', { mode: 'number' }).primaryKey().autoincrement().notNull(),
  saveData: longtext('save_data').default('{}').notNull(),
  legacyHighScore: bigint('legacy_high_score', { mode: 'number' })
    .default(0)
    .notNull()
})

export const berryDashUserPosts = mysqlTable('userposts', {
  id: bigint('id', { mode: 'number' }).primaryKey().autoincrement().notNull(),
  userId: bigint('userId', { mode: 'number' }).notNull(),
  content: text('content').notNull(),
  timestamp: bigint('timestamp', { mode: 'number' }).notNull(),
  deletedAt: bigint('deleted_at', { mode: 'number' }).default(0).notNull(),
  votes: text('votes').default('{}').notNull()
})

export const berryDashChats = mysqlTable('chats', {
  id: bigint('id', { mode: 'number' }).primaryKey().autoincrement().notNull(),
  userId: bigint('userId', { mode: 'number' }).notNull(),
  content: longtext('content').notNull(),
  timestamp: bigint('timestamp', { mode: 'number' }).notNull(),
  deletedAt: bigint('deleted_at', { mode: 'number' }).default(0).notNull(),
  editedAt: bigint('edited_at', { mode: 'number' }).default(0).notNull()
})

export const berryDashChatroomReports = mysqlTable('chatroom_reports', {
  id: bigint('id', { mode: 'number' }).primaryKey().autoincrement().notNull(),
  chatId: bigint('chatId', { mode: 'number' })
    .references(() => berryDashChats.id)
    .notNull(),
  userId: bigint('userId', { mode: 'number' }).notNull(),
  reason: longtext('reason').notNull(),
  timestamp: bigint('timestamp', { mode: 'number' }).notNull()
})

export const berryDashMarketplaceIcons = mysqlTable('marketplaceicons', {
  id: varchar('id', { length: 36 }).notNull(),
  userId: bigint('userId', { mode: 'number' }).notNull(),
  data: longtext('data').notNull(),
  hash: varchar('hash', { length: 128 }).notNull(),
  timestamp: bigint('timestamp', { mode: 'number' }).notNull(),
  state: tinyint('state').default(0).notNull(),
  price: bigint('price', { mode: 'number' }).default(0).notNull(),
  name: text('name').notNull(),
  place: bigint('place', { mode: 'number' })
    .primaryKey()
    .autoincrement()
    .notNull()
})

export const berryDashSplashTexts = mysqlTable('splashtexts', {
  id: bigint('id', { mode: 'number' }).primaryKey().autoincrement().notNull(),
  userId: bigint('userId', { mode: 'number' }).notNull(),
  content: varchar('content', { length: 72 }).notNull(),
  timestamp: bigint('timestamp', { mode: 'number' }).notNull(),
  state: tinyint('state').default(0).notNull(),
  attributes: text('attributes')
})
