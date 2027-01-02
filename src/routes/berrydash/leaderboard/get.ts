import { gamesDb, berryDashDb } from '../../../lib/db'
import { defineRoute } from '../../../lib/route'
import { LeaderboardEntry, Success } from '../../../lib/schemas'
import { berryDashUserData, users } from '../../../lib/tables'
import { eq } from 'drizzle-orm'
import { t } from 'elysia'

const intNotStr = (name: string) =>
  `\n\n**The type for parameter \`${name}\` is actually a \`number\`, but it shows as a \`string\` here.**`

const leaderboardResponse = {
  200: Success(t.Array(LeaderboardEntry), t.Null())
}

const berryRequestValue = (berry: number) => {
  switch (berry) {
    case 1:
      return 'totalPoisonBerries'
    case 2:
      return 'totalSlowBerries'
    case 3:
      return 'totalUltraBerries'
    case 4:
      return 'totalSpeedyBerries'
    case 5:
      return 'totalCoinBerries'
    case 6:
      return 'totalRandomBerries'
    case 7:
      return 'totalAntiBerries'
    case 8:
      return 'totalGoldenBerries'
    default:
      return 'totalNormalBerries'
  }
}

const loadLeaderboard = async (type: number, requestValue: string) => {
  const userList = await gamesDb
    .select({
      username: users.username,
      id: users.id
    })
    .from(users)
    .where(eq(users.leaderboardsBanned, false))
    .execute()
  const userDataList = await berryDashDb
    .select({
      id: berryDashUserData.id,
      saveData: berryDashUserData.saveData,
      legacyHighScore: berryDashUserData.legacyHighScore
    })
    .from(berryDashUserData)
    .execute()
  const completeUserList = userList.map(user => {
    const data = userDataList.find(d => d.id === user.id)
    return {
      ...user,
      ...(data ? data : {})
    }
  })

  const mapped = []
  for (const row of completeUserList) {
    const savedata = row.saveData ? JSON.parse(row.saveData) : null
    if (!savedata) continue

    let value = 0
    if (type === 4) {
      const berries = [
        'totalNormalBerries',
        'totalPoisonBerries',
        'totalSlowBerries',
        'totalUltraBerries',
        'totalSpeedyBerries',
        'totalCoinBerries',
        'totalRandomBerries',
        'totalAntiBerries',
        'totalGoldenBerries'
      ]
      value = berries.reduce(
        (acc, b) => acc + parseInt(savedata.gameStore?.[b] ?? 0, 10),
        0
      )
    } else if (type === 2) {
      value = parseInt(savedata.bird?.customIcon?.balance ?? 0, 10)
    } else if (type === 3) {
      value = parseInt(String(row.legacyHighScore ?? 0), 10)
    } else {
      value = parseInt(savedata.gameStore?.[requestValue] ?? 0, 10)
    }
    if (value <= 0) continue

    const customIcon = savedata.bird?.customIcon?.selected ?? null

    mapped.push({
      id: row.id,
      username: row.username,
      value,
      icon: customIcon ? 1 : savedata.bird?.icon ?? 1,
      overlay: customIcon ? 0 : savedata.bird?.overlay ?? 0,
      birdColor: customIcon
        ? [255, 255, 255]
        : savedata.settings?.colors?.icon ?? [255, 255, 255],
      overlayColor: customIcon
        ? [255, 255, 255]
        : savedata.settings?.colors?.overlay ?? [255, 255, 255],
      customIcon
    })
  }

  return mapped.sort((a, b) => b.value - a.value)
}

const leaderboardRoutes = (
  [
    [0, 'score'],
    [2, 'coin'],
    [3, 'legacy'],
    [4, 'total']
  ] as const
).map(([type, name]) =>
  defineRoute(
    'get',
    `/leaderboard/${name}`,
    {
      detail: {
        description: `The endpoint for getting the ${name} leaderboards.`,
        tags: ['Leaderboards']
      },
      response: leaderboardResponse
    },
    async () => ({
      success: true as const,
      message: null,
      data: await loadLeaderboard(type, 'highScore')
    })
  )
)

export const routes = [
  ...leaderboardRoutes,
  defineRoute(
    'get',
    '/leaderboard/berry',
    {
      detail: {
        description:
          'The endpoint for getting the berry leaderboards.' +
          intNotStr('berry'),
        tags: ['Leaderboards']
      },
      query: t.Object({
        berry: t.String({
          examples: ['0', '1', '2', '3', '4', '5', '6', '7', '8']
        })
      }),
      response: leaderboardResponse
    },
    async ({ query }) => ({
      success: true as const,
      message: null,
      data: await loadLeaderboard(
        1,
        berryRequestValue(query.berry ? parseInt(query.berry, 10) : 0)
      )
    })
  )
]

export const legacyRoutes = ['score', 'berry', 'coin', 'legacy', 'total'].map(
  name =>
    defineRoute(
      'get',
      `/leaderboards/${name}`,
      {
        detail: { hide: true },
        response: { 302: t.Null() }
      },
      ({ query, redirect }) =>
        redirect(
          `/api/berrydash/leaderboard/${name}?${new URLSearchParams(query)}`
        )
    )
)
