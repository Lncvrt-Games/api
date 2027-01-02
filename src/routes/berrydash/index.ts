import { Elysia, t } from 'elysia'
import { errorResponse } from '../../lib/util'
import {
  BerryDashUser,
  ChatMessage,
  Failure,
  LeaderboardEntry,
  MarketplaceIcon,
  MarketplaceIconData,
  MessageFailure,
  PlainText,
  Png,
  Post,
  SaveData,
  SessionHeaders,
  SplashText,
  Success
} from '../../lib/schemas'
import { handler as accountGet } from './account/get'
import { handler as saveGet } from './account/save/get'
import { handler as savePost } from './account/save/post'
import { handler as chatroomDelete } from './chatroom/delete'
import { handler as chatroomGet } from './chatroom/get'
import { handler as chatroomPost } from './chatroom/post'
import { handler as chatroomPut } from './chatroom/put'
import { handler as reportPost } from './chatroom/report/post'
import { handler as multiplayerStats } from './multiplayer/stats/get'
import { handler as marketplaceGet } from './icon-marketplace/get'
import { handler as iconGet } from './icon-marketplace/icon/get'
import { handler as marketplacePost } from './icon-marketplace/post'
import { handler as uploadPost } from './icon-marketplace/upload/post'
import { handler as latestVersion } from './latest-version/get'
import { handler as leaderboard } from './leaderboard/get'
import { handler as postsDelete } from './profile/posts/delete'
import { handler as postsGet } from './profile/posts/get'
import { handler as postsPost } from './profile/posts/post'
import { handler as postsPut } from './profile/posts/put'
import { handler as renderIcon } from './render-icon/get'
import { handler as splashGet } from './splash-text/get'
import { handler as splashPost } from './splash-text/post'

const intNotStr = (name: string) =>
  `\n\n**The type for parameter \`${name}\` is actually a \`number\`, but it shows as a \`string\` here.**`

const boolNotStr = (name: string) =>
  `\n\n**The type for parameter \`${name}\` is actually a \`boolean\`, but it shows as a \`string\` here.**`

const Done = t.Object({ success: t.Literal(true), message: t.Null() })
const Saved = t.Object({ success: t.Literal(true), message: t.String() })
const Empty = Success(t.Null(), t.Null())
const Icons = Success(t.Array(MarketplaceIcon), t.Null())

const captcha = {
  token: t.Optional(t.String()),
  verifyCode: t.Optional(t.String())
}

const accountRoutes = new Elysia({ tags: ['Berry Dash', 'Accounts'] })
  .get('/account', accountGet, {
    detail: { description: 'The endpoint for getting a list of users' },
    query: t.Object({
      username: t.Optional(t.String()),
      id: t.Optional(t.String()),
      exact: t.Optional(t.String())
    }),
    response: {
      200: t.Object({
        success: t.Literal(true),
        message: t.Null(),
        data: t.Optional(
          t.Union([BerryDashUser, t.Array(BerryDashUser)], {
            description:
              'A single user for an exact ID search (omitted if not found), otherwise a list'
          })
        )
      })
    }
  })
  .get('/account/save', saveGet, {
    detail: {
      description:
        "The endpoint for getting the account's save file. The contents will fully replace the current save file entirely on the client."
    },
    headers: SessionHeaders,
    response: { 200: Success(SaveData, t.String()), 401: Failure }
  })
  .post('/account/save', savePost, {
    detail: {
      description:
        "The endpoint for overwriting the account's save file on the server."
    },
    body: t.Object({ saveData: t.String() }),
    headers: SessionHeaders,
    response: { 200: Saved, 400: MessageFailure, 401: MessageFailure }
  })

const leaderboardRoutes = new Elysia({
  prefix: '/leaderboard',
  tags: ['Berry Dash', 'Leaderboards']
})

const leaderboardResponse = {
  200: Success(t.Array(LeaderboardEntry), t.Null())
}

for (const [type, name] of [
  [0, 'score'],
  [2, 'coin'],
  [3, 'legacy'],
  [4, 'total']
] as const)
  leaderboardRoutes.get(`/${name}`, context => leaderboard(context, type), {
    detail: {
      description: `The endpoint for getting the ${name} leaderboards.`
    },
    response: leaderboardResponse
  })

