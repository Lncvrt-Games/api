import { Elysia } from 'elysia'
import { cors } from '@elysiajs/cors'
import openapi from '@elysiajs/openapi'
import { signResponse } from './lib/route'
import { websocket } from './websocket'
import { accountRoutes } from './routes/account'
import { berryDashRoutes } from './routes/berrydash'
import { geometryRaysRoutes } from './routes/geometry-rays'
import { launcherRoutes } from './routes/launcher'
import { miscRoutes, newgroundsRoutes, verifyCodeRoutes } from './routes/misc'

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
      methods: ['GET', 'POST', 'PUT', 'DELETE'],
      exposeHeaders: '*'
    })
  )
  .use(
    openapi({
      path: '/docs',
      documentation: {
        info: {
          title: 'Lncvrt Games API',
          description:
            'This is the official documentation for the Lncvrt Games API!',
          version: '1.0.0'
        },
        externalDocs: {
          description: 'GitHub source',
          url: 'https://github.com/Lncvrt-Games/api'
        }
      }
    })
  )
  .mapResponse(({ responseValue, set }) => signResponse(responseValue, set))
  .use(websocket)
  .use(verifyCodeRoutes)
  .use(miscRoutes)
  .use(launcherRoutes)
  .use(accountRoutes)
  .use(berryDashRoutes)
  .use(geometryRaysRoutes)
  .use(newgroundsRoutes)
  .all(
    '*',
    ({ set }) => {
      set.status = 404
      return {
        success: false,
        message:
          'No endpoint found (are you using the correct request method?)',
        data: null
      }
    },
    { detail: { hide: true } }
  )

app.listen(3342)

console.log(
  `Lncvrt API Server started on http://${app.server?.hostname}:${app.server?.port}/api/`
)
