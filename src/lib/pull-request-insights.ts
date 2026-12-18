import type { PullRequest, PullRequestAuthor, PullRequestRole } from "@/lib/types"

const HOUR_MS = 3_600_000
const STALE_REVIEW_HOURS = 48

export type RoleFilter = PullRequestRole | "all"

export type RepoGroup = { repo: string; pullRequests: PullRequest[] }

export function hoursSince(isoDate: string, now = Date.now()) {
  return Math.max(0, Math.floor((now - new Date(isoDate).getTime()) / HOUR_MS))
}

export function ageLabel(isoDate: string, now = Date.now()) {
  const hours = hoursSince(isoDate, now)
  if (hours < 1) return "now"
  if (hours < 24) return `${hours}h`
  return `${Math.round(hours / 24)}d`
}

export function isStaleReview(pullRequest: PullRequest, now = Date.now()) {
  return pullRequest.role === "review" && hoursSince(pullRequest.createdAt, now) >= STALE_REVIEW_HOURS
}

export function isBlocked(pullRequest: PullRequest) {
  return pullRequest.ci === "fail" || pullRequest.review === "changes"
}

export function isReadyToMerge(pullRequest: PullRequest) {
  const ciAllowsMerge = pullRequest.ci === "pass" || pullRequest.ci === "none"
  const reviewAllowsMerge = pullRequest.review === "approved" || pullRequest.review === "none"
  return !pullRequest.isDraft && ciAllowsMerge && reviewAllowsMerge
}

export function matchesQuery(pullRequest: PullRequest, query: string) {
  const needle = query.trim().toLowerCase()
  if (!needle) return true
  const haystack = [pullRequest.title, pullRequest.repo, pullRequest.author.login, `#${pullRequest.number}`, pullRequest.headRef, pullRequest.baseRef]
  return haystack.join(" ").toLowerCase().includes(needle)
}

export function byRole(pullRequests: PullRequest[], role: RoleFilter) {
  return role === "all" ? pullRequests : pullRequests.filter((pullRequest) => pullRequest.role === role)
}

export function authorsOf(pullRequests: PullRequest[]): PullRequestAuthor[] {
  const authors = new Map(pullRequests.map(({ author }) => [author.login, author]))
  return [...authors.values()].sort((a, b) => a.login.localeCompare(b.login))
}

export const SORT_MODES = ["default", "newest", "oldest", "updated", "stale", "smallest", "largest"] as const

export type SortMode = (typeof SORT_MODES)[number]

const linesChanged = (pullRequest: PullRequest) => pullRequest.additions + pullRequest.deletions

const COMPARE_BY_SORT: Record<Exclude<SortMode, "default">, (a: PullRequest, b: PullRequest) => number> = {
  newest: (a, b) => b.createdAt.localeCompare(a.createdAt),
  oldest: (a, b) => a.createdAt.localeCompare(b.createdAt),
  updated: (a, b) => b.updatedAt.localeCompare(a.updatedAt),
  stale: (a, b) => a.updatedAt.localeCompare(b.updatedAt),
  smallest: (a, b) => linesChanged(a) - linesChanged(b),
  largest: (a, b) => linesChanged(b) - linesChanged(a),
}

export function sortPullRequests(pullRequests: PullRequest[], sort: SortMode) {
  return sort === "default" ? pullRequests : [...pullRequests].sort(COMPARE_BY_SORT[sort])
}

export const ageFieldFor = (sort: SortMode) => (sort === "updated" || sort === "stale" ? "updatedAt" : "createdAt")

/** By default the busiest repos come first; an explicit sort orders repos by their leading pull request. */
export function groupByRepo(pullRequests: PullRequest[], sort: SortMode): RepoGroup[] {
  const groups = new Map<string, PullRequest[]>()
  for (const pullRequest of sortPullRequests(pullRequests, sort === "default" ? "newest" : sort)) {
    groups.set(pullRequest.repo, [...(groups.get(pullRequest.repo) ?? []), pullRequest])
  }

  const byLeadingPullRequest = [...groups.entries()].map(([repo, items]) => ({ repo, pullRequests: items }))
  if (sort !== "default") return byLeadingPullRequest
  return byLeadingPullRequest.sort((a, b) => b.pullRequests.length - a.pullRequests.length || a.repo.localeCompare(b.repo))
}

export type FocusBucketKey = "review" | "blocked" | "ready" | "waiting"

export function focusBuckets(pullRequests: PullRequest[], sort: SortMode): Record<FocusBucketKey, PullRequest[]> {
  const mine = sortPullRequests(byRole(pullRequests, "mine"), sort)
  const toReview = byRole(pullRequests, "review").filter((pullRequest) => !pullRequest.isDraft)

  return {
    review: sortPullRequests(toReview, sort === "default" ? "oldest" : sort),
    blocked: mine.filter(isBlocked),
    ready: mine.filter((pullRequest) => !isBlocked(pullRequest) && isReadyToMerge(pullRequest)),
    waiting: mine.filter((pullRequest) => !isBlocked(pullRequest) && !isReadyToMerge(pullRequest)),
  }
}

export function splitRepo(repo: string) {
  const [owner, name] = repo.split("/")
  return { owner, name }
}
