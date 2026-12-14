import config from '@payload-config'
import { getPayload } from 'payload'

/**
 * Every server component calls this. Payload caches the instance, so repeated
 * calls in one request are cheap.
 */
export const getClient = () => getPayload({ config })
