import { gamesDb, berryDashDb } from '../../../lib/db'
import { defineRoute } from '../../../lib/route'
import { genTimestamp } from '../../../lib/util'
import { berryDashUserData, users } from '../../../lib/tables'
import { BerryDashUser } from '../../../lib/schemas'
import { eq, sql } from 'drizzle-orm'
import { t } from 'elysia'

export const route = defineRoute(
  'get',
  '/account',
  {
    detail: {
      description: 'The endpoint for getting a list of users',
      tags: ['Berry Dash', 'Accounts']
    },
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
  },
  async ({ query }) => {
    const usernameToSearch = query.username ?? ''
    const idToSearch = Number(query.id ?? '0')
    const exactSearch = query.exact ?? ''.toLowerCase() == 'true'

    const userRows = await gamesDb
      .select({
        id: users.id,
        username: users.username,
        registerTime: users.registerTime
      })
      .from(users)
      .where(
        idToSearch > 0 && exactSearch
          ? eq(users.id, idToSearch)
          : sql`LOWER(${
              users.username
            }) LIKE ${`%${usernameToSearch.toLowerCase()}%`}`
      )
      .limit(idToSearch > 0 && exactSearch ? 1 : 100)
      .execute()

    const result = await Promise.all(
      userRows.map(async (row: any) => {
        const userData = await berryDashDb
          .select({ saveData: berryDashUserData.saveData })
          .from(berryDashUserData)
          .where(eq(berryDashUserData.id, row.id))
          .execute()
        const savedata = JSON.parse(userData[0].saveData)
        row.memberFor = genTimestamp(row.registerTime, 2)
        delete row.registerTime
        row.icon = savedata?.bird?.icon ?? 1
        row.overlay = savedata?.bird?.overlay ?? 0
        row.birdColor = savedata?.settings?.colors?.icon ?? [255, 255, 255]
        row.overlayColor = savedata?.settings?.colors?.overlay ?? [
          255, 255, 255
        ]
        row.customIcon = savedata?.bird?.customIcon?.selected ?? null
        row.stats = {
          highScore: BigInt(savedata?.gameStore?.highScore ?? 0).toString(),
          totalNormalBerries: BigInt(
            savedata?.gameStore?.totalNormalBerries ?? 0
          ).toString(),
          totalPoisonBerries: BigInt(
            savedata?.gameStore?.totalPoisonBerries ?? 0
          ).toString(),
          totalSlowBerries: BigInt(
            savedata?.gameStore?.totalSlowBerries ?? 0
          ).toString(),
          totalUltraBerries: BigInt(
            savedata?.gameStore?.totalUltraBerries ?? 0
          ).toString(),
          totalSpeedyBerries: BigInt(
            savedata?.gameStore?.totalSpeedyBerries ?? 0
          ).toString(),
          totalCoinBerries: BigInt(
            savedata?.gameStore?.totalCoinBerries ?? 0
          ).toString(),
          totalRandomBerries: BigInt(
            savedata?.gameStore?.totalRandomBerries ?? 0
          ).toString(),
          totalAntiBerries: BigInt(
            savedata?.gameStore?.totalAntiBerries ?? 0
          ).toString(),
          totalGoldenBerries: BigInt(
            savedata?.gameStore?.totalGoldenBerries ?? 0
          ).toString(),
          coins: BigInt(savedata?.bird?.customIcon?.balance ?? 0).toString()
        }
        return row
      })
    )

    return {
      success: true as const,
      message: null,
      data: idToSearch > 0 && exactSearch ? result[0] : result
    }
  }
)