leaderboardRoutes.get('/berry', context => leaderboard(context, 1), {
  detail: {
    description:
      'The endpoint for getting the berry leaderboards.' + intNotStr('berry')
  },
  query: t.Object({
    berry: t.String({
      examples: ['0', '1', '2', '3', '4', '5', '6', '7', '8']
    })
  }),
  response: leaderboardResponse
})

const legacyLeaderboardRoutes = new Elysia()
for (const name of ['score', 'berry', 'coin', 'legacy', 'total'])
  legacyLeaderboardRoutes.get(
    `/leaderboards/${name}`,
    ({ query, redirect }) =>
      redirect(
        `/api/berrydash/leaderboard/${name}?${new URLSearchParams(query)}`
      ),
    { detail: { hide: true } }
  )

const chatroomRoutes = new Elysia({
  prefix: '/chatroom',
  tags: ['Berry Dash', 'Chatroom']
})
  .onError(({ code }) => errorResponse(code))
  .get('', chatroomGet, {
    detail: { description: 'The endpoint for getting the latest chatroom messages.' },
    response: { 200: Success(t.Array(ChatMessage), t.Null()) }
  })
  .post('', chatroomPost, {
    detail: { description: 'The endpoint for sending a chatroom message.' },
    body: t.Object({ content: t.String() }),
    headers: SessionHeaders,
    response: { 200: Success(ChatMessage, t.Null()), 400: Failure, 401: Failure }
  })
  .put('/:id', chatroomPut, {
    detail: {
      description:
        'The endpoint for editing your own chatroom message.' + intNotStr('id')
    },
    params: t.Object({ id: t.Numeric({ minimum: 1 }) }),
    body: t.Object({ content: t.String() }),
    headers: SessionHeaders,
    response: {
      200: Success(ChatMessage, t.Null()),
      400: Failure,
      401: Failure,
      404: Failure
    }
  })
  .delete('/:id', chatroomDelete, {
    detail: {
      description:
        'The endpoint for deleting your own chatroom message.' + intNotStr('id')
    },
    params: t.Object({ id: t.Numeric({ minimum: 1 }) }),
    headers: SessionHeaders,
    response: { 200: Empty, 401: Failure, 404: Failure }
  })

const multiplayerRoutes = new Elysia({
  prefix: '/multiplayer',
  tags: ['Berry Dash', 'Multiplayer']
}).get('/stats', multiplayerStats, {
  detail: {
    description: 'The endpoint for getting the global multiplayer score and attempts.'
  },
  response: {
    200: Success(
      t.Object({ score: t.Number(), attempts: t.Number() }),
      t.Null()
    )
  }
})

const profileRoutes = new Elysia({ tags: ['Berry Dash', 'Profiles'] })
  .get('/profile/posts', postsGet, {
    detail: {
      description:
        'This endpoint is for getting posts from a user.' + intNotStr('userId')
    },
    query: t.Object({ userId: t.String() }),
    response: { 200: t.Array(Post), 404: Failure }
  })
  .post('/profile/posts', postsPost, {
    detail: { description: 'This endpoint is for uploading a new post.' },
    body: t.Object({ content: t.String() }),
    headers: SessionHeaders,
    response: { 200: Empty, 401: Failure }
  })
  .put('/profile/posts', postsPut, {
    detail: {
      description:
        'This endpoint is for liking/disliking a post.' +
        intNotStr('id') +
        boolNotStr('liked')
    },
    query: t.Object({ id: t.String(), liked: t.String() }),
    headers: SessionHeaders,
    response: {
      200: Success(t.Object({ likes: t.Number() }), t.Null()),
      400: t.Object({
        success: t.Boolean(),
        message: t.String(),
        data: t.Null()
      }),
      401: Failure
    }
  })
  .delete('/profile/posts', postsDelete, {
    detail: {
      description: 'This endpoint is for deleting a post.' + intNotStr('id')
    },
    query: t.Object({ id: t.String() }),
    headers: SessionHeaders,
    response: {
      200: Empty,
      400: t.Object({
        success: t.Literal(false),
        message: t.Null(),
        data: t.Null()
      }),
      401: Failure
    }
  })

