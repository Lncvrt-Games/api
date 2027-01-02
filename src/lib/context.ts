import { Context } from 'elysia'

export type RequestContext = Pick<
  Context,
  'body' | 'headers' | 'query' | 'request' | 'set'
> & { params: Record<string, any> }
