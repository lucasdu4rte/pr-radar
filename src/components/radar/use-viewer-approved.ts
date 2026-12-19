import { useQuery } from "@tanstack/react-query"

import { fetchViewerApproved } from "@/lib/github/pull-requests"
import type { Account, PullRequest } from "@/lib/types"

export const viewerApprovedKey = (account: Account | null, pullRequestId: string) => ["viewer-approved", account?.host, account?.login, pullRequestId]

/** The list can be minutes old, so an approval sent from GitHub may be missing from it. */
export function useViewerApproved(account: Account, pullRequest: PullRequest) {
  const { data } = useQuery({
    queryKey: viewerApprovedKey(account, pullRequest.id),
    queryFn: () => fetchViewerApproved(account, pullRequest.id),
  })
  return pullRequest.viewerApproved || data === true
}
