import type * as bsky from '#/types/bsky'

/**
 * Keep a detailed profile's follower count aligned with its optimistic follow
 * state. Derive the delta from the cached profile so confirmation and rollback
 * do not accumulate changes, and summary profiles retain their original shape.
 */
export function getFollowerCountShadow(
  profile: bsky.profile.AnyProfileView,
  shadow: {followingUri?: string},
): {followersCount?: number} {
  if (
    !('followingUri' in shadow) ||
    !('followersCount' in profile) ||
    typeof profile.followersCount !== 'number'
  ) {
    return {}
  }

  const delta =
    Number(Boolean(shadow.followingUri)) -
    Number(Boolean(profile.viewer?.following))
  return {followersCount: Math.max(0, profile.followersCount + delta)}
}
