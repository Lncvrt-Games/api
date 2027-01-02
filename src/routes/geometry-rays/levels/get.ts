import axios from 'axios'
import { defineRoute } from '../../../lib/route'
import { Failure, Nullable, Success } from '../../../lib/schemas'
import { t } from 'elysia'

const LevelSummary = t.Object({
  id: t.Number(),
  name: t.String(),
  creator: t.String(),
  downloads: t.Number(),
  likes: t.Number(),
  dislikes: t.Number(),
  difficulty: t.Number(),
  rated: t.Boolean()
})

const endpointNames: Record<string, string> = {
  all: 'level-name-search.php',
  name: 'level-name-search.php',
  creator: 'level-author-search.php',
  downloads: 'get-most-downloaded.php',
  recent: 'get-recent-levels.php',
  likes: 'get-most-liked.php',
  'level-pack': 'get-level-pack.php',
  featured: 'get-featured.php'
}

export const route = defineRoute(
  'get',
  '/levels/:searchBy',
  {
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
  },
  async ({ params, query, set }) => {
    if (
      (params.searchBy == 'name' ||
        params.searchBy == 'creator' ||
        params.searchBy == 'level-pack' ||
        params.searchBy == 'list') &&
      !query.search
    ) {
      set.status = 400
      return {
        success: false as const,
        message:
          "You must provide 'search' query if using 'name', creator', 'level-pack', or 'list' in 'searchBy' query",
        data: null
      }
    }

    let levelsList = ''
    if (params.searchBy != 'list') {
      const levelsListRequest = await axios.get(
        'https://georays.puppet57.xyz/php-code/' +
          endpointNames[params.searchBy],
        {
          params:
            params.searchBy == 'name'
              ? { name: query.search }
              : params.searchBy == 'creator'
              ? { creator: query.search }
              : params.searchBy == 'level-pack'
              ? { id: query.search }
              : null
        }
      )
      levelsList = levelsListRequest.data
      if (!/^\d+(?:;\d+)*$/.test(levelsList)) {
        if (levelsList.trim().length == 0)
          return {
            success: true as const,
            message: 'No levels found',
            data: []
          }
        set.status = 400
        return {
          success: false as const,
          message: levelsList.trim(),
          data: null
        }
      }
    }

    const request = await axios.get(
      'https://georays.puppet57.xyz/php-code/get-level-list.php',
      {
        params: {
          ids: params.searchBy == 'list' ? query.search : levelsList,
          'send-new-values': '1'
        }
      }
    )
    const data = request.data

    const levels = []
    for (const level of data.split(';')) {
      const split = level.split(':')
      levels.push({
        id: Number(split[0]),
        name: split[1],
        creator: split[2],
        downloads: Number(split[5]),
        likes: Number(split[6]),
        dislikes: Number(split[7]),
        difficulty: Number(split[3]),
        rated: split[4] != '0'
      })
    }

    return { success: true as const, message: null, data: levels }
  }
)
