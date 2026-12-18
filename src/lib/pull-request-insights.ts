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

export const SORT_MODES = ["default", "newest", "oldest", "updated", "least-updated", "smallest", "largest"] as const

export type SortMode = (typeof SORT_MODES)[number]

type ExplicitSort = Exclude<SortMode, "default">

export type AgeField = "createdAt" | "updatedAt"

const linesChanged = (pullRequest: PullRequest) => pullRequest.additions + pullRequest.deletions

const SORTS: Record<ExplicitSort, { compare: (a: PullRequest, b: PullRequest) => number; ageField: AgeField }> = {
  newest: { compare: (a, b) => b.createdAt.localeCompare(a.createdAt), ageField: "createdAt" },
  oldest: { compare: (a, b) => a.createdAt.localeCompare(b.createdAt), ageField: "createdAt" },
  updated: { compare: (a, b) => b.updatedAt.localeCompare(a.updatedAt), ageField: "updatedAt" },
  "least-updated": { compare: (a, b) => a.updatedAt.localeCompare(b.updatedAt), ageField: "updatedAt" },
  smallest: { compare: (a, b) => linesChanged(a) - linesChanged(b), ageField: "createdAt" },
  largest: { compare: (a, b) => linesChanged(b) - linesChanged(a), ageField: "createdAt" },
}

function sortPullRequests(pullRequests: PullRequest[], sort: SortMode, defaultSort?: ExplicitSort) {
  const effectiveSort = sort === "default" ? defaultSort : sort
  return effectiveSort ? [...pullRequests].sort(SORTS[effectiveSort].compare) : pullRequests
}

export const ageFieldFor = (sort: SortMode): AgeField => (sort === "default" ? "createdAt" : SORTS[sort].ageField)

/** By default the busiest repos come first; an explicit sort orders repos by their leading pull request. */
export function groupByRepo(pullRequests: PullRequest[], sort: SortMode): RepoGroup[] {
  const groups = new Map<string, PullRequest[]>()
  for (const pullRequest of sortPullRequests(pullRequests, sort, "newest")) {
    groups.set(pullRequest.repo, [...(groups.get(pullRequest.repo) ?? []), pullRequest])
  }

  const repoGroups = [...groups.entries()].map(([repo, items]) => ({ repo, pullRequests: items }))
  if (sort !== "default") return repoGroups
  return repoGroups.sort((a, b) => b.pullRequests.length - a.pullRequests.length || a.repo.localeCompare(b.repo))
}

export type FocusBucketKey = "review" | "blocked" | "ready" | "waiting"

export function focusBuckets(pullRequests: PullRequest[], sort: SortMode): Record<FocusBucketKey, PullRequest[]> {
  const mine = sortPullRequests(byRole(pullRequests, "mine"), sort)
  const toReview = byRole(pullRequests, "review").filter((pullRequest) => !pullRequest.isDraft)

  return {
    review: sortPullRequests(toReview, sort, "oldest"),
    blocked: mine.filter(isBlocked),
    ready: mine.filter((pullRequest) => !isBlocked(pullRequest) && isReadyToMerge(pullRequest)),
    waiting: mine.filter((pullRequest) => !isBlocked(pullRequest) && !isReadyToMerge(pullRequest)),
  }
}

export function splitRepo(repo: string) {
  const [owner, name] = repo.split("/")
  return { owner, name }
}
