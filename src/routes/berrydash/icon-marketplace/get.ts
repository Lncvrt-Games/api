import { gamesDb, berryDashDb } from '../../../lib/db'
import { defineRoute } from '../../../lib/route'
import { MarketplaceIcon, Success } from '../../../lib/schemas'
import { berryDashMarketplaceIcons, users } from '../../../lib/tables'
import { t } from 'elysia'
import { desc, eq, inArray } from 'drizzle-orm'

export const route = defineRoute(
  'get',
  '/icon-marketplace',
  {
    detail: {
      description: 'The endpoint for getting the icon marketplace icons.',
      tags: ['Berry Dash', 'Icon Marketplace']
    },
    response: { 200: Success(t.Array(MarketplaceIcon), t.Null()) }
  },
  async () => {
    const icons = await berryDashDb
      .select({
        id: berryDashMarketplaceIcons.id,
        userId: berryDashMarketplaceIcons.userId,
        timestamp: berryDashMarketplaceIcons.timestamp,
        price: berryDashMarketplaceIcons.price,
        name: berryDashMarketplaceIcons.name
      })
      .from(berryDashMarketplaceIcons)
      .where(eq(berryDashMarketplaceIcons.state, 1))
      .orderBy(desc(berryDashMarketplaceIcons.place))
      .execute()

    const userIds = Array.from(new Set(icons.map(i => i.userId)))
    const usersData = await gamesDb
      .select({ id: users.id, username: users.username })
      .from(users)
      .where(inArray(users.id, userIds))
      .execute()

    const usersMap = Object.fromEntries(usersData.map(u => [u.id, u.username]))

    const result = icons.map(i => ({
      username: usersMap[i.userId] ?? 'Unknown',
      userId: i.userId,
      id: i.id,
      price: i.price,
      name: atob(i.name)
    }))

    return { success: true as const, message: null, data: result }
  }
)
