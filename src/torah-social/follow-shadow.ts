import type * as bsky from '#/types/bsky'

/**
 * Apply pending follow state only while the selected account write is active.
 * Restore cached state on failure; callers can then refetch canonical state if
 * a server accepted only part of a batch or its response was interrupted.
 */
export async function withOptimisticProfileFollows(
  profiles: readonly bsky.profile.AnyProfileView[],
  writeFollows: () => Promise<Map<string, string>>,
  updateShadow: (did: string, followingUri: string | undefined) => void,
): Promise<Map<string, string>> {
  const previous = new Map(
    profiles.map(profile => [profile.did, profile.viewer?.following]),
  )
  for (const did of previous.keys()) {
    updateShadow(did, 'pending')
  }

  try {
    const followUris = await writeFollows()
    for (const did of previous.keys()) {
      updateShadow(did, followUris.get(did))
    }
    return followUris
  } catch (error) {
    for (const [did, followingUri] of previous) {
      updateShadow(did, followingUri)
    }
    throw error
  }
}
