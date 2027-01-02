import { Elysia } from 'elysia'
import { registerRoutes } from '../../lib/route'
import { route as canSkipUpdate } from './can-skip-update/get'
import { route as download } from './download/get'
import { route as latest } from './latest/get'
import { route as loaderLatest } from './loader/latest/get'
import { route as mods } from './mods/get'
import { route as update } from './update/get'
import { route as versions } from './versions/get'

export const launcherRoutes = new Elysia({
  prefix: '/launcher',
  tags: ['Launcher']
}).use(
  registerRoutes(
    mods,
    versions,
    latest,
    update,
    download,
    loaderLatest,
    canSkipUpdate
  )
)
