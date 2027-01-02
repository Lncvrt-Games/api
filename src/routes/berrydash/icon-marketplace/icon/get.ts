import { gamesDb, berryDashDb } from '../../../../lib/db'
import { defineRoute } from '../../../../lib/route'
import { Failure, MarketplaceIconData, Success } from '../../../../lib/schemas'
import { berryDashMarketplaceIcons, users } from '../../../../lib/tables'
import { eq, inArray } from 'drizzle-orm'
import { t } from 'elysia'

export const route = defineRoute(
  'get',
  '/icon-marketplace/icon',
  {
    detail: {
      description: 'The endpoint for getting a specific icon marketplace icon.',
      tags: ['Berry Dash', 'Icon Marketplace']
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
  },
  async context => {
    const query = context.query
    const dataQuery = query.data
    const idQuery = query.id
    if (!idQuery && !query.ids) {
      context.set.status = 400
      return {
        success: false as const,
        message: 'Must have UUID or UUIDS in params',
        data: null
      }
    }
    let idsQuery: string[] | undefined
    try {
      if (query.ids) idsQuery = JSON.parse(query.ids) as string[]
    } catch {
      context.set.status = 400
      return {
        success: false as const,
        message: 'Failed to parse query',
        data: null
      }
    }

    if (idQuery) {
      const icon = await berryDashDb
        .select({
          id: berryDashMarketplaceIcons.id,
          userId: berryDashMarketplaceIcons.userId,
          data: berryDashMarketplaceIcons.data,
          hash: berryDashMarketplaceIcons.hash,
          timestamp: berryDashMarketplaceIcons.timestamp,
          price: berryDashMarketplaceIcons.price,
          name: berryDashMarketplaceIcons.name
        })
        .from(berryDashMarketplaceIcons)
        .where(eq(berryDashMarketplaceIcons.id, idQuery))
        .limit(1)
        .execute()
      if (!icon[0]) {
        context.set.status = 400
        return {
          success: false as const,
          message: 'Icon does not exist',
          data: null
        }
      }

      if (query.raw) {
        const buffer = Buffer.from(icon[0].data, 'base64')
        return new Response(buffer, {
          headers: { 'Content-Type': 'image/png' }
        })
      }

      const userData = await gamesDb
        .select({ username: users.username })
        .from(users)
        .where(eq(users.id, icon[0].userId))
        .limit(1)
        .execute()
      if (!userData[0]) {
        context.set.status = 400
        return {
          success: false as const,
          message: 'Icon does not exist',
          data: null
        }
      }

      const result = {
        username: userData[0].username,
        userId: icon[0].userId,
        data:
          dataQuery && dataQuery.toLowerCase() == 'false' ? null : icon[0].data,
        hash:
          dataQuery && dataQuery.toLowerCase() == 'false' ? null : icon[0].hash,
        id: icon[0].id,
        price: icon[0].price,
        name: atob(icon[0].name)
      }

      return { success: true as const, message: null, data: result }
    } else {
      const icons = await berryDashDb
        .select()
        .from(berryDashMarketplaceIcons)
        .where(inArray(berryDashMarketplaceIcons.id, idsQuery as string[]))
        .execute()

      const userIds = Array.from(new Set(icons.map(i => i.userId)))
      const usersData = await gamesDb
        .select({ id: users.id, username: users.username })
        .from(users)
        .where(inArray(users.id, userIds))
        .execute()

      const usersMap = Object.fromEntries(
        usersData.map(u => [u.id, u.username])
      )

      const result = icons.map(i => ({
        username: usersMap[i.userId] ?? 'Unknown',
        userId: i.userId,
        data: dataQuery && dataQuery.toLowerCase() == 'false' ? null : i.data,
        hash: dataQuery && dataQuery.toLowerCase() == 'false' ? null : i.hash,
        id: i.id,
        price: i.price,
        name: atob(i.name)
      }))

      return { success: true as const, message: null, data: result }
    }
  }
)
