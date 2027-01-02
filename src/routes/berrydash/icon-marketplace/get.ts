import { RequestContext } from '../../../lib/context'
import { gamesDb, berryDashDb } from '../../../lib/db'
import { jsonResponse } from '../../../lib/util'
import { berryDashMarketplaceIcons, users } from '../../../lib/tables'
import { desc, eq, inArray } from 'drizzle-orm'

export const handler = async (context: RequestContext) => {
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

  return jsonResponse({ success: true, message: null, data: result })
}
