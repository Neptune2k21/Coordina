import {
  CircleNotch,
  FunnelSimple,
  MagnifyingGlass,
  Plus,
  Target,
  X,
} from "@phosphor-icons/react"
import { useEffect, type ReactNode } from "react"

import { Tag } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { isActiveWorkList } from "@/features/board/model/board-selectors"
import { BoardAddListForm } from "@/features/board/components/board-add-list-form"
import { BoardFilterMenu } from "@/features/board/components/board-filter-menu"
import { BoardFocusTabs } from "@/features/board/components/board-focus-tabs"
import { BoardListColumn } from "@/features/board/components/board-list-column"
import { BoardMilestoneBanner } from "@/features/board/components/board-milestone-banner"
import {
  BoardSetupOnboarding,
  BoardStateMessage,
} from "@/features/board/components/board-messages"
import { BoardPlanningPanel } from "@/features/board/components/board-planning-panel"
import { BoardSkeleton } from "@/features/board/components/board-skeleton"
import { CardSidePanel } from "@/features/board/components/card-side-panel"
import { useProjectBoard } from "@/features/board/hooks/use-project-board"
import { toast } from "@/lib/toast"
import type { Project } from "@/types/project"
import type { BoardCard } from "@/types/task"
import type { Workspace, WorkspaceMember } from "@/types/workspace"

// Frequent edits answer through motion or the saved state, not a toast.
const silentNotices = new Set(["Card saved", "Card moved", "Subtask updated"])

type ProjectBoardProps = {
  project: Project
  workspace: Workspace
  /** What the documents say about the open card. */
  renderCardDocs?: (card: BoardCard, members: WorkspaceMember[]) => ReactNode
}

