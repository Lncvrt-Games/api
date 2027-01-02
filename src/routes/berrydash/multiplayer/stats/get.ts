import { defineRoute } from '../../../../lib/route'
import { Success } from '../../../../lib/schemas'
import { getMultiplayerStats } from '../../../../websocket'
import { t } from 'elysia'

export const route = defineRoute(
  'get',
  '/multiplayer/stats',
  {
    detail: {
      description:
        'The endpoint for getting the global multiplayer score and attempts.',
      tags: ['Multiplayer']
    },
    response: {
      200: Success(
        t.Object({ score: t.Number(), attempts: t.Number() }),
        t.Null()
      )
    }
  },
  async () => ({
    success: true as const,
    message: null,
    data: getMultiplayerStats()
  })
)
