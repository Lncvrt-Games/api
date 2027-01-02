import { gamesDb, berryDashDb } from '../../../lib/db'
import { defineRoute } from '../../../lib/route'
import { Failure, Nullable } from '../../../lib/schemas'
import { genTimestamp } from '../../../lib/util'
import { berryDashUserData, users } from '../../../lib/tables'
import { and, eq } from 'drizzle-orm'
import { t } from 'elysia'

export const route = defineRoute(
  'get',
  '/profile',
  {
    detail: {
      description: 'The endpoint for getting a user profile.',
      tags: ['Berry Dash', 'Profiles']
    },
    query: t.Object({ userId: t.Optional(t.String()) }),
    response: {
      200: t.Object({
        success: t.Literal(true),
        message: t.Null(),
        data: t.Object({
          username: t.String(),
          memberFor: t.String(),
          icon: Nullable(t.Number()),
          overlay: Nullable(t.Number()),
          iconColor: Nullable(t.Array(t.Number())),
          overlayColor: Nullable(t.Array(t.Number())),
          customIcon: Nullable(t.String()),
          stats: t.Object({
            totalNormalBerries: t.Number(),
            totalPoisonBerries: t.Number(),
            totalSlowBerries: t.Number(),
            totalUltraBerries: t.Number(),
            totalSpeedyBerries: t.Number(),
            totalCoinBerries: t.Number(),
            totalRandomBerries: t.Number(),
            totalAntiBerries: t.Number(),
            coins: t.Number()
          })
        })
      }),
      400: t.Object({
        success: t.Literal(false),
        message: t.String(),
        data: t.Null()
      }),
      404: Failure
    }
  },
  async ({ query, set }) => {
    const userIdQuery = query.userId ? parseInt(query.userId, 10) : 0
    if (!userIdQuery || userIdQuery < 1) {
      set.status = 400
      return {
        success: false as const,
        message: 'No valid user ID provided',
        data: null
      }
    }

    const user = await gamesDb
      .select({
        id: users.id,
        username: users.username,
        registerTime: users.registerTime
      })
      .from(users)
      .where(eq(users.id, userIdQuery))
      .execute()

    if (!user[0]) {
      set.status = 404
      return {
        success: false as const,
        message: 'User does not exist',
        data: null
      }
    }

    const userData = await berryDashDb
      .select({
        id: berryDashUserData.id,
        saveData: berryDashUserData.saveData
      })
      .from(berryDashUserData)
      .where(and(eq(berryDashUserData.id, user[0].id)))
      .execute()
    const savedata = userData[0].saveData
      ? JSON.parse(userData[0].saveData)
      : null
    if (!savedata) {
      set.status = 404
      return {
        success: false as const,
        message: 'User save does not exist',
        data: null
      }
    }

    const customIcon = savedata.bird?.customIcon?.selected ?? null

    return {
      success: true as const,
      message: null,
      data: {
        username: user[0].username,
        memberFor: genTimestamp(user[0].registerTime, 2),
        icon: customIcon ? null : savedata?.icon ?? 1,
        overlay: customIcon ? null : savedata?.overlay ?? 0,
        iconColor: customIcon
          ? null
          : savedata?.settings?.colors?.icon ?? [255, 255, 255],
        overlayColor: customIcon
          ? null
          : savedata?.settings?.colors?.overlay ?? [255, 255, 255],
        customIcon: customIcon,
        stats: {
          totalNormalBerries: parseInt(
            savedata?.gameStore?.totalNormalBerries ?? 0
          ),
          totalPoisonBerries: parseInt(
            savedata?.gameStore?.totalPoisonBerries ?? 0
          ),
          totalSlowBerries: parseInt(
            savedata?.gameStore?.totalSlowBerries ?? 0
          ),
          totalUltraBerries: parseInt(
            savedata?.gameStore?.totalUltraBerries ?? 0
          ),
          totalSpeedyBerries: parseInt(
            savedata?.gameStore?.totalSpeedyBerries ?? 0
          ),
          totalCoinBerries: parseInt(
            savedata?.gameStore?.totalCoinBerries ?? 0
          ),
          totalRandomBerries: parseInt(
            savedata?.gameStore?.totalRandomBerries ?? 0
          ),
          totalAntiBerries: parseInt(
            savedata?.gameStore?.totalAntiBerries ?? 0
          ),
          coins: parseInt(savedata?.bird?.customIcon?.balance ?? 0)
        }
      }
    }
  }
)
