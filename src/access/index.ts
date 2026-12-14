import type { Access, FieldAccess } from 'payload'

/** Any authenticated admin user. */
export const isAdmin: Access = ({ req: { user } }) => Boolean(user)

export const isAdminField: FieldAccess = ({ req: { user } }) => Boolean(user)

/**
 * Public visitors only see the document when `published` is true.
 * Signed-in admins see everything so they can preview drafts.
 */
export const publishedOrAdmin: Access = ({ req: { user } }) =>
  user ? true : { published: { equals: true } }

/**
 * Same idea for content that uses an explicit `visible` toggle instead of `published`
 * (skills, timeline entries, gallery shots, etc).
 */
export const visibleOrAdmin: Access = ({ req: { user } }) =>
  user ? true : { visible: { equals: true } }
