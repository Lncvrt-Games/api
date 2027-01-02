import { Elysia } from 'elysia'
import axios from 'axios'
import { registerRoutes } from '../../lib/route'
import { route as accountSaveGet } from './account/save/get'
import { route as accountSavePost } from './account/save/post'
import { route as chatroomGet } from './chatroom/get'
import { route as chatroomUpload } from './chatroom/upload/post'
import { route as latestVersion } from './latest-version/get'
import { route as levelPacks } from './level-packs/get'
import { route as level } from './level/get'
import { route as levels } from './levels/get'
import { route as linkAccount } from './link-account/post'
import { route as unlinkAccount } from './unlink-account/get'
import { route as voteLevel } from './vote-level/get'

export const geometryRaysRoutes = new Elysia({ prefix: '/geometry-rays' })
  .onError(({ code, error, set }) => {
    if (axios.isAxiosError(error)) {
      set.status = 502
      return {
        success: false,
        message: 'Failed to reach Geometry Rays',
        data: null
      }
    }
    const invalid = code === 'VALIDATION' || code === 'PARSE'
    set.status = invalid ? 400 : 500
    return {
      success: false,
      message: invalid ? 'Invalid request' : 'Internal server error',
      data: null
    }
  })
  .use(
    registerRoutes(
      latestVersion,
      chatroomGet,
      chatroomUpload,
      level,
      levelPacks,
      levels,
      voteLevel,
      linkAccount,
      unlinkAccount,
      accountSaveGet,
      accountSavePost
    )
  )
