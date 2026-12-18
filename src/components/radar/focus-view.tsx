import { motion } from "motion/react"
import { CircleAlertIcon, ClockIcon, EyeIcon, GitMergeIcon, type LucideIcon } from "lucide-react"

import { Age, AuthorAvatar, CiStatus, DraftBadge, ReviewStatus } from "@/components/radar/status"
import { DiffStat } from "@/components/radar/file-meta"
import { PullRequestContextMenu } from "@/components/radar/pull-request-context-menu"
import { type AgeField, ageFieldFor, type FocusBucketKey, focusBuckets, type SortMode } from "@/lib/pull-request-insights"
import type { PullRequest } from "@/lib/types"
import { cn } from "@/lib/utils"

const BUCKETS: { key: FocusBucketKey; title: string; hint: string; icon: LucideIcon; tone: string }[] = [
  { key: "review", title: "Waiting for your review", hint: "Oldest first by default. Orange = waiting for more than 2 days.", icon: EyeIcon, tone: "text-blue-600 dark:text-blue-400" },
  { key: "blocked", title: "Your blocked PRs", hint: "CI failed or changes were requested.", icon: CircleAlertIcon, tone: "text-red-600 dark:text-red-400" },
  { key: "ready", title: "Ready to merge", hint: "CI passed and review approved.", icon: GitMergeIcon, tone: "text-emerald-600 dark:text-emerald-400" },
  { key: "waiting", title: "Waiting on others", hint: "CI running, review missing or still a draft.", icon: ClockIcon, tone: "text-amber-600 dark:text-amber-400" },
]

const UPDATED_AGE_HINT = "Ages show the time since the last update."

function FocusCard({ pullRequest, ageField, index, onOpen, now }: { pullRequest: PullRequest; ageField: AgeField; index: number; onOpen: () => void; now: number }) {
  return (
    <motion.button
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -1 }}
      transition={{ type: "spring", stiffness: 420, damping: 32, delay: Math.min(index, 12) * 0.03 }}
      onClick={onOpen}
      className="block w-full rounded-lg border bg-card p-3 text-left shadow-xs transition-shadow hover:shadow-md"
    >
      <span className="mb-1 block truncate font-mono text-[11px] text-muted-foreground">
        {pullRequest.repo} #{pullRequest.number}
      </span>
      <span className="mb-2 flex items-start gap-2">
        <span className="font-medium">{pullRequest.title}</span>
        {pullRequest.isDraft && <DraftBadge />}
      </span>
      <span className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <AuthorAvatar login={pullRequest.author.login} avatarUrl={pullRequest.author.avatarUrl} className="size-5" />
        <CiStatus ci={pullRequest.ci} />
        <ReviewStatus pullRequest={pullRequest} />
        <DiffStat additions={pullRequest.additions} deletions={pullRequest.deletions} />
        <span className="ml-auto">
          <Age pullRequest={pullRequest} now={now} field={ageField} />
        </span>
      </span>
    </motion.button>
  )
}

export function FocusView({ pullRequests, sort, onOpen, now }: { pullRequests: PullRequest[]; sort: SortMode; onOpen: (pullRequest: PullRequest) => void; now: number }) {
  const buckets = focusBuckets(pullRequests, sort)
  const ageField = ageFieldFor(sort)
  let cardIndex = 0

  return (
    <div className="grid flex-1 grid-cols-1 content-start gap-4 p-4 md:grid-cols-2 2xl:grid-cols-4">
      {BUCKETS.map(({ key, title, hint, icon: Icon, tone }) => (
        <section key={key} className="min-w-0 overflow-hidden rounded-xl border bg-muted/30">
          <header className="border-b bg-background px-3 py-2.5">
            <h2 className="flex items-center gap-2 text-sm font-semibold">
              <Icon aria-hidden className={cn("size-4", tone)} />
              {title}
              <span className="ml-auto rounded-full bg-muted px-1.5 font-mono text-[11px] text-muted-foreground tabular-nums">{buckets[key].length}</span>
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">{key === "review" && ageField === "updatedAt" ? UPDATED_AGE_HINT : hint}</p>
          </header>
          <div className="flex flex-col gap-2 p-2">
            {buckets[key].length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">Nothing in this queue.</p>}
            {buckets[key].map((pullRequest) => (
              <PullRequestContextMenu key={pullRequest.id} pullRequest={pullRequest}>
                <FocusCard pullRequest={pullRequest} ageField={ageField} index={cardIndex++} onOpen={() => onOpen(pullRequest)} now={now} />
              </PullRequestContextMenu>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
