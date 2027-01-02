import { Elysia } from 'elysia'
import { registerRoutes } from '../../lib/route'
import { route as accountGet } from './account/get'
import { route as saveGet } from './account/save/get'
import { route as savePost } from './account/save/post'
import { route as chatroomDelete } from './chatroom/delete'
import { route as chatroomGet } from './chatroom/get'
import { route as chatroomPost } from './chatroom/post'
import { route as chatroomPut } from './chatroom/put'
import { route as reportPost } from './chatroom/report/post'
import { route as marketplaceGet } from './icon-marketplace/get'
import { route as iconGet } from './icon-marketplace/icon/get'
import { route as marketplacePost } from './icon-marketplace/post'
import { route as uploadPost } from './icon-marketplace/upload/post'
import { route as latestVersion } from './latest-version/get'
import {
  legacyRoutes as legacyLeaderboardRoutes,
  routes as leaderboardRoutes
} from './leaderboard/get'
import { route as postsDelete } from './profile/posts/delete'
import { route as postsGet } from './profile/posts/get'
import { route as postsPost } from './profile/posts/post'
import { route as postsPut } from './profile/posts/put'
import { route as multiplayerStats } from './multiplayer/stats/get'
import { route as profileGet } from './profile/get'
import { route as renderIcon } from './render-icon/get'
import { route as splashGet } from './splash-text/get'
import { route as splashPost } from './splash-text/post'

const chatroomRoutes = new Elysia()
  .onError(({ code, set }) => {
    const invalid = code === 'VALIDATION' || code === 'PARSE'
    set.status = invalid ? 400 : 500
    return {
      success: false as const,
      message: invalid ? 'Invalid request' : 'Internal server error',
      data: null
    }
  })
  .use(registerRoutes(chatroomGet, chatroomPost, chatroomPut, chatroomDelete))

export const berryDashRoutes = new Elysia({
  prefix: '/berrydash',
  tags: ['Berry Dash']
})
  .use(
    registerRoutes(
      latestVersion,
      accountGet,
      saveGet,
      savePost,
      ...leaderboardRoutes,
      ...legacyLeaderboardRoutes,
      postsGet,
      postsPost,
      postsPut,
      postsDelete,
      profileGet,
      multiplayerStats,
      marketplaceGet,
      marketplacePost,
      uploadPost,
      iconGet,
      reportPost,
      splashGet,
      splashPost,
      renderIcon
    )
  )
  .use(chatroomRoutes)
