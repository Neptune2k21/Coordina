import { CheckCircle, X } from "@phosphor-icons/react"
import { useMemo } from "react"

import { Tag } from "@/components/ui/badge"
import { Button, IconButton } from "@/components/ui/button"
import { CardId } from "@/components/ui/card-id"
import { NativeSelect } from "@/components/ui/native-select"
import type {
  BoardCard,
  BoardCardDependencyAnalysis,
  BoardGraphCard,
} from "@/types/task"

type CardDependenciesSectionProps = {
  addDependency: () => Promise<void>
  card: BoardCard
  dependencyAnalysis: BoardCardDependencyAnalysis | null
  dependencyCandidates: BoardCard[]
  dependencyId: string
  isLoadingDependencyAnalysis: boolean
  isReadOnly: boolean
  isSaving: boolean
  onDeleteDependency: (
    card: BoardCard,
    dependsOnCardId: string
  ) => Promise<void>
  setDependencyId: (value: string) => void
}

export function CardDependenciesSection({
  addDependency,
  card,
  dependencyAnalysis,
  dependencyCandidates,
  dependencyId,
  isLoadingDependencyAnalysis,
  isReadOnly,
  isSaving,
  onDeleteDependency,
  setDependencyId,
}: CardDependenciesSectionProps) {
  const existingDependencyIds = useMemo(
    () => new Set(card.dependencies.map((dependency) => dependency.cardId)),
    [card]
  )
  const fallbackDependencies = dependencyCandidates
    .filter((candidate) => !existingDependencyIds.has(candidate.id))
    .map(toGraphCard)
  const availableDependencies =
    dependencyAnalysis?.suggestedDependencies ?? fallbackDependencies
  const impactedDependents = dependencyAnalysis?.impactedDependents ?? []
  const directlyUnlockedDependents =
    dependencyAnalysis?.directlyUnlockedDependents ?? []
  const unlockPotential =
    dependencyAnalysis?.transitiveDependentCount ?? impactedDependents.length
  const isOnCriticalPath = dependencyAnalysis?.isOnCriticalPath ?? false
  const isCardUnblocked =
    dependencyAnalysis?.isUnblocked ??
    card.dependencies.every((dependency) => dependency.isCompleted)

  const unblocks =
    directlyUnlockedDependents.length > 0
      ? directlyUnlockedDependents
      : impactedDependents

  return (
    <>
      <section className="grid gap-2" aria-labelledby="card-waiting-on">
        <div className="flex items-center justify-between gap-2">
          <h3 id="card-waiting-on" className="text-label text-ink-2">
            Waiting on
          </h3>
          {isOnCriticalPath ? (
            <Tag tone="moss">On the critical path</Tag>
          ) : null}
        </div>
        {card.dependencies.length > 0 ? (
          <ul className="grid gap-1">
            {card.dependencies.map((dependency) => (
              <li
                key={dependency.cardId}
                className="flex min-h-10 items-center gap-2.5 rounded-sm border border-line bg-surface px-3 text-body"
              >
                <CheckCircle
                  aria-label={dependency.isCompleted ? "Done" : "Not done yet"}
                  className={
                    dependency.isCompleted
                      ? "size-[18px] text-moss"
                      : "size-[18px] text-warn"
                  }
                  weight={dependency.isCompleted ? "fill" : "regular"}
                />
                <CardId>{dependency.identifier}</CardId>
                <span className="min-w-0 flex-1 truncate">
                  {dependency.title}
                </span>
                {!isReadOnly ? (
                  <IconButton
                    label={`Stop waiting on ${dependency.title}`}
                    size="sm"
                    icon={<X />}
                    disabled={isSaving}
                    onClick={() =>
                      void onDeleteDependency(card, dependency.cardId)
                    }
                  />
                ) : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-caption text-muted">
            {isLoadingDependencyAnalysis
              ? "Checking what this card needs."
              : isCardUnblocked
                ? "Nothing. This card can start now."
                : ""}
          </p>
        )}
        {!isReadOnly ? (
          <div className="flex gap-2">
            <NativeSelect
              aria-label="Add a card this one waits on"
              value={dependencyId}
              disabled={availableDependencies.length === 0 || isSaving}
              onChange={(event) => setDependencyId(event.target.value)}
              className="h-10"
            >
              <option value="">Add a card it waits on</option>
              {availableDependencies.map((candidate) => (
                <option key={candidate.id} value={candidate.id}>
                  {candidate.identifier} {candidate.title}
                </option>
              ))}
            </NativeSelect>
            <Button
              type="button"
              size="sm"
              className="h-10"
              disabled={!dependencyId || isSaving}
              onClick={() => void addDependency()}
            >
              Add
            </Button>
          </div>
        ) : null}
      </section>
      {unblocks.length > 0 ? (
        <section className="grid gap-2" aria-labelledby="card-unblocks">
          <h3 id="card-unblocks" className="text-label text-ink-2">
            Unblocks{" "}
            {unlockPotential > unblocks.length
              ? `${unlockPotential} cards`
              : ""}
          </h3>
          <ul className="grid gap-1">
            {unblocks.slice(0, 5).map((dependent) => (
              <li
                key={dependent.id}
                className="flex min-h-10 items-center gap-2.5 rounded-sm bg-surface-2 px-3 text-body text-ink-2"
              >
                <span className="min-w-0 flex-1 truncate">
                  {dependent.title}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  )
}

function toGraphCard(card: BoardCard): BoardGraphCard {
  return {
    dependencyCount: card.dependencies.length,
    dependencyDepth: card.dependencies.length > 0 ? 1 : 0,
    dependentCount: 0,
    dependentDepth: 0,
    id: card.id,
    identifier: card.identifier,
    isCompleted: card.isCompleted,
    isCriticalPath: false,
    listId: card.listId,
    title: card.title,
    transitiveDependentCount: 0,
  }
}
