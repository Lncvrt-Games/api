import { Elysia, t, TSchema } from 'elysia'
import { cors } from '@elysiajs/cors'
import { ElysiaWS } from 'elysia/dist/ws'
import { getDatabaseConnection, jsonResponse } from './lib/util'
import dotenv from 'dotenv'
import swagger from '@elysiajs/swagger'
import { berryDashChats, berryDashUserData, users } from './lib/tables'
import { and, desc, eq } from 'drizzle-orm'
import { checkAuthorization } from './lib/auth'
import { randomBytes } from 'node:crypto'

import { handler as getVerifyCodeHandler } from './routes/get-verify-code'

import { handler as canLoadClientHandler } from './routes/can-load-client'

import { handler as launcherModsGetHandler } from './routes/launcher/mods/get'
import { handler as launcherVersionsHandler } from './routes/launcher/versions/get'
import { handler as launcherLatestHandler } from './routes/launcher/latest/get'
import { handler as launcherUpdateHandler } from './routes/launcher/update/get'
import { handler as launcherDownloadHandler } from './routes/launcher/download/get'
import { handler as launcherLoaderLatestHandler } from './routes/launcher/loader/latest/get'
import { handler as launcherCanSkipUpdateGetHandler } from './routes/launcher/can-skip-update/get'

import { handler as accountLoginPostHandler } from './routes/account/login/post'
import { handler as accountRegisterPostHandler } from './routes/account/register/post'
import { handler as accountChangeUsernamePostHandler } from './routes/account/change-username/post'
import { handler as accountChangePasswordPostHandler } from './routes/account/change-password/post'
import { handler as accountForgotUsernamePostHandler } from './routes/account/forgot-username/post'
import { handler as accountForgotPasswordPostHandler } from './routes/account/forgot-password/post'
import { handler as accountResetPasswordPostHandler } from './routes/account/reset-password/post'

import { handler as berryDashLatestVersionGetHandler } from './routes/berrydash/latest-version/get'

import { handler as berrydashLeaderboardGetHandler } from './routes/berrydash/leaderboard/get'

import { handler as berrydashProfilePostsDeleteHandler } from './routes/berrydash/profile/posts/delete'
import { handler as berrydashProfilePostsGetHandler } from './routes/berrydash/profile/posts/get'
import { handler as berrydashProfilePostsPostHandler } from './routes/berrydash/profile/posts/post'
import { handler as berrydashProfilePostsPutHandler } from './routes/berrydash/profile/posts/put'

import { handler as berryDashIconMarketplaceGetHandler } from './routes/berrydash/icon-marketplace/get'
import { handler as berryDashIconMarketplacePostHandler } from './routes/berrydash/icon-marketplace/post'
import { handler as berryDashIconMarketplaceUploadPostHandler } from './routes/berrydash/icon-marketplace/upload/post'
import { handler as berryDashIconMarketplaceIconGetHandler } from './routes/berrydash/icon-marketplace/icon/get'

import { handler as berryDashAccountGetHandler } from './routes/berrydash/account/get'
import { handler as berryDashAccountSaveGetHandler } from './routes/berrydash/account/save/get'
import { handler as berryDashAccountSavePostHandler } from './routes/berrydash/account/save/post'

import { handler as berryDashChatroomReportPostHandler } from './routes/berrydash/chatroom/report/post'

import { handler as berryDashSplashTextGetHandler } from './routes/berrydash/splash-text/get'
import { handler as berryDashSplashTextPostHandler } from './routes/berrydash/splash-text/post'

import { handler as berryDashRenderIconGetHandler } from './routes/berrydash/render-icon/get'

import { handler as geometryRaysChatroomGetHandler } from './routes/geometry-rays/chatroom/get'
import { handler as geometryRaysLevelGetHandler } from './routes/geometry-rays/level/get'
import { handler as geometryRaysLevelPacksGetHandler } from './routes/geometry-rays/level-packs/get'
import { handler as geometryRaysLatestVersionGetHandler } from './routes/geometry-rays/latest-version/get'
import { handler as geometryRaysLinkAccountPostHandler } from './routes/geometry-rays/link-account/post'
import { handler as geometryRaysUnlinkAccountPostHandler } from './routes/geometry-rays/unlink-account/get'
import { handler as geometryRaysChatroomUploadPostHandler } from './routes/geometry-rays/chatroom/upload/post'
import { handler as geometryRaysLevelsGetHandler } from './routes/geometry-rays/levels/get'
import { handler as geometryRaysAccountSaveGetHandler } from './routes/geometry-rays/account/save/get'
import { handler as geometryRaysAccountSavePostHandler } from './routes/geometry-rays/account/save/post'
import { handler as geometryRaysVoteLevelGetHandler } from './routes/geometry-rays/vote-level/get'

import {
  newgroundsInfoHandler,
  newgroundsInfoSchema
} from './routes/newgrounds/info/get'

dotenv.config({ quiet: true })

const intNotStr = (name: string) => {
  return (
    '\n\n**The type for parameter `' +
    name +
    '` is actually a `number`, but it shows as a `string` here.**'
  )
}

const boolNotStr = (name: string) => {
  return (
    '\n\n**The type for parameter `' +
    name +
    '` is actually a `boolean`, but it shows as a `string` here.**'
  )
}

const app = new Elysia({
  prefix: '/api',
  websocket: {
    idleTimeout: 10,
    maxPayloadLength: 8192
  }
})
  .use(
    cors({
      origin: '*',
      methods: ['POST', 'GET'],
      exposeHeaders: '*'
    })
  )
  .use(
    swagger({
      path: '/docs',
      documentation: {
        info: {
          title: 'Lncvrt Games API',
          description:
            'This is the official documentation for the Lncvrt Games API!',
          version: '1.0.0'
        }
      }
    })
  )

interface ClientInfoData {
  Id: string
  SceneName: string
  LastSceneName: string | null
  Requester: string
  ClientVersion: string
  ClientPlatform: string
}

interface MultiplayerClient {
  Id: string
  PosX: number
  PosY: number
  Flipped: boolean
  Paused: boolean
  FlaggedReason: string | null
  Token: string
  Username: string
  UserID: number
  Admin: boolean
  Platform: number | null
  JoinTimestamp: number
}

interface MultiplayerBerry {
  Id: string
  Type: string
  Timestamp: number
  PosX: number
}

const clients = new Set<ElysiaWS>()
let clientInfo: ClientInfoData[] = []
let multiplayerClients: MultiplayerClient[] = []
let multiplayerBerries: MultiplayerBerry[] = []
let multiplayerData = {
  score: 0,
  attempts: 0
}

setInterval(async () => {
  if (multiplayerClients.length == 0) return
  let berry = ''
  const spawnProbability = Math.random()
  const id = randomBytes(16).toString('hex')
  if (spawnProbability <= 0.575) {
    berry = 'NormalBerry'
  } else if (spawnProbability <= 0.75) {
    berry = 'PoisonBerry'
  } else if (spawnProbability <= 0.85) {
    berry = 'SlowBerry'
  } else if (spawnProbability <= 0.95) {
    berry = 'UltraBerry'
  } else {
    berry = 'RandomBerry'
  }
  const time = Date.now()
  const posX = Math.random()
  const data: MultiplayerBerry = {
    Id: id,
    Type: berry,
    Timestamp: time,
    PosX: posX
  }
  const cutoff = time - 60_000
  multiplayerBerries = multiplayerBerries.filter(b => b.Timestamp >= cutoff)
  multiplayerBerries.push(data)

  for (const multiplayerClientInfo of multiplayerClients) {
    const client = Array.from(clients).find(
      client => client.id === multiplayerClientInfo.Id
    )
    if (!client) continue
    client.send({
      type: 'multiplayer_berry_spawn',
      id,
      berryType: berry,
      posX,
      timestamp: time
    })
  }
}, 1000)

