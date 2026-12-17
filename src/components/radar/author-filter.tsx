import { UsersIcon } from "lucide-react"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxTrigger,
} from "@/components/ui/combobox"
import type { PullRequestAuthor } from "@/lib/types"

type AuthorOption = { value: string | null; label: string; avatarUrl: string }

const ALL_AUTHORS: AuthorOption = { value: null, label: "All authors", avatarUrl: "" }

const toOption = (author: PullRequestAuthor): AuthorOption => ({ value: author.login, label: author.login, avatarUrl: author.avatarUrl })

function OptionLabel({ option }: { option: AuthorOption }) {
  return (
    <>
      {option.value === null ? (
        <UsersIcon className="size-5 p-0.5 text-muted-foreground" />
      ) : (
        <Avatar className="size-5">
          <AvatarImage src={option.avatarUrl || undefined} alt="" />
          <AvatarFallback className="text-[10px]">{option.label.slice(0, 2).toUpperCase()}</AvatarFallback>
        </Avatar>
      )}
      <span className="truncate">{option.label}</span>
    </>
  )
}

export function AuthorFilter({ authors, selected, onSelect }: {
  authors: PullRequestAuthor[]
  selected: string | null
  onSelect: (login: string | null) => void
}) {
  const options = [ALL_AUTHORS, ...authors.map(toOption)]
  const selectedOption =
    options.find((option) => option.value === selected) ?? toOption({ login: selected ?? "", avatarUrl: "" })

  return (
    <Combobox
      items={options}
      value={selectedOption}
      isItemEqualToValue={(option, current) => option.value === current.value}
      onValueChange={(option) => onSelect(option?.value ?? null)}
    >
      <ComboboxTrigger
        aria-label={`Filter by author: ${selectedOption.label}`}
        render={<Button variant="outline" className="max-w-52 gap-2 px-2.5" />}
      >
        <OptionLabel option={selectedOption} />
      </ComboboxTrigger>
      <ComboboxContent className="w-60">
        <ComboboxInput showTrigger={false} placeholder="Search authors" aria-label="Search authors" />
        <ComboboxEmpty>No authors found.</ComboboxEmpty>
        <ComboboxList>
          {(option: AuthorOption) => (
            <ComboboxItem key={option.value ?? "all"} value={option}>
              <OptionLabel option={option} />
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  )
}
