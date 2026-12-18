import { ArrowUpDownIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { SORT_MODES, type SortMode } from "@/lib/pull-request-insights"

const SORT_LABELS: Record<SortMode, string> = {
  default: "Default order",
  newest: "Newest",
  oldest: "Oldest",
  updated: "Recently updated",
  "least-updated": "Least recently updated",
  smallest: "Smallest diff",
  largest: "Largest diff",
}

export function SortMenu({ selected, onSelect }: { selected: SortMode; onSelect: (sort: SortMode) => void }) {
  const label = `Sort by: ${SORT_LABELS[selected]}`

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        title={label}
        aria-label={label}
        render={<Button variant={selected === "default" ? "outline" : "default"} size="icon" />}
      >
        <ArrowUpDownIcon />
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-56">
        <DropdownMenuRadioGroup value={selected} onValueChange={(value) => onSelect(value as SortMode)}>
          {SORT_MODES.map((sort) => (
            <DropdownMenuRadioItem key={sort} value={sort} closeOnClick>
              {SORT_LABELS[sort]}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
