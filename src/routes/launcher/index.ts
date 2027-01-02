import { Elysia, t } from 'elysia'
import {
  Download,
  Game,
  LauncherVersion,
  Mod,
  PlainText,
  PlatformError,
  UpdaterManifest
} from '../../lib/schemas'
import { handler as canSkipUpdate } from './can-skip-update/get'
import { handler as download } from './download/get'
import { handler as latest } from './latest/get'
import { handler as loaderLatest } from './loader/latest/get'
import { handler as mods } from './mods/get'
import { handler as update } from './update/get'
import { handler as versions } from './versions/get'

export const launcherRoutes = new Elysia({
  prefix: '/launcher',
  tags: ['Launcher']
})
  .get('/mods', mods, {
    detail: { description: 'The endpoint for getting mods for a version.' },
    query: t.Object({ version: t.String() }),
    headers: t.Object({ clientplatform: t.String() }),
    response: { 200: t.Array(Mod), 400: PlatformError }
  })
  .get('/versions', versions, {
    detail: { description: 'The endpoint for getting the launcher manifest.' },
    headers: t.Object({ clientplatform: t.Optional(t.String()) }),
    response: {
      200: t.Object({
        versions: t.Array(LauncherVersion),
        games: t.Array(Game)
      }),
      400: PlatformError
    }
  })
  .get('/latest', latest, {
    detail: {
      description: 'The endpoint for getting the latest launcher version.'
    },
    response: { 200: PlainText('The version') }
  })
  .get('/update', update, {
    detail: {
      description: "The endpoint for getting the launcher's update data."
    },
    query: t.Object({
      target: t.Optional(t.String()),
      arch: t.Optional(t.String()),
      currentVersion: t.Optional(t.String())
    }),
    response: { 200: UpdaterManifest }
  })
  .get('/download', download, {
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
  })
  .get('/loader/latest', loaderLatest, {
    detail: { hide: true },
    response: { 200: PlainText('The loader version, or `-1`') }
  })
  .get('/can-skip-update', canSkipUpdate, {
    detail: { hide: true },
    headers: t.Object({
      requester: t.Optional(t.String()),
      clientversion: t.Optional(t.String())
    }),
    response: { 200: PlainText('`yes` or `no`') }
  })
