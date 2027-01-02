import { Elysia, t } from 'elysia'
import axios from 'axios'
import {
  Failure,
  Nullable,
  PlainText,
  SaveData,
  SessionHeaders,
  Success
} from '../../lib/schemas'
import { errorResponse, failure } from '../../lib/util'
import { handler as saveGet } from './account/save/get'
import { handler as savePost } from './account/save/post'
import { handler as chatroomGet } from './chatroom/get'
import { handler as chatroomUpload } from './chatroom/upload/post'
import { handler as latestVersion } from './latest-version/get'
import { handler as levelPacks } from './level-packs/get'
import { handler as levelGet } from './level/get'
import { handler as levelsGet } from './levels/get'
import { handler as linkAccount } from './link-account/post'
import { handler as unlinkAccount } from './unlink-account/get'
import { handler as voteLevel } from './vote-level/get'

const Done = Success(t.Null(), Nullable(t.String()))

const ChatMessage = t.Object({ username: t.String(), content: t.String() })

const LevelPack = t.Object({
  id: t.Number(),
  name: t.String(),
  difficulty: t.Number()
})

const levelFields = {
  name: t.String(),
  creator: t.String(),
  downloads: t.Number(),
  likes: t.Number(),
  dislikes: t.Number(),
  difficulty: t.Number(),
  rated: t.Boolean()
}

const LevelSummary = t.Object({ id: t.Number(), ...levelFields })

const Level = t.Object({
  ...levelFields,
  description: Nullable(t.String()),
  levelString: t.String()
})

const sessionErrors = { 400: Failure, 401: Failure }

export const geometryRaysRoutes = new Elysia({ prefix: '/geometry-rays' })
  .onError(({ code, error }) =>
    axios.isAxiosError(error)
      ? failure('Failed to reach Geometry Rays', 502)
      : errorResponse(code)
  )
  .get('/latest-version', latestVersion, {
    detail: {
      description: 'The endpoint for getting the latest geometry rays version.',
      tags: ['Geometry Rays']
    },
    query: t.Object({
      game: t.UnionEnum(['fyre', 'legacy', 'lncvrt-edition'])
    }),
    response: { 200: PlainText('The version, or `-1`') }
  })
  .get('/chatroom', chatroomGet, {
    detail: {
      description: 'The endpoint to get Geometry Rays chatroom messages',
      tags: ['Geometry Rays', 'Chatroom']
    },
    response: { 200: Success(t.Array(ChatMessage), t.Null()), 502: Failure }
  })
  .post('/chatroom/upload', chatroomUpload, {
    detail: {
      description: 'The endpoint for uploading chatroom messages.',
      tags: ['Geometry Rays', 'Chatroom']
    },
    headers: SessionHeaders,
    body: t.Object({ content: t.String() }),
    response: { 200: Done, ...sessionErrors, 502: Failure }
  })
  .get('/level/:id', levelGet, {
    detail: {
      description: 'The endpoint for getting a geometry rays level.',
      tags: ['Geometry Rays', 'Levels']
    },
    response: { 200: Success(Level, t.Null()), 404: Failure, 502: Failure }
  })
  .get('/level-packs', levelPacks, {
    detail: {
      description: 'The endpoint for getting geometry rays level packs.',
      tags: ['Geometry Rays', 'Levels']
    },
    response: { 200: Success(t.Array(LevelPack), t.Null()), 502: Failure }
  })
  .get('/levels/:searchBy', levelsGet, {
    detail: {
      description: 'The endpoint for searching for multiple levels at once.',
      tags: ['Geometry Rays', 'Levels']
    },
    params: t.Object({
      searchBy: t.UnionEnum([
        'all',
        'name',
        'creator',
        'downloads',
        'recent',
        'likes',
        'level-pack',
        'featured',
        'list'
      ])
    }),
    query: t.Object({
      search: t.Optional(
        t.String({
          description:
            'Required if `searchBy` is `name`, `creator`, `level-pack` or `list`.'
        })
      )
    }),
    response: {
      200: Success(t.Array(LevelSummary), Nullable(t.String())),
      400: Failure,
      502: Failure
    }
  })
  .get('/vote-level', voteLevel, {
    detail: {
      description:
        'The endpoint for liking or disliking a Geometry Rays level.',
      tags: ['Geometry Rays', 'Levels']
    },
    headers: SessionHeaders,
    query: t.Object({
      id: t.String(),
      kind: t.UnionEnum(['like', 'dislike'])
    }),
    response: { 200: Done, ...sessionErrors, 502: Failure }
  })
  .post('/link-account', linkAccount, {
    detail: {
      description:
        'The endpoint for linking your geometry rays account to your lncvrt games account.',
      tags: ['Geometry Rays', 'Accounts']
    },
    headers: SessionHeaders,
    body: t.Object({ username: t.String(), password: t.String() }),
    response: { 200: Done, ...sessionErrors, 502: Failure }
  })
  .get('/unlink-account', unlinkAccount, {
    detail: {
      description:
        'The endpoint for unlinking your geometry rays account from your lncvrt games account.',
      tags: ['Geometry Rays', 'Accounts']
    },
    headers: SessionHeaders,
    response: { 200: Done, ...sessionErrors }
  })
  .get('/account/save', saveGet, {
    detail: {
      description:
        "The endpoint for getting the account's save file. The contents will fully replace the current save file entirely on the client.",
      tags: ['Geometry Rays', 'Accounts']
    },
    headers: SessionHeaders,
    response: {
      200: Success(SaveData, t.String()),
      401: Failure,
      404: Failure
    }
  })
  .post('/account/save', savePost, {
    detail: {
      description:
        "The endpoint for overwriting the account's save file on the server.",
      tags: ['Geometry Rays', 'Accounts']
    },
    headers: SessionHeaders,
    body: t.Object({ saveData: t.String() }),
    response: { 200: Success(t.Null(), t.String()), ...sessionErrors }
  })
