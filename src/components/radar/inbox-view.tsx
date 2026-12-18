import { useState } from "react"
import { motion } from "motion/react"
import { ArrowRightIcon, CopyIcon, FolderGit2Icon, InboxIcon } from "lucide-react"

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { Age, AuthorAvatar, CiStatus, DraftBadge, ReviewStatus } from "@/components/radar/status"
import { DiffStat } from "@/components/radar/file-meta"
import { PullRequestContextMenu } from "@/components/radar/pull-request-context-menu"
import { copyToClipboard } from "@/lib/clipboard"
import { type AgeField, ageFieldFor, groupByRepo, isBlocked, type SortMode, splitRepo } from "@/lib/pull-request-insights"
import type { PullRequest } from "@/lib/types"
import { cn } from "@/lib/utils"

type InboxViewProps = {
  pullRequests: PullRequest[]
  sort: SortMode
  project: string | null
  onProjectChange: (repo: string | null) => void
  onOpen: (pullRequest: PullRequest) => void
  now: number
}

function groupSummary(pullRequests: PullRequest[]) {
  const waiting = pullRequests.filter((pullRequest) => pullRequest.role === "review").length
  const blocked = pullRequests.filter((pullRequest) => pullRequest.role === "mine" && isBlocked(pullRequest)).length
  return [waiting && `${waiting} waiting for you`, blocked && `${blocked} blocked`]
    .filter(Boolean)
    .join(" · ")
}

function ProjectNav({ groups, total, project, onProjectChange }: {
  groups: ReturnType<typeof groupByRepo>
  total: number
  project: string | null
  onProjectChange: (repo: string | null) => void
}) {
  const item = (active: boolean) =>
    cn(
      "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm font-medium whitespace-nowrap text-muted-foreground transition-colors hover:bg-muted hover:text-foreground md:whitespace-normal",
      active && "bg-muted text-foreground",
    )

  return (
    <nav aria-label="Projects" className="flex shrink-0 gap-1 overflow-x-auto border-b p-2 md:w-60 md:flex-col md:overflow-visible md:border-r md:border-b-0">
      <button className={item(project === null)} onClick={() => onProjectChange(null)}>
        <InboxIcon className="size-4 shrink-0" />
        <span className="flex-1 truncate text-left">All projects</span>
        <span className="rounded-full bg-background px-1.5 font-mono text-[11px] tabular-nums">{total}</span>
      </button>
      <p className="hidden px-2 pt-3 pb-1 text-[11px] font-medium tracking-wider text-muted-foreground uppercase md:block">Projects</p>
      {groups.map((group) => (
        <button key={group.repo} title={group.repo} className={item(project === group.repo)} onClick={() => onProjectChange(group.repo)}>
          <FolderGit2Icon className="size-4 shrink-0" />
          <span className="flex-1 truncate text-left">{splitRepo(group.repo).name}</span>
          <span className="rounded-full bg-background px-1.5 font-mono text-[11px] tabular-nums">{group.pullRequests.length}</span>
        </button>
      ))}
    </nav>
  )
}

const pluralize = (count: number, noun: string) => `${count} ${noun}${count === 1 ? "" : "s"}`

function ListToolbar({ pullRequests }: { pullRequests: PullRequest[] }) {
  const copyLinks = () =>
    copyToClipboard(
      pullRequests.map((pullRequest) => pullRequest.url).join("\n"),
      `${pluralize(pullRequests.length, "PR link")} copied`,
    )

  return (
    <div className="flex items-center justify-between border-b px-4 py-1">
      <span className="text-xs text-muted-foreground tabular-nums">{pluralize(pullRequests.length, "pull request")}</span>
      <Tooltip>
        <TooltipTrigger render={<Button variant="ghost" size="icon-sm" aria-label="Copy all PR links" onClick={copyLinks} />}>
          <CopyIcon />
        </TooltipTrigger>
        <TooltipContent side="left">Copy all PR links</TooltipContent>
      </Tooltip>
    </div>
  )
}