const marketplaceRoutes = new Elysia({
  prefix: '/icon-marketplace',
  tags: ['Berry Dash', 'Icon Marketplace']
})
  .get('', marketplaceGet, {
    detail: {
      description: 'The endpoint for getting the icon marketplace icons.'
    },
    response: { 200: Icons }
  })
  .post('', marketplacePost, {
    detail: {
      description:
        'The endpoint for getting the icon marketplace icons with filters.\n\nPretty much none of the body types are correct.'
    },
    body: t.Object({
      sortBy: t.String(),
      priceRangeEnabled: t.String(),
      priceRangeMin: t.String(),
      priceRangeMax: t.String(),
      searchForEnabled: t.String(),
      searchForValue: t.String(),
      onlyShowEnabled: t.String(),
      onlyShowValue: t.String(),
      currentIcons: t.String()
    }),
    headers: t.Object({
      authorization: t.Optional(
        t.String({ description: 'This is your session token' })
      )
    }),
    response: { 200: Icons, 400: Failure }
  })
  .post('/upload', uploadPost, {
    detail: {
      description:
        'The endpoint for uploading an icon to the icon marketplace.\n\n`verifyCode` or `token` must be provided.'
    },
    body: t.Object({
      ...captcha,
      price: t.String(),
      name: t.String(),
      fileContent: t.String()
    }),
    headers: SessionHeaders,
    response: { 200: Saved, 400: MessageFailure, 401: MessageFailure }
  })
  .get('/icon', iconGet, {
    detail: {
      description: 'The endpoint for getting a specific icon marketplace icon.'
    },
    query: t.Object({
      id: t.Optional(
        t.String({ description: 'The ID for the icon you want to get' })
      ),
      ids: t.Optional(
        t.String({
          description: 'A JSON array of IDs for the icons you want to get'
        })
      ),
      data: t.Optional(
        t.String({
          description:
            'If set to false, this will not include icon data, otherwise it will. Setting it to true would have the same result as not having it at all.',
          examples: ['true', 'false']
        })
      ),
      raw: t.Optional(
        t.String({
          description:
            'If you want to get a single icon (only works with `id`, not `ids`) then use this. It will act as if you went to a actual .png file. If provided, any value will mean it will act as a .png file'
        })
      )
    }),
    response: {
      200: Success(
        t.Union([MarketplaceIconData, t.Array(MarketplaceIconData)], {
          description:
            'One icon for `id`, a list for `ids`. With `raw`, a PNG is sent instead.'
        }),
        t.Null()
      ),
      400: Failure
    }
  })

export const berryDashRoutes = new Elysia({ prefix: '/berrydash' })
  .get('/latest-version', latestVersion, {
    detail: {
      description: 'The endpoint for getting the latest berry dash version.',
      tags: ['Berry Dash']
    },
    response: { 200: PlainText('The version, or `-1`') }
  })
  .use(accountRoutes)
  .use(leaderboardRoutes)
  .use(legacyLeaderboardRoutes)
  .use(profileRoutes)
  .use(chatroomRoutes)
  .use(multiplayerRoutes)
  .use(marketplaceRoutes)
  .post('/chatroom/report', reportPost, {
    detail: {
      description: 'The endpoint for reporting a chatroom message.',
      tags: ['Berry Dash', 'Chatroom']
    },
    body: t.Object({ id: t.String(), reason: t.String() }),
    headers: SessionHeaders,
    response: { 200: Done, 400: MessageFailure, 401: MessageFailure }
  })
  .get('/splash-text', splashGet, {
    detail: {
      description: 'The endpoint for getting splash texts.',
      tags: ['Berry Dash', 'Splash Texts']
    },
    headers: t.Object({
      requester: t.Optional(t.String()),
      clientversion: t.Optional(t.String())
    }),
    response: {
      200: t.Union([t.Array(SplashText), t.String()], {
        description:
          'A list, or newline-separated plain text for clients without `requester` and `clientversion` and for 26.1'
      })
    }
  })
  .post('/splash-text', splashPost, {
    detail: { hide: true },
    body: t.Object({ ...captcha, content: t.String() }),
    headers: SessionHeaders,
    response: {
      200: Done,
      400: MessageFailure,
      401: MessageFailure,
      409: MessageFailure
    }
  })
  .get('/render-icon', renderIcon, {
    detail: {
      description: 'The endpoint for rendering icons like in-game.',
      tags: ['Berry Dash', 'Icons'],
      responses: Png('The rendered icon')
    },
    query: t.Object({
      icon: t.String(),
      overlay: t.String(),
      birdR: t.String(),
      birdG: t.String(),
      birdB: t.String(),
      overlayR: t.String(),
      overlayG: t.String(),
      overlayB: t.String()
    })
  })
