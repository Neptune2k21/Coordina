import { CheckCircle } from "@phosphor-icons/react"

import { CardTiles } from "@/features/docs/components/card-tiles"
import { mentionedCards } from "@/features/docs/model/doc-progress"
import type { ProjectLinks } from "@/features/docs/model/project-links"
import { prefersStill } from "@/lib/motion"
import type { DocContent } from "@/types/doc"

/** Brings a card's first mention into view and makes it answer. */
function goToMention(cardId: string) {
  const mention = document.querySelector<HTMLElement>(
    `.doc-editor .doc-mention[data-card="${CSS.escape(cardId)}"]`
  )
  if (!mention) return
  const isStill = prefersStill()
  mention.scrollIntoView({
    block: "center",
    behavior: isStill ? "auto" : "smooth",
  })
  mention.focus({ preventScroll: true })
  if (isStill) return
  mention.animate(
    [
      { boxShadow: "0 0 0 0 var(--moss)" },
      { boxShadow: "0 0 0 8px transparent" },
    ],
    { duration: 700, delay: 200, easing: "ease-out" }
  )
}

/** How far along the work a page mentions is, one tile per card; a tile leads to its mention. */
export function DocProgressBar({
  content,
  links,
}: {
  content: DocContent | null
  links: ProjectLinks
}) {
  const cards = mentionedCards(content, links)
  if (cards.length === 0) return null
  const done = cards.filter(({ card }) => card.isCompleted).length
  const isAllDone = done === cards.length

  return (
    <div className="mt-1.5 flex animate-fade-in flex-wrap items-center gap-x-3 gap-y-1.5">
      <CardTiles cards={cards} onPick={goToMention} />
      <p
        role="status"
        className="flex items-center gap-1.5 text-label text-ink-2 data-[done=true]:text-moss"
        data-done={isAllDone}
      >
        {isAllDone ? (
          <CheckCircle
            aria-hidden
            weight="fill"
            className="size-4 animate-pop"
          />
        ) : null}
        <span key={`${done}/${cards.length}`} className="animate-rise">
          {isAllDone
            ? cards.length === 1
              ? "The card it mentions is done"
              : `All ${cards.length} cards done`
            : `${done} of ${cards.length} done`}
        </span>
      </p>
    </div>
  )
}