function PullRequestRow({ pullRequest, ageField, index, onOpen, now }: { pullRequest: PullRequest; ageField: AgeField; index: number; onOpen: () => void; now: number }) {
  return (
    <motion.button
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: Math.min(index, 12) * 0.025, ease: [0.2, 0.8, 0.3, 1] }}
      onClick={onOpen}
      className="grid w-full grid-cols-[20px_minmax(0,1fr)_24px_36px] items-center gap-3 border-t px-4 py-2.5 text-left transition-colors hover:bg-muted/60 focus-visible:bg-muted/60 focus-visible:outline-none sm:grid-cols-[20px_minmax(0,1fr)_84px_96px_24px_36px]"
    >
      <CiStatus ci={pullRequest.ci} compact />
      <span className="min-w-0">
        <span className="flex min-w-0 items-center gap-2">
          <span className="truncate font-medium">{pullRequest.title}</span>
          {pullRequest.isDraft && <DraftBadge />}
        </span>
        <span className="flex min-w-0 items-center gap-1 text-xs text-muted-foreground" title={`${pullRequest.headRef} → ${pullRequest.baseRef}`}>
          <span className="shrink-0">#{pullRequest.number} ·</span>
          <span className="truncate">{pullRequest.headRef}</span>
          <ArrowRightIcon aria-label="into" className="size-3 shrink-0" />
          <span className="max-w-[40%] shrink-0 truncate font-medium text-foreground/80">{pullRequest.baseRef}</span>
        </span>
      </span>
      <span className="hidden text-right sm:block" title={`${pullRequest.additions + pullRequest.deletions} lines changed`}>
        <DiffStat additions={pullRequest.additions} deletions={pullRequest.deletions} />
      </span>
      <span className="hidden sm:block">
        <ReviewStatus pullRequest={pullRequest} />
      </span>
      <AuthorAvatar login={pullRequest.author.login} avatarUrl={pullRequest.author.avatarUrl} />
      <span className="text-right">
        <Age pullRequest={pullRequest} now={now} field={ageField} />
      </span>
    </motion.button>
  )
}

export function InboxView({ pullRequests, sort, project, onProjectChange, onOpen, now }: InboxViewProps) {
  const groups = groupByRepo(pullRequests, sort)
  const ageField = ageFieldFor(sort)
  const visibleGroups = project ? groups.filter((group) => group.repo === project) : groups
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set())
  const openRepos = visibleGroups.map((group) => group.repo).filter((repo) => !collapsed.has(repo))
  let rowIndex = 0

  const handleOpenChange = (nextOpen: string[]) => {
    const open = new Set(nextOpen)
    setCollapsed(new Set(visibleGroups.map((group) => group.repo).filter((repo) => !open.has(repo))))
  }

  if (groups.length === 0) {
    return <p className="flex-1 py-24 text-center text-sm text-muted-foreground">No open pull requests for this filter.</p>
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col md:flex-row">
      <ProjectNav groups={groups} total={pullRequests.length} project={project} onProjectChange={onProjectChange} />
      <section className="min-w-0 flex-1">
        <ListToolbar pullRequests={visibleGroups.flatMap((group) => group.pullRequests)} />
        <Accordion multiple value={openRepos} onValueChange={(value) => handleOpenChange(value as string[])}>
          {visibleGroups.map((group) => {
            const { owner, name } = splitRepo(group.repo)
            const summary = groupSummary(group.pullRequests)
            return (
              <AccordionItem key={group.repo} value={group.repo} className="border-b">
                <AccordionTrigger className="items-center rounded-none bg-muted/50 px-4 py-2.5 hover:no-underline">
                  <span className="flex min-w-0 flex-1 items-center gap-2">
                    <span className="truncate">
                      <span className="font-normal text-muted-foreground">{owner}/</span>
                      {name}
                    </span>
                    <span className="rounded-full bg-background px-1.5 font-mono text-[11px] text-muted-foreground tabular-nums">
                      {group.pullRequests.length}
                    </span>
                    {summary && <span className="ml-auto hidden pr-3 text-xs font-normal text-muted-foreground sm:block">{summary}</span>}
                  </span>
                </AccordionTrigger>
                <AccordionContent className="pb-0">
                  {group.pullRequests.map((pullRequest) => (
                    <PullRequestContextMenu key={pullRequest.id} pullRequest={pullRequest}>
                      <PullRequestRow pullRequest={pullRequest} ageField={ageField} index={rowIndex++} onOpen={() => onOpen(pullRequest)} now={now} />
                    </PullRequestContextMenu>
                  ))}
                </AccordionContent>
              </AccordionItem>
            )
          })}
        </Accordion>
      </section>
    </div>
  )
}