app.ws('/ws', {
  maxPayloadLength: 10 * 1024 * 1024,
  open (ws) {
    clients.add(ws)
    // console.log(ws.id, 'connected')
  },
  async message (ws, message: any) {
    console.log('received:', message, 'from', ws.id)
    if (message == 'ping') ws.send('ping')
    if (message.type) {
      if (
        message.type == 'multiplayer_berry_collect' &&
        message.id !== undefined
      ) {
        const multiplayerInfo = multiplayerClients.find(
          client => client.Id == ws.id
        )
        if (!multiplayerInfo) return
        const index = multiplayerClients.findIndex(client => client.Id == ws.id)
        if (index === -1) return
        multiplayerBerries = multiplayerBerries.filter(b => b.Id !== message.id)
        for (const multiplayerClientInfo of multiplayerClients) {
          if (ws.id == multiplayerClientInfo.Id) continue
          const client = Array.from(clients).find(
            client => client.id === multiplayerClientInfo.Id
          )
          if (!client) continue
          client.send({
            type: 'multiplayer_berry_collect',
            id: message.id
          })
        }
      } else if (message.type == 'multiplayer_player_unpause') {
        const multiplayerInfo = multiplayerClients.find(
          client => client.Id == ws.id
        )
        if (!multiplayerInfo) return
        multiplayerInfo.Paused = false
        const index = multiplayerClients.findIndex(client => client.Id == ws.id)
        if (index === -1) return
        multiplayerClients[index] = multiplayerInfo
        for (const multiplayerClientInfo of multiplayerClients) {
          if (ws.id == multiplayerClientInfo.Id) continue
          const client = Array.from(clients).find(
            client => client.id === multiplayerClientInfo.Id
          )
          if (!client) continue
          client.send({
            type: 'multiplayer_player_unpause',
            id: multiplayerInfo.UserID
          })
        }
      } else if (message.type == 'multiplayer_player_pause') {
        const multiplayerInfo = multiplayerClients.find(
          client => client.Id == ws.id
        )
        if (!multiplayerInfo) return
        multiplayerInfo.Paused = true
        const index = multiplayerClients.findIndex(client => client.Id == ws.id)
        if (index === -1) return
        multiplayerClients[index] = multiplayerInfo
        for (const multiplayerClientInfo of multiplayerClients) {
          if (ws.id == multiplayerClientInfo.Id) continue
          const client = Array.from(clients).find(
            client => client.id === multiplayerClientInfo.Id
          )
          if (!client) continue
          client.send({
            type: 'multiplayer_player_pause',
            id: multiplayerInfo.UserID
          })
        }
      } else if (
        message.type == 'multiplayer_player_move' &&
        message.x !== undefined &&
        message.y !== undefined &&
        message.f !== undefined
      ) {
        const multiplayerInfo = multiplayerClients.find(
          client => client.Id == ws.id
        )
        if (!multiplayerInfo) return
        multiplayerInfo.PosX = Number(message.x)
        multiplayerInfo.PosY = Number(message.y)
        multiplayerInfo.Flipped = Boolean(message.f)
        const index = multiplayerClients.findIndex(client => client.Id == ws.id)
        if (index === -1) return
        multiplayerClients[index] = multiplayerInfo
        for (const multiplayerClientInfo of multiplayerClients) {
          if (ws.id == multiplayerClientInfo.Id) continue
          const client = Array.from(clients).find(
            client => client.id === multiplayerClientInfo.Id
          )
          if (!client) continue
          client.send({
            type: 'multiplayer_player_move',
            id: multiplayerInfo.UserID,
            x: Number(message.x),
            y: Number(message.y),
            f: Boolean(message.f)
          })
        }
      } else if (message.type == 'multiplayer_leave') {
        const multiplayerInfo = multiplayerClients.find(
          client => client.Id == ws.id
        )
        if (!multiplayerInfo) return
        multiplayerClients = multiplayerClients.filter(
          client => client.Id !== ws.id
        )
        for (const multiplayerClientInfo of multiplayerClients) {
          if (ws.id == multiplayerClientInfo.Id) continue
          const client = Array.from(clients).find(
            client => client.id === multiplayerClientInfo.Id
          )
          if (!client) continue
          client.send({
            type: 'multiplayer_player_leave',
            id: multiplayerInfo.UserID
          })
        }
      } else if (
        message.type == 'multiplayer_stats' &&
        message.scoreDelta !== undefined &&
        message.attemptsDelta !== undefined
      ) {
        const multiplayerInfo = multiplayerClients.find(
          client => client.Id == ws.id
        )
        if (!multiplayerInfo) return
        const scoreDelta = Number(message.scoreDelta)
        const attemptsDelta = Number(message.attemptsDelta)
        if (
          !Number.isSafeInteger(scoreDelta) ||
          !Number.isSafeInteger(attemptsDelta) ||
          attemptsDelta < 0
        )
          return
        multiplayerData.score += scoreDelta
        multiplayerData.attempts += attemptsDelta
        for (const multiplayerClientInfo of multiplayerClients) {
          const client = Array.from(clients).find(
            client => client.id === multiplayerClientInfo.Id
          )
          if (!client) continue
          client.send({
            type: 'multiplayer_global_stats',
            score: multiplayerData.score,
            attempts: multiplayerData.attempts
          })
        }
      } else if (message.type == 'multiplayer_player_death') {
        const multiplayerInfo = multiplayerClients.find(
          client => client.Id == ws.id
        )
        if (!multiplayerInfo) return
        for (const multiplayerClientInfo of multiplayerClients) {
          if (ws.id == multiplayerClientInfo.Id) continue
          const client = Array.from(clients).find(
            client => client.id === multiplayerClientInfo.Id
          )
          if (!client) continue
          client.send({
            type: 'multiplayer_player_death',
            id: multiplayerInfo.UserID
          })
        }
      } else if (message.type == 'multiplayer_join_request' && message.auth) {
        const dbInfo0 = getDatabaseConnection(0)
        const dbInfo1 = getDatabaseConnection(1)

        if (!dbInfo0 || !dbInfo1) {
          ws.send({
            type: 'multiplayer_join_response',
            accepted: false,
            denyReason: 'Unable to authenticate',
            key: null,
            players: []
          })
          return
        }

        const { connection: connection0, db: db0 } = dbInfo0
        const { connection: connection1, db: db1 } = dbInfo1

        const ip = ws.remoteAddress
        const authResult = await checkAuthorization(
          message.auth as string,
          db0,
          ip
        )

        if (!authResult.valid) {
          connection0.end()
          connection1.end()
          ws.send({
            type: 'multiplayer_join_response',
            accepted: false,
            denyReason: 'Unable to authenticate',
            id: null,
            players: []
          })
          return
        }

        const userId = authResult.id

        const userResult = await db0
          .select({
            username: users.username,
            admin: users.admin,
            token: users.token
          })
          .from(users)
          .where(eq(users.id, userId))
          .execute()

        if (userResult.length !== 1) {
          connection0.end()
          connection1.end()
          ws.send({
            type: 'multiplayer_join_response',
            accepted: false,
            denyReason: 'Unable to authenticate',
            id: null,
            players: null
          })
          return
        }

        if (multiplayerClients.find(p => p.UserID == userId)) {
          connection0.end()
          connection1.end()
          ws.send({
            type: 'multiplayer_join_response',
            accepted: false,
            denyReason: 'You are already playing on the multiplayer server!',
            id: null,
            players: null
          })
          return
        }

        const currentUserData = await db1
          .select({
            saveData: berryDashUserData.saveData
          })
          .from(berryDashUserData)
          .where(eq(berryDashUserData.id, userId))
          .execute()

        const currentSavedata = currentUserData[0]?.saveData
          ? JSON.parse(currentUserData[0].saveData)
          : null

        if (!currentSavedata) {
          connection0.end()
          connection1.end()
          ws.send({
            type: 'multiplayer_join_response',
            accepted: false,
            denyReason: 'Unable to load save data',
            id: null,
            players: null
          })
          return
        }

        const currentCustomIcon =
          currentSavedata.bird?.customIcon?.selected ?? null
        const currentIcon = currentCustomIcon
          ? 0
          : currentSavedata.bird?.icon ?? 1
        const currentOverlay = currentCustomIcon
          ? 1
          : currentSavedata.bird?.overlay ?? 0
        const currentIconColor = currentCustomIcon
          ? [255, 255, 255]
          : currentSavedata?.settings?.colors?.icon ?? [255, 255, 255]
        const currentOverlayColor = currentCustomIcon
          ? [255, 255, 255]
          : currentSavedata?.settings?.colors?.overlay ?? [255, 255, 255]

        const players: any = []
        for (const marketplaceInfo of multiplayerClients) {
          const playerUserData = await db1
            .select({
              saveData: berryDashUserData.saveData
            })
            .from(berryDashUserData)
            .where(eq(berryDashUserData.id, marketplaceInfo.UserID))
            .execute()

          const playerSavedata = playerUserData[0]?.saveData
            ? JSON.parse(playerUserData[0].saveData)
            : null

          if (!playerSavedata) continue

          const playerInfo = await db0
            .select({
              username: users.username,
              admin: users.admin
            })
            .from(users)
            .where(eq(users.id, marketplaceInfo.UserID))
            .execute()

          if (playerInfo.length !== 1) continue

          const playerCustomIcon =
            playerSavedata.bird?.customIcon?.selected ?? null
          const playerIcon = playerCustomIcon
            ? 0
            : playerSavedata.bird?.icon ?? 1
          const playerOverlay = playerCustomIcon
            ? 1
            : playerSavedata.bird?.overlay ?? 0
          const playerIconColor = playerCustomIcon
            ? [255, 255, 255]
            : playerSavedata?.settings?.colors?.icon ?? [255, 255, 255]
          const playerOverlayColor = playerCustomIcon
            ? [255, 255, 255]
            : playerSavedata?.settings?.colors?.overlay ?? [255, 255, 255]

          players.push({
            id: marketplaceInfo.UserID,
            userId: marketplaceInfo.UserID,
            username: playerInfo[0].username,
            admin: playerInfo[0].admin,
            timestamp: marketplaceInfo.JoinTimestamp,
            posX: marketplaceInfo.PosX,
            posY: marketplaceInfo.PosY,
            flipped: marketplaceInfo.Flipped,
            paused: marketplaceInfo.Paused,
            iconData: {
              icon: playerIcon,
              overlay: playerOverlay,
              iconColor: playerIconColor,
              overlayColor: playerOverlayColor,
              customIcon: playerCustomIcon ?? ''
            }
          })
        }

        const time = Date.now()
        const newClient: MultiplayerClient = {
          Id: ws.id,
          PosX: 0,
          PosY: -1,
          Flipped: false,
          Paused: false,
          FlaggedReason: null,
          Token: userResult[0].token,
          Username: userResult[0].username,
          UserID: userId,
          Admin: userResult[0].admin,
          Platform: null,
          JoinTimestamp: time
        }
        multiplayerClients.push(newClient)

        ws.send({
          type: 'multiplayer_join_response',
          accepted: true,
          denyReason: null,
          players,
          multiplayerBerries: multiplayerBerries.map(b => ({
            id: b.Id,
            berryType: b.Type,
            posX: b.PosX,
            timestamp: b.Timestamp
          })),
          multiplayerData
        })

        for (const existingClient of multiplayerClients) {
          if (ws.id === existingClient.Id) continue

          const clientSocket = Array.from(clients).find(
            client => client.id === existingClient.Id
          )
          if (!clientSocket) continue

          clientSocket.send({
            type: 'multiplayer_player_join',
            id: userId,
            userId: userId,
            username: userResult[0].username,
            admin: userResult[0].admin,
            timestamp: time,
            posX: 0,
            posY: -1,
            flipped: false,
            paused: false,
            iconData: {
              icon: currentIcon,
              overlay: currentOverlay,
              iconColor: currentIconColor,
              overlayColor: currentOverlayColor,
              customIcon: currentCustomIcon ?? ''
            }
          })
        }

        connection0.end()
        connection1.end()
      } else if (message.type == 'connected_with_current_scene') {
        if (
          !message.sceneName ||
          !message.Requester ||
          !message.ClientVersion ||
          !message.ClientPlatform ||
          !message.timestamp
        )
          return
        const data: ClientInfoData = {
          Id: ws.id,
          SceneName: message.sceneName,
          LastSceneName: null,
          Requester: message.Requester,
          ClientVersion: message.ClientVersion,
          ClientPlatform: message.ClientPlatform
        }
        clientInfo.push(data)
      } else if (message.type == 'scene_change') {
        if (!message.to || !message.from) return
        const client = clientInfo.find(client => client.Id === ws.id)
        if (client) {
          client.SceneName = message.to
          client.LastSceneName = message.from
        }
      } else if (message.type == 'edit') {
        if (
          message.kind &&
          message.kind == 'chatroom_message' &&
          message.data &&
          message.data.id &&
          message.data.newContent &&
          message.data.auth
        ) {
          if (message.data.newContent.length > 256) {
            return
          }
          const dbInfo0 = getDatabaseConnection(0)
          const dbInfo1 = getDatabaseConnection(1)

          if (!dbInfo0 || !dbInfo1) return
          const { connection: connection0, db: db0 } = dbInfo0
          const { connection: connection1, db: db1 } = dbInfo1

          const ip = ws.remoteAddress
          const authResult = await checkAuthorization(
            message.data.auth as string,
            db0,
            ip
          )
          if (!authResult.valid) {
            connection0.end()
            connection1.end()
            return
          }
          const userId = authResult.id
          const time = Math.floor(Date.now() / 1000)

          const result = await db1
            .update(berryDashChats)
            .set({
              content: btoa(message.data.newContent),
              editedAt: time
            })
            .where(
              and(
                eq(berryDashChats.id, message.data.id as number),
                eq(berryDashChats.userId, userId)
              )
            )
            .execute()

          if (result[0].affectedRows == 1) {
            for (const client of clients) {
              if (!clientInfo.some(clientInfo => clientInfo.Id === client.id))
                return
              client.send(
                JSON.stringify({
                  for: message.type + ':' + message.kind,
                  data: {
                    id: message.data.id as number,
                    newContent: message.data.newContent as string,
                    editedAt: time
                  }
                })
              )
            }
          }

          connection0.end()
          connection1.end()
        }
      } else if (message.type == 'delete') {
        if (
          message.kind &&
          message.kind == 'chatroom_message' &&
          message.data &&
          message.data.id &&
          message.data.auth
        ) {
          const dbInfo0 = getDatabaseConnection(0)
          const dbInfo1 = getDatabaseConnection(1)

          if (!dbInfo0 || !dbInfo1) return
          const { connection: connection0, db: db0 } = dbInfo0
          const { connection: connection1, db: db1 } = dbInfo1

          const ip = ws.remoteAddress
          const authResult = await checkAuthorization(
            message.data.auth as string,
            db0,
            ip
          )
          if (!authResult.valid) {
            connection0.end()
            connection1.end()
            return
          }
          const userId = authResult.id
          const time = Math.floor(Date.now() / 1000)

          const result = await db1
            .update(berryDashChats)
            .set({
              deletedAt: time
            })
            .where(
              and(
                eq(berryDashChats.id, message.data.id as number),
                eq(berryDashChats.userId, userId)
              )
            )
            .execute()

          if (result[0].affectedRows == 1) {
            const chatRows = await db1
              .select({
                id: berryDashChats.id,
                content: berryDashChats.content,
                userId: berryDashChats.userId,
                timestamp: berryDashChats.timestamp,
                editedAt: berryDashChats.editedAt
              })
              .from(berryDashChats)
              .limit(50)
              .where(eq(berryDashChats.deletedAt, 0))
              .orderBy(desc(berryDashChats.id))
              .execute()

            if (!chatRows.reverse()[0])
              for (const client of clients) {
                if (!clientInfo.some(clientInfo => clientInfo.Id === client.id))
                  return
                client.send(
                  JSON.stringify({
                    for: message.type + ':' + message.kind,
                    data: {
                      id: message.data.id as number,
                      fillerMessage: null
                    }
                  })
                )
              }
            const chat = chatRows[0]

            const userData = await db1
              .select({
                legacyHighScore: berryDashUserData.legacyHighScore,
                saveData: berryDashUserData.saveData
              })
              .from(berryDashUserData)
              .where(eq(berryDashUserData.id, chat.userId))
              .limit(1)
              .execute()
            if (!userData[0])
              for (const client of clients) {
                if (!clientInfo.some(clientInfo => clientInfo.Id === client.id))
                  return
                client.send(
                  JSON.stringify({
                    for: message.type + ':' + message.kind,
                    data: {
                      id: message.data.id as number,
                      fillerMessage: null
                    }
                  })
                )
              }

            const userInfo = await db0
              .select({ username: users.username })
              .from(users)
              .where(eq(users.id, chat.userId))
              .limit(1)
              .execute()

            let savedata = JSON.parse(userData[0].saveData)

            for (const client of clients) {
              if (!clientInfo.some(clientInfo => clientInfo.Id === client.id))
                return
              client.send(
                JSON.stringify({
                  for: message.type + ':' + message.kind,
                  data: {
                    id: message.data.id as number,
                    fillerMessage: {
                      username: userInfo[0].username,
                      userId: chat.userId,
                      content: atob(chat.content),
                      id: chat.id,
                      icon: savedata?.bird?.icon ?? 1,
                      overlay: savedata?.bird?.overlay ?? 0,
                      birdColor: savedata?.settings?.colors?.icon ?? [
                        255, 255, 255
                      ],
                      overlayColor: savedata?.settings?.colors?.overlay ?? [
                        255, 255, 255
                      ],
                      customIcon: savedata?.bird?.customIcon?.selected ?? null,
                      timestamp: chat.timestamp,
                      editedAt: chat.editedAt
                    }
                  }
                })
              )
            }
          }

          connection0.end()
          connection1.end()
        }
      } else if (message.type == 'upload') {
        if (
          message.kind &&
          message.kind == 'chatroom_message' &&
          message.data &&
          message.data.content &&
          message.data.auth
        ) {
          if (
            message.data.content.length > 256 ||
            !/^[ a-zA-Z0-9!@#\$%\^&\*\(\)_\+\-=\[\]\{\};\':",\.<>\/\?\\\\|`~]+$/.test(
              message.data.content
            )
          )
            return
          const dbInfo0 = getDatabaseConnection(0)
          const dbInfo1 = getDatabaseConnection(1)

          if (!dbInfo0 || !dbInfo1) return
          const { connection: connection0, db: db0 } = dbInfo0
          const { connection: connection1, db: db1 } = dbInfo1

          const ip = ws.remoteAddress
          const authResult = await checkAuthorization(
            message.data.auth as string,
            db0,
            ip
          )
          if (!authResult.valid) {
            connection0.end()
            connection1.end()
            return
          }
          const userId = authResult.id
          const time = Math.floor(Date.now() / 1000)

          const insert = await db1
            .insert(berryDashChats)
            .values({
              userId,
              content: btoa(message.data.content as string),
              timestamp: time
            })
            .execute()

          const userData = await db1
            .select({
              legacyHighScore: berryDashUserData.legacyHighScore,
              saveData: berryDashUserData.saveData
            })
            .from(berryDashUserData)
            .where(eq(berryDashUserData.id, userId))
            .limit(1)
            .execute()
          if (!userData[0]) {
            connection0.end()
            connection1.end()
            return
          }

          const userInfo = await db0
            .select({ username: users.username })
            .from(users)
            .where(eq(users.id, userId))
            .limit(1)
            .execute()
          if (!userInfo[0]) {
            connection0.end()
            connection1.end()
            return
          }

          let savedata = JSON.parse(userData[0].saveData)

          for (const client of clients) {
            if (!clientInfo.some(clientInfo => clientInfo.Id === client.id))
              return
            client.send(
              JSON.stringify({
                for: message.type + ':' + message.kind,
                data: {
                  username: userInfo[0].username,
                  userId,
                  content: message.data.content as string,
                  id: insert[0].insertId,
                  icon: savedata?.bird?.icon ?? 1,
                  overlay: savedata?.bird?.overlay ?? 0,
                  birdColor: savedata?.settings?.colors?.icon ?? [
                    255, 255, 255
                  ],
                  overlayColor: savedata?.settings?.colors?.overlay ?? [
                    255, 255, 255
                  ],
                  customIcon: savedata?.bird?.customIcon?.selected ?? null,
                  timestamp: time,
                  editedAt: 0
                }
              })
            )
          }

          connection0.end()
          connection1.end()
        }
      } else if (message.type == 'info_request') {
        if (message.kind && message.kind == 'chatroom_messages') {
          const dbInfo0 = getDatabaseConnection(0)
          const dbInfo1 = getDatabaseConnection(1)

          if (!dbInfo0 || !dbInfo1)
            return ws.send(
              JSON.stringify({
                for: message.type + ':' + message.kind,
                success: false,
                message: 'Failed to get messages',
                data: null
              })
            )
          const { connection: connection0, db: db0 } = dbInfo0
          const { connection: connection1, db: db1 } = dbInfo1

          const chats = await db1
            .select({
              id: berryDashChats.id,
              content: berryDashChats.content,
              userId: berryDashChats.userId,
              timestamp: berryDashChats.timestamp,
              editedAt: berryDashChats.editedAt
            })
            .from(berryDashChats)
            .limit(50)
            .where(eq(berryDashChats.deletedAt, 0))
            .orderBy(desc(berryDashChats.id))
            .execute()

          let mapped: Record<string, unknown>[] = []
          for (const chat of chats.reverse()) {
            const userData = await db1
              .select({
                legacyHighScore: berryDashUserData.legacyHighScore,
                saveData: berryDashUserData.saveData
              })
              .from(berryDashUserData)
              .where(eq(berryDashUserData.id, chat.userId))
              .limit(1)
              .execute()
            if (!userData[0]) continue

            const userInfo = await db0
              .select({ username: users.username })
              .from(users)
              .where(eq(users.id, chat.userId))
              .limit(1)
              .execute()

            let savedata = JSON.parse(userData[0].saveData)

            mapped.push({
              username: userInfo[0].username,
              userId: chat.userId,
              content: atob(chat.content),
              id: chat.id,
              icon: savedata?.bird?.icon ?? 1,
              overlay: savedata?.bird?.overlay ?? 0,
              birdColor: savedata?.settings?.colors?.icon ?? [255, 255, 255],
              overlayColor: savedata?.settings?.colors?.overlay ?? [
                255, 255, 255
              ],
              customIcon: savedata?.bird?.customIcon?.selected ?? null,
              timestamp: chat.timestamp,
              editedAt: chat.editedAt
            })
          }

          connection0.end()
          connection1.end()

          ws.send(
            JSON.stringify({
              for: message.type + ':' + message.kind,
              success: true,
              message: null,
              data: mapped
            })
          )
        }
      }
    }
  },
  async close (ws) {
    clients.forEach(client => {
      if (client.id === ws.id) clients.delete(client)
    })
    clientInfo = clientInfo.filter(client => client.Id !== ws.id)

    const multiplayerInfo = multiplayerClients.find(
      client => client.Id == ws.id
    )
    if (multiplayerInfo) {
      multiplayerClients = multiplayerClients.filter(
        client => client.Id !== ws.id
      )
      for (const multiplayerClientInfo of multiplayerClients) {
        if (ws.id == multiplayerClientInfo.Id) continue
        const client = Array.from(clients).find(
          client => client.id === multiplayerClientInfo.Id
        )
        if (!client) continue
        client.send({
          type: 'multiplayer_player_leave',
          id: multiplayerInfo.UserID
        })
      }
    }

    // console.log(ws.id, 'disconnected')
  }
})

