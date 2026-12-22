import { useSyncExternalStore } from "react"
import { createPortal } from "react-dom"

import { DocCardList } from "@/features/docs/components/doc-card-list"
import { DocDecisionHeader } from "@/features/docs/components/doc-decision-header"
import {
  MentionChip,
  type OpenTarget,
} from "@/features/docs/components/mention-chip"
import type {
  ReactViewHost,
  ReactViews,
} from "@/features/docs/editor/project-context"
import type {
  MentionKind,
  ProjectLinks,
} from "@/features/docs/model/project-links"

type ProjectViewProps = {
  links: ProjectLinks
  isEditable: boolean
  onOpen: OpenTarget
}

/** Draws the page's mentions, card lists and decisions, each in its place in the text. */
export function EditorProjectViews({
  views,
  ...props
}: ProjectViewProps & { views: ReactViews }) {
  const hosts = useSyncExternalStore(views.subscribe, views.list)

  return hosts.map((host) =>
    createPortal(<ProjectView host={host} {...props} />, host.dom, host.key)
  )
}

function ProjectView({
  host,
  links,
  isEditable,
  onOpen,
}: ProjectViewProps & { host: ReactViewHost }) {
  const { node, view, getPos } = host

  const change = (attrs: Record<string, unknown>) => {
    const position = getPos()
    if (position === undefined || !view.editable) return
    view.dispatch(
      view.state.tr.setNodeMarkup(position, undefined, {
        ...node.attrs,
        ...attrs,
      })
    )
  }

  switch (node.type.name) {
    case "mention":
      return (
        <MentionChip
          kind={node.attrs.kind as MentionKind}
          id={String(node.attrs.id)}
          label={String(node.attrs.label)}
          links={links}
          onOpen={onOpen}
        />
      )
    case "cardList":
      return (
        <DocCardList
          node={node}
          links={links}
          isEditable={isEditable}
          onFilter={change}
          onOpen={onOpen}
        />
      )
    case "decision":
      return (
        <DocDecisionHeader
          node={node}
          links={links}
          isEditable={isEditable}
          onChange={change}
        />
      )
    default:
      return null
  }
}
