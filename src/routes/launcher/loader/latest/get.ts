import { defineRoute } from '../../../../lib/route'
import { PlainText } from '../../../../lib/schemas'

export const route = defineRoute(
  'get',
  '/loader/latest',
  {
    detail: { hide: true },
    response: { 200: PlainText('The loader version, or `-1`') }
  },
  () => '-1'
)
