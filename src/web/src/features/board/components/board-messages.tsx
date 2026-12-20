import { useState } from "react"

import { Button } from "@/components/ui/button"
import { EmptyState } from "@/components/ui/empty-state"
import { Panel } from "@/components/ui/panel"
import { ListPresetEditor } from "@/features/board/components/list-preset-editor"
import {
  cleanListTitles,
  presetLists,
} from "@/features/board/model/list-presets"
import type { BoardCreationInput } from "@/types/task"

type BoardSetupOnboardingProps = {
  isCreating: boolean
  onCreate: (input: BoardCreationInput) => void
  projectName: string
}

/** A project without lists yet, for example when they could not be created with it. */
export function BoardSetupOnboarding({
  isCreating,
  onCreate,
  projectName,
}: BoardSetupOnboardingProps) {
  const [lists, setLists] = useState(() => presetLists("simple"))
  const titles = cleanListTitles(lists)

  return (
    <Panel className="mx-auto grid w-full max-w-xl gap-5">
      <div className="grid gap-1">
        <h2 className="font-display text-title-2">
          Choose the lists of {projectName}
        </h2>
        <p className="text-body text-ink-2">
          Cards move through these lists from left to right. You can rename and
          reorder them later.
        </p>
      </div>
      <ListPresetEditor
        lists={lists}
        onListsChange={setLists}
        disabled={isCreating}
      />
      <Button
        variant="primary"
        className="justify-self-end"
        loading={isCreating}
        disabled={titles.length === 0}
        onClick={() =>
          onCreate({ template: "CUSTOM", customListTitles: titles })
        }
      >
        Create lists
      </Button>
    </Panel>
  )
}

type BoardStateMessageProps = {
  description: string
  title: string
}

export function BoardStateMessage({
  description,
  title,
}: BoardStateMessageProps) {
  return (
    <Panel>
      <EmptyState title={title} body={description} compact />
    </Panel>
  )
}
