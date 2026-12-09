import { db } from "../../src/lib/db"
import { teamInvites } from "../../src/lib/schema"
import { eq, and } from "drizzle-orm"

/**
 * Shared workspace access.
 *
 * A user can access their own data plus the data of every workspace they
 * belong to: inviters whose invitation they accepted, and invitees who
 * accepted their invitation (mutual team access).
 *
 * All repo-scoped routes use these helpers instead of a plain
 * `ownerId === viewerId` check so an accepted invitee can "access all of
 * the team's stuff" (repositories, tests, security, pipelines, fixes…).
 */

export async function workspaceUserIds(viewerId: string): Promise<string[]> {
  const [asInvitee, asInviter] = await Promise.all([
    db
      .select({ id: teamInvites.inviterUserId })
      .from(teamInvites)
      .where(
        and(eq(teamInvites.acceptedUserId, viewerId), eq(teamInvites.status, "accepted"))
      ),
    db
      .select({ id: teamInvites.acceptedUserId })
      .from(teamInvites)
      .where(
        and(eq(teamInvites.inviterUserId, viewerId), eq(teamInvites.status, "accepted"))
      ),
  ])
  const ids = new Set<string>([viewerId])
  for (const r of asInvitee) if (r.id) ids.add(r.id)
  for (const r of asInviter) if (r.id) ids.add(r.id)
  return [...ids]
}

/** True when `viewerId` may access data owned by `ownerId`. */
export async function canAccessUserData(viewerId: string, ownerId: string): Promise<boolean> {
  if (viewerId === ownerId) return true
  const [inviterLink] = await db
    .select({ id: teamInvites.id })
    .from(teamInvites)
    .where(
      and(
        eq(teamInvites.inviterUserId, ownerId),
        eq(teamInvites.acceptedUserId, viewerId),
        eq(teamInvites.status, "accepted")
      )
    )
  if (inviterLink) return true
  const [inviteeLink] = await db
    .select({ id: teamInvites.id })
    .from(teamInvites)
    .where(
      and(
        eq(teamInvites.inviterUserId, viewerId),
        eq(teamInvites.acceptedUserId, ownerId),
        eq(teamInvites.status, "accepted")
      )
    )
  return !!inviteeLink
}
