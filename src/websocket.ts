import { Elysia } from 'elysia'
import { ElysiaWS } from 'elysia/ws'
import { randomBytes } from 'node:crypto'
import { and, desc, eq } from 'drizzle-orm'
import { checkAuthorization } from './lib/auth'
import { gamesDb, berryDashDb } from './lib/db'
import { berryDashChats, berryDashUserData, users } from './lib/tables'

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

export const websocket = new Elysia().ws('/ws', {
  maxPayloadLength: 10 * 1024 * 1024,
  open (ws) {
    clients.add(ws)
  },
  async message (ws, message: any) {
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
        const ip = ws.remoteAddress
        const authResult = await checkAuthorization(
          message.auth as string,
          gamesDb,
          ip
        )

        if (!authResult.valid) {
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

        const userResult = await gamesDb
          .select({
            username: users.username,
            admin: users.admin,
            token: users.token
          })
          .from(users)
          .where(eq(users.id, userId))
          .execute()

        if (userResult.length !== 1) {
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
          ws.send({
            type: 'multiplayer_join_response',
            accepted: false,
            denyReason: 'You are already playing on the multiplayer server!',
            id: null,
            players: null
          })
          return
        }

        const currentUserData = await berryDashDb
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
          const playerUserData = await berryDashDb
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

          const playerInfo = await gamesDb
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

          const ip = ws.remoteAddress
          const authResult = await checkAuthorization(
            message.data.auth as string,
            gamesDb,
            ip
          )
          if (!authResult.valid) {
            return
          }
          const userId = authResult.id
          const time = Math.floor(Date.now() / 1000)

          const result = await berryDashDb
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
                continue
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
        }
      } else if (message.type == 'delete') {
        if (
          message.kind &&
          message.kind == 'chatroom_message' &&
          message.data &&
          message.data.id &&
          message.data.auth
        ) {
          const ip = ws.remoteAddress
          const authResult = await checkAuthorization(
            message.data.auth as string,
            gamesDb,
            ip
          )
          if (!authResult.valid) {
            return
          }
          const userId = authResult.id
          const time = Math.floor(Date.now() / 1000)

          const result = await berryDashDb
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
            const chatRows = await berryDashDb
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

            if (!chatRows.reverse()[0]) {
              for (const client of clients) {
                if (!clientInfo.some(clientInfo => clientInfo.Id === client.id))
                  continue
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
              return
            }
            const chat = chatRows[0]

            const userData = await berryDashDb
              .select({
                legacyHighScore: berryDashUserData.legacyHighScore,
                saveData: berryDashUserData.saveData
              })
              .from(berryDashUserData)
              .where(eq(berryDashUserData.id, chat.userId))
              .limit(1)
              .execute()
            if (!userData[0]) {
              for (const client of clients) {
                if (!clientInfo.some(clientInfo => clientInfo.Id === client.id))
                  continue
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
              return
            }

            const userInfo = await gamesDb
              .select({ username: users.username })
              .from(users)
              .where(eq(users.id, chat.userId))
              .limit(1)
              .execute()

            let savedata = JSON.parse(userData[0].saveData)

            for (const client of clients) {
              if (!clientInfo.some(clientInfo => clientInfo.Id === client.id))
                continue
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

          const ip = ws.remoteAddress
          const authResult = await checkAuthorization(
            message.data.auth as string,
            gamesDb,
            ip
          )
          if (!authResult.valid) {
            return
          }
          const userId = authResult.id
          const time = Math.floor(Date.now() / 1000)

          const insert = await berryDashDb
            .insert(berryDashChats)
            .values({
              userId,
              content: btoa(message.data.content as string),
              timestamp: time
            })
            .execute()

          const userData = await berryDashDb
            .select({
              legacyHighScore: berryDashUserData.legacyHighScore,
              saveData: berryDashUserData.saveData
            })
            .from(berryDashUserData)
            .where(eq(berryDashUserData.id, userId))
            .limit(1)
            .execute()
          if (!userData[0]) {
            return
          }

          const userInfo = await gamesDb
            .select({ username: users.username })
            .from(users)
            .where(eq(users.id, userId))
            .limit(1)
            .execute()
          if (!userInfo[0]) {
            return
          }

          let savedata = JSON.parse(userData[0].saveData)

          for (const client of clients) {
            if (!clientInfo.some(clientInfo => clientInfo.Id === client.id))
              continue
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
        }
      } else if (message.type == 'info_request') {
        if (message.kind && message.kind == 'chatroom_messages') {
          const chats = await berryDashDb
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
            const userData = await berryDashDb
              .select({
                legacyHighScore: berryDashUserData.legacyHighScore,
                saveData: berryDashUserData.saveData
              })
              .from(berryDashUserData)
              .where(eq(berryDashUserData.id, chat.userId))
              .limit(1)
              .execute()
            if (!userData[0]) continue

            const userInfo = await gamesDb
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
  }
})

export const broadcastToChatroom = (payload: Record<string, unknown>) => {
  const body = JSON.stringify(payload)
  for (const client of clients) {
    if (!clientInfo.some(info => info.Id === client.id)) continue
    client.send(body)
  }
}

export const getMultiplayerStats = () => ({ ...multiplayerData })
