import { success } from '../../../../lib/util'
import { getMultiplayerStats } from '../../../../websocket'

export const handler = async () => success(getMultiplayerStats())
