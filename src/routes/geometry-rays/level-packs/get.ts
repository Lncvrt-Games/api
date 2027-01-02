import axios from 'axios'
import { defineRoute } from '../../../lib/route'
import { Failure, Success } from '../../../lib/schemas'
import { t } from 'elysia'

const LevelPack = t.Object({
  id: t.Number(),
  name: t.String(),
  difficulty: t.Number()
})

export const route = defineRoute(
  'get',
  '/level-packs',
  {
    detail: {
      description: 'The endpoint for getting geometry rays level packs.',
      tags: ['Geometry Rays', 'Levels']
    },
    response: { 200: Success(t.Array(LevelPack), t.Null()), 502: Failure }
  },
  async () => {
    const request = await axios.get(
      'https://georays.puppet57.xyz/php-code/level-packs.php'
    )
    const data = request.data

    const levelPacks = []
    for (const levelPack of data.split(';')) {
      const split = levelPack.split(':')
      levelPacks.push({
        id: Number(split[0]),
        name: split[1],
        difficulty: Number(split[2])
      })
    }

    return { success: true as const, message: null, data: levelPacks }
  }
)