export function ProjectBoard({
  project,
  workspace,
  renderCardDocs,
}: ProjectBoardProps) {
  const {
    board,
    boardGraph,
    boardLabels,
    canDeleteAnyComment,
    canDeleteCards,
    canShowPlanningPanel,
    cardCount,
    criticalCardIds,
    dependencyAnalysis,
    dependencyCandidates,
    draggingCardId,
    error,
    filters,
    handleAddComment,
    handleAddDependency,
    handleCreateBoard,
    handleCreateList,
    handleCreateSubtask,
    handleDeleteCard,
    handleDeleteComment,
    handleDeleteDependency,
    handleDeleteSubtask,
    handleDuplicateCard,
    handleEditComment,
    handleMoveCard,
    handleQuickAdd,
    handleRenameList,
    handleSaveCard,
    handleSaveTarget,
    handleSelectCard,
    handleToggleDone,
    handleUpdateSubtask,
    isAddingList,
    isCreatingBoard,
    isLoading,
    isLoadingDependencyAnalysis,
    isMutating,
    isPlanningPanelOpen,
    isPlanningPanelVisible,
    isReadOnly,
    learning,
    linkedForecast,
    members,
    metrics,
    milestones,
    milestoneScope,
    milestoneStaffing,
    myCardCount,
    notice,
    planningPreferences,
    quickAddListId,
    sessionUserId,
    selectedCard,
    setDraggingCardId,
    setIsAddingList,
    setIsPlanningPanelOpen,
    setPlanningPreferences,
    setQuickAddListId,
    setSelectedCardId,
    wipAlerts,
  } = useProjectBoard(project, workspace)
  const {
    activeFilterCount,
    assigneeFilter,
    clearFilters,
    filteredBoard,
    filteredCardCount,
    focus,
    labelFilter,
    priorityFilter,
    search,
    setAssigneeFilter,
    setFocus,
    setLabelFilter,
    setPriorityFilter,
    setSearch,
  } = filters

  useEffect(() => {
    if (notice && !silentNotices.has(notice)) {
      toast({ message: notice })
    }
  }, [notice])

  if (isLoading) {
    return <BoardSkeleton />
  }

  if (!board) {
    return isReadOnly ? (
      <BoardStateMessage
        title="Board unavailable"
        description="Completed projects are read only."
      />
    ) : (
      <BoardSetupOnboarding
        isCreating={isCreatingBoard}
        projectName={project.name}
        onCreate={(input) => void handleCreateBoard(input)}
      />
    )
  }

  return (
    <div className="flex h-[calc(100svh-8rem)] min-h-[480px] flex-col gap-3 max-lg:h-[calc(100svh-10rem)]">
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        <BoardFocusTabs
          focus={focus}
          metrics={metrics}
          myCardCount={myCardCount}
          memberCount={members.length}
          onFocusChange={setFocus}
        />
        {isReadOnly ? <Tag>Read only</Tag> : null}
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <div className="relative w-56 max-sm:w-full">
            <MagnifyingGlass
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted"
            />
            <Input
              aria-label="Search cards"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search cards"
              className="h-9 pl-9"
            />
          </div>
          <BoardFilterMenu
            activeFilterCount={activeFilterCount}
            assigneeFilter={assigneeFilter}
            labelFilter={labelFilter}
            labels={boardLabels}
            members={members}
            priorityFilter={priorityFilter}
            onAssigneeFilterChange={setAssigneeFilter}
            onClear={clearFilters}
            onLabelFilterChange={setLabelFilter}
            onPriorityFilterChange={setPriorityFilter}
          />
          {canShowPlanningPanel ? (
            <Button
              type="button"
              size="sm"
              variant={isPlanningPanelOpen ? "secondary" : "ghost"}
              aria-pressed={isPlanningPanelOpen}
              onClick={() => setIsPlanningPanelOpen((isOpen) => !isOpen)}
            >
              <Target weight={isPlanningPanelOpen ? "bold" : "regular"} />
              Plan
            </Button>
          ) : null}
          {isMutating ? (
            <CircleNotch
              aria-label="Saving"
              className="size-4 animate-spin text-muted"
            />
          ) : null}
        </div>
      </div>

      {activeFilterCount > 0 ? (
        <div className="flex shrink-0 items-center gap-2 text-caption text-ink-2">
          <FunnelSimple className="size-4 text-muted" />
          <span>
            {filteredCardCount} of {cardCount} cards shown
          </span>
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={clearFilters}
          >
            <X />
            Clear filters
          </Button>
        </div>
      ) : null}

      <BoardMilestoneBanner
        milestones={milestones}
        learning={learning}
        onSelectCard={setSelectedCardId}
        onSaveTarget={handleSaveTarget}
        scopeActions={milestoneScope}
        staffingActions={milestoneStaffing}
        members={members}
        isReadOnly={isReadOnly}
        linked={linkedForecast}
      />

      {error ? (
        <p role="alert" className="shrink-0 text-body text-danger">
          {error}
        </p>
      ) : null}

      <div className="flex min-h-0 flex-1 gap-3 max-lg:flex-col">
        <div className="flex min-h-0 min-w-0 flex-1 gap-3 overflow-x-auto pb-1">
          {filteredBoard?.lists.map((list) => {
            const sourceList = board.lists.find((item) => item.id === list.id)
            const totalCardCount = sourceList?.cards.length ?? list.cards.length
            const wipLimit = isActiveWorkList(list) ? 5 : undefined

            return (
              <BoardListColumn
                key={list.id}
                criticalCardIds={criticalCardIds}
                draggingCardId={draggingCardId}
                isQuickAdding={quickAddListId === list.id}
                isReadOnly={isReadOnly}
                isSaving={isMutating}
                list={list}
                totalCardCount={totalCardCount}
                wipLimit={wipLimit}
                onCardClick={handleSelectCard}
                onDragCard={setDraggingCardId}
                onDropCard={(cardId) => void handleMoveCard(cardId, list.id)}
                onQuickAdd={(title) => void handleQuickAdd(list, title)}
                onRename={(title) => void handleRenameList(list, title)}
                onToggleDone={handleToggleDone}
                onToggleQuickAdd={() => {
                  setQuickAddListId(quickAddListId === list.id ? null : list.id)
                }}
              />
            )
          })}
          {!isReadOnly && isAddingList ? (
            <BoardAddListForm
              isSaving={isMutating}
              onCancel={() => setIsAddingList(false)}
              onSubmit={(title, taskStatus) =>
                void handleCreateList(title, taskStatus)
              }
            />
          ) : !isReadOnly ? (
            <button
              type="button"
              className="flex h-12 w-[280px] shrink-0 items-center justify-center gap-2 rounded-lg border border-dashed border-line-control/50 text-[14px] font-semibold text-muted transition-colors duration-(--dur-state) outline-none hover:bg-tray hover:text-ink focus-visible:shadow-(--focus-ring)"
              onClick={() => setIsAddingList(true)}
            >
              <Plus className="size-4" />
              Add a list
            </button>
          ) : null}
        </div>
        {isPlanningPanelVisible ? (
          <BoardPlanningPanel
            graph={boardGraph}
            labels={boardLabels}
            memberCount={members.length}
            metrics={metrics}
            preferences={planningPreferences}
            onPreferencesChange={setPlanningPreferences}
            onSelectCard={setSelectedCardId}
            wipAlerts={wipAlerts}
          />
        ) : null}
      </div>

      <CardSidePanel
        projectId={project.id}
        canDelete={canDeleteCards}
        canDeleteAnyComment={canDeleteAnyComment}
        currentUserId={sessionUserId}
        card={selectedCard}
        dependencyAnalysis={dependencyAnalysis}
        docs={selectedCard ? renderCardDocs?.(selectedCard, members) : null}
        dependencyCandidates={dependencyCandidates}
        isLoadingDependencyAnalysis={isLoadingDependencyAnalysis}
        isReadOnly={isReadOnly}
        isSaving={isMutating}
        listTitle={
          board.lists.find((list) => list.id === selectedCard?.listId)?.title
        }
        members={members}
        availableLabels={boardLabels}
        onAddComment={handleAddComment}
        onAddDependency={handleAddDependency}
        onClose={() => setSelectedCardId(null)}
        onCreateSubtask={handleCreateSubtask}
        onDelete={(card) => void handleDeleteCard(card)}
        onDeleteComment={handleDeleteComment}
        onDeleteDependency={handleDeleteDependency}
        onDeleteSubtask={handleDeleteSubtask}
        onDuplicate={(card) => void handleDuplicateCard(card)}
        onEditComment={handleEditComment}
        onSave={handleSaveCard}
        onUpdateSubtask={handleUpdateSubtask}
      />
    </div>
  )
}