app.post('/get-verify-code', context => getVerifyCodeHandler(context), {
  detail: {
    hide: true //This endpoint can only be used by the website.
  },
  body: t.Object({
    token: t.String()
  }),
  headers: t.Object({
    'x-forwarded-for': t.Optional(
      t.String({
        hide: true
      })
    )
  })
})
app.get('/can-load-client', context => canLoadClientHandler(context), {
  headers: t.Object({
    'x-forwarded-for': t.Optional(
      t.String({
        hide: true
      })
    )
  })
})
app.get('/launcher/mods', context => launcherModsGetHandler(context), {
  detail: {
    description: 'The endpoint for getting mods for a version.',
    tags: ['Launcher']
  },
  query: t.Object({
    version: t.String()
  }),
  headers: t.Object({
    'x-forwarded-for': t.Optional(
      t.String({
        hide: true
      })
    ),
    clientplatform: t.String()
  })
})
app.get('/launcher/versions', context => launcherVersionsHandler(context), {
  detail: {
    description:
      'The endpoint for getting the launcher manifest.\n\nNote: if going to use the params, both must be provided at the same time.',
    tags: ['Launcher']
  },
  headers: t.Object({
    'x-forwarded-for': t.Optional(
      t.String({
        hide: true
      })
    ),
    clientplatform: t.Optional(t.String())
    // authorization: t.Optional(t.String())
  })
})
app.get('/launcher/latest', launcherLatestHandler, {
  detail: {
    description: 'The endpoint for getting the latest launcher version.',
    tags: ['Launcher']
  },
  headers: t.Object({
    'x-forwarded-for': t.Optional(
      t.String({
        hide: true
      })
    )
  })
})
app.get('/launcher/update', launcherUpdateHandler, {
  detail: {
    description: "The endpoint for getting the launcher's update data.",
    tags: ['Launcher']
  },
  query: t.Object({
    target: t.Optional(t.String()),
    arch: t.Optional(t.String()),
    currentVersion: t.Optional(t.String())
  }),
  headers: t.Object({
    'x-forwarded-for': t.Optional(
      t.String({
        hide: true
      })
    )
  })
})
app.get('/launcher/download', context => launcherDownloadHandler(context), {
  detail: {
    description:
      'The endpoint for getting download data\n\nMust have either `downloadId` or `downloadPath` provided.',
    tags: ['Launcher']
  },
  query: t.Object({
    versionId: t.Optional(t.String({ hide: true })),
    modId: t.Optional(t.String({ hide: true })),
    redirect: t.Optional(
      t.String({ description: 'If any value is set, it will redirect' })
    ),
    downloadId: t.Optional(t.String()),
    downloadPath: t.Optional(t.String())
  }),
  headers: t.Object({
    'x-forwarded-for': t.Optional(
      t.String({
        hide: true
      })
    )
  })
})
app.get('/launcher/loader/latest', launcherLoaderLatestHandler, {
  detail: {
    hide: true
  },
  headers: t.Object({
    'x-forwarded-for': t.Optional(
      t.String({
        hide: true
      })
    )
  })
})
app.get('/launcher/can-skip-update', launcherCanSkipUpdateGetHandler, {
  detail: {
    hide: true
  },
  headers: t.Object({
    'x-forwarded-for': t.Optional(
      t.String({
        hide: true
      })
    ),
    requester: t.Optional(t.String()),
    clientversion: t.Optional(t.String())
  })
})
app.post('/account/login', context => accountLoginPostHandler(context), {
  detail: {
    description:
      'The endpoint for logging into an account. This is also the endpoint for refreshing login.',
    tags: ['Accounts']
  },
  body: t.Object({
    username: t.String(),
    password: t.String()
  }),
  headers: t.Object({
    'x-forwarded-for': t.Optional(
      t.String({
        description:
          'Ignore this header. It cannot be set or overridden and is required for endpoints to work properly'
      })
    )
  })
})
app.post('/account/register', context => accountRegisterPostHandler(context), {
  detail: {
    description: 'The endpoint for registering an account.',
    tags: ['Accounts']
  },
  body: t.Object({
    token: t.Optional(t.String()),
    verifyCode: t.Optional(t.String()),
    username: t.String(),
    password: t.String(),
    email: t.String()
  }),
  headers: t.Object({
    'x-forwarded-for': t.Optional(
      t.String({
        description:
          'Ignore this header. It cannot be set or overridden and is required for endpoints to work properly'
      })
    )
  })
})
app.post(
  '/account/change-username',
  context => accountChangeUsernamePostHandler(context),
  {
    detail: {
      description: "The endpoint for changing the account's user name.",
      tags: ['Accounts']
    },
    body: t.Object({
      newUsername: t.String()
    }),
    headers: t.Object({
      authorization: t.String({
        description: 'This is your session token'
      }),
      'x-forwarded-for': t.Optional(
        t.String({
          description:
            'Ignore this header. It cannot be set or overridden and is required for endpoints to work properly'
        })
      )
    })
  }
)
app.post(
  '/account/change-password',
  context => accountChangePasswordPostHandler(context),
  {
    detail: {
      description: "The endpoint for changing the account's password.",
      tags: ['Accounts']
    },
    body: t.Object({
      newPassword: t.String()
    }),
    headers: t.Object({
      authorization: t.String({
        description: 'This is your session token'
      }),
      'x-forwarded-for': t.Optional(
        t.String({
          description:
            'Ignore this header. It cannot be set or overridden and is required for endpoints to work properly'
        })
      )
    })
  }
)
app.post('/account/forgot-username', accountForgotUsernamePostHandler, {
  detail: {
    description: 'The endpoint for retreiving the username for an account.',
    tags: ['Accounts']
  },
  body: t.Object({
    token: t.Optional(t.String()),
    verifyCode: t.Optional(t.String()),
    email: t.String()
  }),
  headers: t.Object({
    'x-forwarded-for': t.Optional(
      t.String({
        hide: true
      })
    )
  })
})
app.post('/account/forgot-password', accountForgotPasswordPostHandler, {
  detail: {
    description: 'The endpoint for retreiving the password for an account.',
    tags: ['Accounts']
  },
  body: t.Object({
    token: t.Optional(t.String()),
    verifyCode: t.Optional(t.String()),
    email: t.String()
  }),
  headers: t.Object({
    'x-forwarded-for': t.Optional(
      t.String({
        hide: true
      })
    )
  })
})
app.post('/account/reset-password', accountResetPasswordPostHandler, {
  detail: {
    hide: true
  },
  body: t.Object({
    token: t.Optional(t.String()),
    verifyCode: t.Optional(t.String()),
    code: t.String(),
    password: t.String()
  }),
  headers: t.Object({
    'x-forwarded-for': t.Optional(
      t.String({
        hide: true
      })
    )
  })
})
app.get('/berrydash/latest-version', berryDashLatestVersionGetHandler, {
  detail: {
    description: 'The endpoint for getting the latest berry dash version.',
    tags: ['Berry Dash']
  },
  headers: t.Object({
    'x-forwarded-for': t.Optional(
      t.String({
        hide: true
      })
    )
  })
})
app.get(
  '/berrydash/leaderboards/score',
  ({ query, redirect }) => {
    return redirect(
      `/api/berrydash/leaderboard/score?${new URLSearchParams(
        query
      ).toString()}`
    )
  },
  {
    detail: { hide: true }
  }
)
app.get(
  '/berrydash/leaderboards/berry',
  ({ query, redirect }) => {
    return redirect(
      `/api/berrydash/leaderboard/berry?${new URLSearchParams(
        query
      ).toString()}`
    )
  },
  {
    detail: { hide: true }
  }
)
app.get(
  '/berrydash/leaderboards/coin',
  ({ query, redirect }) => {
    return redirect(
      `/api/berrydash/leaderboard/coin?${new URLSearchParams(query).toString()}`
    )
  },
  {
    detail: { hide: true }
  }
)
app.get(
  '/berrydash/leaderboards/legacy',
  ({ query, redirect }) => {
    return redirect(
      `/api/berrydash/leaderboard/legacy?${new URLSearchParams(
        query
      ).toString()}`
    )
  },
  {
    detail: { hide: true }
  }
)
app.get(
  '/berrydash/leaderboards/total',
  ({ query, redirect }) => {
    return redirect(
      `/api/berrydash/leaderboard/total?${new URLSearchParams(
        query
      ).toString()}`
    )
  },
  {
    detail: { hide: true }
  }
)
app.get(
  '/berrydash/leaderboard/score',
  context => berrydashLeaderboardGetHandler(context, 0),
  {
    detail: {
      description: 'The endpoint for getting the score leaderboards.',
      tags: ['Berry Dash', 'Leaderboards']
    },
    headers: t.Object({
      'x-forwarded-for': t.Optional(
        t.String({
          description:
            'Ignore this header. It cannot be set or overridden and is required for endpoints to work properly'
        })
      )
    })
  }
)
app.get(
  '/berrydash/leaderboard/berry',
  context => berrydashLeaderboardGetHandler(context, 1),
  {
    detail: {
      description:
        'The endpoint for getting the berry leaderboards.' + intNotStr('berry'),
      tags: ['Berry Dash', 'Leaderboards']
    },
    query: t.Object({
      berry: t.String({ examples: ['0', '1', '2', '3', '4', '5', '6', '7'] })
    }),
    headers: t.Object({
      'x-forwarded-for': t.Optional(
        t.String({
          description:
            'Ignore this header. It cannot be set or overridden and is required for endpoints to work properly'
        })
      )
    })
  }
)
app.get(
  '/berrydash/leaderboard/coin',
  context => berrydashLeaderboardGetHandler(context, 2),
  {
    detail: {
      description: 'The endpoint for getting the coin leaderboards.',
      tags: ['Berry Dash', 'Leaderboards']
    },
    headers: t.Object({
      'x-forwarded-for': t.Optional(
        t.String({
          description:
            'Ignore this header. It cannot be set or overridden and is required for endpoints to work properly'
        })
      )
    })
  }
)
app.get(
  '/berrydash/leaderboard/legacy',
  context => berrydashLeaderboardGetHandler(context, 3),
  {
    detail: {
      description: 'The endpoint for getting the legacy leaderboards.',
      tags: ['Berry Dash', 'Leaderboards']
    },
    headers: t.Object({
      'x-forwarded-for': t.Optional(
        t.String({
          description:
            'Ignore this header. It cannot be set or overridden and is required for endpoints to work properly'
        })
      )
    })
  }
)
app.get(
  '/berrydash/leaderboard/total',
  context => berrydashLeaderboardGetHandler(context, 4),
  {
    detail: {
      description: 'The endpoint for getting the total leaderboards.',
      tags: ['Berry Dash', 'Leaderboards']
    },
    headers: t.Object({
      'x-forwarded-for': t.Optional(
        t.String({
          description:
            'Ignore this header. It cannot be set or overridden and is required for endpoints to work properly'
        })
      )
    })
  }
)
app.delete(
  '/berrydash/profile/posts',
  context => berrydashProfilePostsDeleteHandler(context),
  {
    detail: {
      description: 'This endpoint is for deleting a post.' + intNotStr('id'),
      tags: ['Berry Dash', 'Profiles']
    },
    query: t.Object({
      id: t.String()
    }),
    headers: t.Object({
      authorization: t.String({
        description: 'This is your session token'
      }),
      'x-forwarded-for': t.Optional(
        t.String({
          description:
            'Ignore this header. It cannot be set or overridden and is required for endpoints to work properly'
        })
      )
    })
  }
)
app.get(
  '/berrydash/profile/posts',
  context => berrydashProfilePostsGetHandler(context),
  {
    detail: {
      description:
        'This endpoint is for getting posts from a user.' + intNotStr('userId'),
      tags: ['Berry Dash', 'Profiles']
    },
    query: t.Object({
      userId: t.String()
    }),
    headers: t.Object({
      'x-forwarded-for': t.Optional(
        t.String({
          description:
            'Ignore this header. It cannot be set or overridden and is required for endpoints to work properly'
        })
      )
    })
  }
)
app.post(
  '/berrydash/profile/posts',
  context => berrydashProfilePostsPostHandler(context),
  {
    detail: {
      description: 'This endpoint is for uploading a new post.',
      tags: ['Berry Dash', 'Profiles']
    },
    body: t.Object({
      content: t.String()
    }),
    headers: t.Object({
      authorization: t.String({
        description: 'This is your session token'
      }),
      'x-forwarded-for': t.Optional(
        t.String({
          description:
            'Ignore this header. It cannot be set or overridden and is required for endpoints to work properly'
        })
      )
    })
  }
)
app.put(
  '/berrydash/profile/posts',
  context => berrydashProfilePostsPutHandler(context),
  {
    detail: {
      description:
        'This endpoint is for liking/disliking a post.' +
        intNotStr('id') +
        boolNotStr('likedQuery'),
      tags: ['Berry Dash', 'Profiles']
    },
    query: t.Object({
      id: t.String(),
      liked: t.String()
    }),
    headers: t.Object({
      authorization: t.String({
        description: 'This is your session token'
      }),
      'x-forwarded-for': t.Optional(
        t.String({
          description:
            'Ignore this header. It cannot be set or overridden and is required for endpoints to work properly'
        })
      )
    })
  }
)
app.get(
  '/berrydash/icon-marketplace',
  context => berryDashIconMarketplaceGetHandler(context),
  {
    detail: {
      description: 'The endpoint for getting the icon marketplace icons.',
      tags: ['Berry Dash', 'Icon Marketplace']
    },
    headers: t.Object({
      'x-forwarded-for': t.Optional(
        t.String({
          description:
            'Ignore this header. It cannot be set or overridden and is required for endpoints to work properly'
        })
      )
    })
  }
)
app.post(
  '/berrydash/icon-marketplace',
  context => berryDashIconMarketplacePostHandler(context),
  {
    detail: {
      description:
        'The endpoint for getting the icon marketplace icons with filters.\n\nPretty much none of the body types are correct.',
      tags: ['Berry Dash', 'Icon Marketplace']
    },
    body: t.Object({
      sortBy: t.String(),
      priceRangeEnabled: t.String(),
      priceRangeMin: t.String(),
      priceRangeMax: t.String(),
      searchForEnabled: t.String(),
      searchForValue: t.String(),
      onlyShowEnabled: t.String(),
      onlyShowValue: t.String(),
      currentIcons: t.String()
    }),
    headers: t.Object({
      authorization: t.Optional(
        t.String({
          description: 'This is your session token'
        })
      ),
      'x-forwarded-for': t.Optional(
        t.String({
          description:
            'Ignore this header. It cannot be set or overridden and is required for endpoints to work properly'
        })
      )
    })
  }
)
app.post(
  '/berrydash/icon-marketplace/upload',
  context => berryDashIconMarketplaceUploadPostHandler(context),
  {
    detail: {
      description:
        'The endpoint for uploading an icon to the icon marketplace.\n\n`verifyCode` or `token` must be provided.',
      tags: ['Berry Dash', 'Icon Marketplace']
    },
    body: t.Object({
      token: t.Optional(t.String()),
      verifyCode: t.Optional(t.String()),
      price: t.String(),
      name: t.String(),
      fileContent: t.String()
    }),
    headers: t.Object({
      authorization: t.String({
        description: 'This is your session token'
      }),
      'x-forwarded-for': t.Optional(
        t.String({
          description:
            'Ignore this header. It cannot be set or overridden and is required for endpoints to work properly'
        })
      )
    })
  }
)
app.get(
  '/berrydash/icon-marketplace/icon',
  context => berryDashIconMarketplaceIconGetHandler(context),
  {
    detail: {
      description: 'The endpoint for getting a specific icon marketplace icon.',
      tags: ['Berry Dash', 'Icon Marketplace']
    },
    query: t.Object({
      id: t.Optional(
        t.String(
          t.String({ description: 'The ID for the icon you want to get' })
        )
      ),
      ids: t.Optional(
        t.String(
          t.String({ description: 'The IDs for the icons you want to get' })
        )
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
    headers: t.Object({
      'x-forwarded-for': t.Optional(
        t.String({
          description:
            'Ignore this header. It cannot be set or overridden and is required for endpoints to work properly'
        })
      )
    })
  }
)
app.post(
  '/berrydash/chatroom/report',
  context => berryDashChatroomReportPostHandler(context),
  {
    detail: {
      description: 'The endpoint for getting a specific icon marketplace icon.',
      tags: ['Berry Dash', 'Chatroom']
    },
    body: t.Object({
      id: t.String(),
      reason: t.String()
    }),
    headers: t.Object({
      authorization: t.String({
        description: 'This is your session token'
      }),
      'x-forwarded-for': t.Optional(
        t.String({
          description:
            'Ignore this header. It cannot be set or overridden and is required for endpoints to work properly'
        })
      )
    })
  }
)
app.get('/berrydash/account', context => berryDashAccountGetHandler(context), {
  detail: {
    description: 'The endpoint for getting a list of users',
    tags: ['Berry Dash', 'Accounts']
  },
  query: t.Object({
    username: t.Optional(t.String()),
    id: t.Optional(t.String()),
    exact: t.Optional(t.String())
  }),
  headers: t.Object({
    'x-forwarded-for': t.Optional(
      t.String({
        description:
          'Ignore this header. It cannot be set or overridden and is required for endpoints to work properly'
      })
    )
  })
})
app.get(
  '/berrydash/account/save',
  context => berryDashAccountSaveGetHandler(context),
  {
    detail: {
      description:
        "The endpoint for getting the account's save file. The contents will fully replace the current save file entirely on the client.",
      tags: ['Berry Dash', 'Accounts']
    },
    headers: t.Object({
      authorization: t.String({
        description: 'This is your session token'
      }),
      'x-forwarded-for': t.Optional(
        t.String({
          description:
            'Ignore this header. It cannot be set or overridden and is required for endpoints to work properly'
        })
      )
    })
  }
)
app.post(
  '/berrydash/account/save',
  context => berryDashAccountSavePostHandler(context),
  {
    detail: {
      description:
        "The endpoint for overwriting the account's save file on the server.",
      tags: ['Berry Dash', 'Accounts']
    },
    body: t.Object({
      saveData: t.String()
    }),
    headers: t.Object({
      authorization: t.String({
        description: 'This is your session token'
      }),
      'x-forwarded-for': t.Optional(
        t.String({
          description:
            'Ignore this header. It cannot be set or overridden and is required for endpoints to work properly'
        })
      )
    })
  }
)
app.get('/berrydash/splash-text', berryDashSplashTextGetHandler, {
  detail: {
    description: 'The endpoint for getting splash texts.',
    tags: ['Berry Dash', 'Splash Texts']
  },
  headers: t.Object({
    'x-forwarded-for': t.Optional(
      t.String({
        hide: true
      })
    ),
    requester: t.Optional(t.String()),
    clientversion: t.Optional(t.String())
  })
})
app.post('/berrydash/splash-text', berryDashSplashTextPostHandler, {
  detail: {
    hide: true
  },
  body: t.Object({
    token: t.Optional(t.String()),
    verifyCode: t.Optional(t.String()),
    content: t.String()
  }),
  headers: t.Object({
    authorization: t.String(),
    'x-forwarded-for': t.Optional(
      t.String({
        hide: true
      })
    )
  })
})
app.get('/berrydash/render-icon', berryDashRenderIconGetHandler, {
  detail: {
    description: 'The endpoint for rendering icons like in-game.',
    tags: ['Berry Dash', 'Icons']
  },
  query: t.Object({
    icon: t.String(),
    overlay: t.String(),
    birdR: t.String(),
    birdG: t.String(),
    birdB: t.String(),
    overlayR: t.String(),
    overlayG: t.String(),
    overlayB: t.String()
  }),
  headers: t.Object({
    'x-forwarded-for': t.Optional(
      t.String({
        hide: true
      })
    )
  })
})
app.all(
  '*',
  () =>
    jsonResponse(
      {
        success: false,
        message:
          'No endpoint found (are you using the correct request method?)',
        data: null
      },
      404
    ),
  {
    headers: t.Object({
      'x-forwarded-for': t.Optional(
        t.String({
          description:
            'Ignore this header. It cannot be set or overridden and is required for endpoints to work properly'
        })
      )
    })
  }
)
app.get('/geometry-rays/chatroom', geometryRaysChatroomGetHandler, {
  detail: {
    description: 'The endpoint to get Geometry Rays chatroom messages',
    tags: ['Geometry Rays', 'Chatroom']
  }
})
app.get(
  '/geometry-rays/level/:id',
  context => geometryRaysLevelGetHandler(context),
  {
    detail: {
      description: 'The endpoint for getting a geometry rays level.',
      tags: ['Geometry Rays', 'Levels']
    },
    headers: t.Object({
      'x-forwarded-for': t.Optional(
        t.String({
          hide: true
        })
      )
    })
  }
)
app.get('/geometry-rays/level-packs', geometryRaysLevelPacksGetHandler, {
  detail: {
    description: 'The endpoint for getting geometry rays level packs.',
    tags: ['Geometry Rays', 'Levels']
  },
  headers: t.Object({
    'x-forwarded-for': t.Optional(
      t.String({
        hide: true
      })
    )
  })
})
app.get(
  '/geometry-rays/latest-version',
  context => geometryRaysLatestVersionGetHandler(context),
  {
    detail: {
      description: 'The endpoint for getting the latest geometry rays version.',
      tags: ['Geometry Rays']
    },
    headers: t.Object({
      'x-forwarded-for': t.Optional(
        t.String({
          hide: true
        })
      )
    }),
    query: t.Object({
      game: t.UnionEnum(['fyre', 'legacy', 'lncvrt-edition'])
    })
  }
)
app.post(
  '/geometry-rays/link-account',
  context => geometryRaysLinkAccountPostHandler(context),
  {
    detail: {
      description:
        'The endpoint for linking your geometry rays account to your lncvrt games account.',
      tags: ['Geometry Rays', 'Accounts']
    },
    headers: t.Object({
      authorization: t.String({
        description: 'This is your session token'
      }),
      'x-forwarded-for': t.Optional(
        t.String({
          hide: true
        })
      )
    }),
    body: t.Object({
      username: t.String(),
      password: t.String()
    })
  }
)
app.get(
  '/geometry-rays/unlink-account',
  context => geometryRaysUnlinkAccountPostHandler(context),
  {
    detail: {
      description:
        'The endpoint for unlinking your geometry rays account from your lncvrt games account.',
      tags: ['Geometry Rays', 'Accounts']
    },
    headers: t.Object({
      authorization: t.String({
        description: 'This is your session token'
      }),
      'x-forwarded-for': t.Optional(
        t.String({
          hide: true
        })
      )
    })
  }
)
app.post(
  '/geometry-rays/chatroom/upload',
  context => geometryRaysChatroomUploadPostHandler(context),
  {
    detail: {
      description: 'The endpoint for uploading chatroom messages.',
      tags: ['Geometry Rays', 'Chatroom']
    },
    headers: t.Object({
      authorization: t.String({
        description: 'This is your session token'
      }),
      'x-forwarded-for': t.Optional(
        t.String({
          hide: true
        })
      )
    }),
    body: t.Object({
      content: t.String()
    })
  }
)
app.get(
  '/geometry-rays/levels/:searchBy',
  context => geometryRaysLevelsGetHandler(context),
  {
    detail: {
      description: 'The endpoint for searching for multiple levels at once.',
      tags: ['Geometry Rays', 'Levels']
    },
    headers: t.Object({
      'x-forwarded-for': t.Optional(
        t.String({
          hide: true
        })
      )
    }),
    query: t.Object({
      search: t.Optional(
        t.String({
          description:
            'Required if `searchBy` is `name`, `creator`, `level-pack` or `list`.'
        })
      )
    }),
    params: t.Object({
      searchBy: t.String({
        enum: [
          'all',
          'name',
          'creator',
          'downloads',
          'recent',
          'likes',
          'level-pack',
          'featured',
          'list'
        ]
      }) as unknown as TSchema
    })
  }
)
app.get(
  '/geometry-rays/account/save',
  context => geometryRaysAccountSaveGetHandler(context),
  {
    detail: {
      description:
        "The endpoint for getting the account's save file. The contents will fully replace the current save file entirely on the client.",
      tags: ['Geometry Rays', 'Accounts']
    },
    headers: t.Object({
      authorization: t.String({
        description: 'This is your session token'
      }),
      'x-forwarded-for': t.Optional(
        t.String({
          description:
            'Ignore this header. It cannot be set or overridden and is required for endpoints to work properly'
        })
      )
    })
  }
)
app.post(
  '/geometry-rays/account/save',
  context => geometryRaysAccountSavePostHandler(context),
  {
    detail: {
      description:
        "The endpoint for overwriting the account's save file on the server.",
      tags: ['Geometry Rays', 'Accounts']
    },
    body: t.Object({
      saveData: t.String()
    }),
    headers: t.Object({
      authorization: t.String({
        description: 'This is your session token'
      }),
      'x-forwarded-for': t.Optional(
        t.String({
          description:
            'Ignore this header. It cannot be set or overridden and is required for endpoints to work properly'
        })
      )
    })
  }
)
app.get(
  '/geometry-rays/vote-level',
  context => geometryRaysVoteLevelGetHandler(context),
  {
    detail: {
      description:
        'The endpoint for liking or disliking a Geometry Rays level.',
      tags: ['Geometry Rays', 'Levels']
    },
    headers: t.Object({
      authorization: t.String({
        description: 'This is your session token'
      }),
      'x-forwarded-for': t.Optional(
        t.String({
          hide: true
        })
      )
    }),
    query: t.Object({
      id: t.String(),
      kind: t.UnionEnum(['like', 'dislike'])
    })
  }
)
app.get('/newgrounds/info/:id', newgroundsInfoHandler, newgroundsInfoSchema)

app.listen(3342)

console.log(
  `Lncvrt API Server started on http://${app.server?.hostname}:${app.server?.port}/api/`
)
