import axios from 'axios'
import { defineRoute } from '../../../lib/route'
import { Failure, Nullable, Success } from '../../../lib/schemas'
import { t } from 'elysia'

const Level = t.Object({
  name: t.String(),
  creator: t.String(),
  downloads: t.Number(),
  likes: t.Number(),
  dislikes: t.Number(),
  difficulty: t.Number(),
  rated: t.Boolean(),
  description: Nullable(t.String()),
  levelString: t.String()
})

export const route = defineRoute(
  'get',
  '/level/:id',
  {
    detail: {
      description: 'The endpoint for getting a geometry rays level.',
      tags: ['Geometry Rays', 'Levels']
    },
    response: { 200: Success(Level, t.Null()), 404: Failure, 502: Failure }
  },
  async ({ params, set }) => {
    const request = await axios.get(
      'https://georays.puppet57.xyz/php-code/download-level.php',
      {
        params: {
          id: params.id
        }
      }
    )
    const data = request.data

    if (!String(data).includes(';;;;;')) {
      set.status = 404
      return {
        success: false as const,
        message: String(data).trim() || 'Level not found',
        data: null
      }
    }

    const level_download_result_parts = data.split(';;;;;')
    const level_download_result_parts_empty_user = data.split(';;;;;;')
    const name_desc = level_download_result_parts[0].split(';')

    const online_level_name = name_desc[0]
    const online_level_desc = name_desc[1]
    const online_level_diff = Number(name_desc[2])
    const online_level_creator = name_desc.length > 4 ? name_desc[4] : ''
    const online_level_downloads = Number(name_desc[5])
    const online_level_likes = Number(name_desc[6])
    const online_level_dislikes = Number(name_desc[7])
    const online_level_data =
      name_desc.length > 4
        ? level_download_result_parts[1]
        : level_download_result_parts_empty_user[1]
    const online_level_rated = name_desc[3] != '0'

    return {
      success: true as const,
      message: null,
      data: {
        name: online_level_name,
        creator: online_level_creator,
        description:
          online_level_desc.trim().length == 0 ? null : online_level_desc,
        downloads: online_level_downloads,
        likes: online_level_likes,
        dislikes: online_level_dislikes,
        difficulty: online_level_diff,
        rated: online_level_rated,
        levelString: online_level_data
      }
    }
  }
)
