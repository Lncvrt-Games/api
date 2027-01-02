import axios from 'axios'
import { success } from '../../../lib/util'

export const handler = async () => {
  const request = await axios.get(
    'https://georays.puppet57.xyz/php-code/get-chats.php'
  )
  return success(
    request.data
      .trim()
      .split('\n')
      .filter((item: string) => {
        const [username, content] = item.split(': ')
        return (
          username &&
          content &&
          username.trim().length != 0 &&
          content.trim().length != 0
        )
      })
      .map((item: string) => {
        const [username, content] = item.split(': ')
        return {
          username,
          content
        }
      })
  )
}
