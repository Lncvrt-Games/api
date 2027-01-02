import { defineRoute } from '../lib/route'
import { PlainText } from '../lib/schemas'
import { t } from 'elysia'
import {
  isAllowedBerryDashDatabaseVersion,
  isAllowedBerryDashVersion,
  isBetaBerryDashVersion,
  isLatestBerryDashVersion
} from '../lib/berrydash'
import {
  isAllowedGRLEDatabaseVersion,
  isAllowedGRLEVersion,
  isBetaGRLEVersion,
  isLatestGRLEVersion
} from '../lib/geometryrayslncvrtedition'

const BERRY_DASH_ALLOWED_VERSIONS = ['1.0.0', '1.1.0']

export const route = defineRoute(
  'get',
  '/can-load-client',
  {
    headers: t.Object({
      requester: t.Optional(t.String()),
      clientversion: t.Optional(t.String())
    }),
    response: { 200: PlainText('A status code for the client') }
  },
  ({ headers }) => {
    const requester = headers.requester ?? '0'
    const clientVersion = headers.clientversion ?? '0'

    if (requester === 'BerryDashGodotClient') {
      const permissions = BERRY_DASH_ALLOWED_VERSIONS.includes(clientVersion)
        ? 'all'
        : 'client'
      return `${permissions};${BERRY_DASH_ALLOWED_VERSIONS.at(-1)}`
    }
    if (requester === 'GeometryRaysLEClient') {
      if (isLatestGRLEVersion(clientVersion)) return '1'
      if (isBetaGRLEVersion(clientVersion)) return '4'
      if (isAllowedGRLEVersion(clientVersion))
        return isAllowedGRLEDatabaseVersion(clientVersion) ? '2' : '3'
      return '-1'
    }
    if (isLatestBerryDashVersion(clientVersion)) return '1'
    if (isBetaBerryDashVersion(clientVersion)) return '4'
    if (isAllowedBerryDashVersion(clientVersion))
      return isAllowedBerryDashDatabaseVersion(clientVersion) ? '2' : '3'
    return '-1'
  }
)
