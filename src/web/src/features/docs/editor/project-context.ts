import type { Node } from "prosemirror-model"
import { Plugin, PluginKey, type EditorState } from "prosemirror-state"
import type { EditorView, NodeView } from "prosemirror-view"

import { noLinks, type ProjectLinks } from "@/features/docs/model/project-links"

/** A place in the document that React draws into. */
export type ReactViewHost = {
  key: string
  node: Node
  dom: HTMLElement
  view: EditorView
  getPos: () => number | undefined
}

/**
 * The places of one editor that React draws: its node views register here and
 * the editor renders a portal into each, so they share its state and the
 * interface's components instead of each starting a React root.
 */
export class ReactViews {
  private readonly hosts = new Map<string, ReactViewHost>()
  private readonly listeners = new Set<() => void>()
  private snapshot: ReactViewHost[] = []
  private count = 0
  /** Set once the page is drawn: what comes after was just put there. */
  private hasSettled = false

  settle(hasSettled: boolean) {
    this.hasSettled = hasSettled
  }

  get isSettled() {
    return this.hasSettled
  }

  nextKey() {
    return `view-${++this.count}`
  }

  set(host: ReactViewHost) {
    this.hosts.set(host.key, host)
    this.publish()
  }

  remove(key: string) {
    if (this.hosts.delete(key)) this.publish()
  }

  readonly subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  readonly list = () => this.snapshot

  private publish() {
    this.snapshot = [...this.hosts.values()]
    this.listeners.forEach((listener) => listener())
  }
}

/** The project around the page: what its mentions show, and where they are drawn. */
export type DocProject = {
  views: ReactViews
  links: { current: ProjectLinks }
}

const projectKey = new PluginKey<DocProject>("docProject")

export function projectPlugin(project: DocProject) {
  return new Plugin<DocProject>({
    key: projectKey,
    state: { init: () => project, apply: (_transaction, current) => current },
  })
}

/** The project's people, cards and pages, for commands and copying. */
export function linksOf(state: EditorState) {
  return projectKey.getState(state)?.links.current ?? noLinks
}

const justMentioned = new WeakSet<Node>()

/** Marks a node about to be inserted by hand, so it lands instead of just being there. */
export function landing(node: Node) {
  justMentioned.add(node)
  return node
}

const controls = "button, input, select, a"

/**
 * A node drawn by React in `host`. Without a project around the editor, `host`
 * shows `fallback` instead.
 */
export class ReactNodeView implements NodeView {
  dom: HTMLElement
  contentDOM?: HTMLElement
  private readonly host: HTMLElement
  private readonly key: string
  private readonly views: ReactViews | undefined
  private readonly view: EditorView
  private readonly getPos: () => number | undefined
  private node: Node

  constructor(
    node: Node,
    view: EditorView,
    getPos: () => number | undefined,
    parts: {
      dom: HTMLElement
      host: HTMLElement
      contentDOM?: HTMLElement
      fallback: string
    }
  ) {
    this.node = node
    this.view = view
    this.getPos = getPos
    this.dom = parts.dom
    this.contentDOM = parts.contentDOM
    this.host = parts.host
    this.host.contentEditable = "false"
    this.views = projectKey.getState(view.state)?.views
    this.key = this.views?.nextKey() ?? ""
    // An inline node is drawn again each time its line splits or moves.
    const isNew = node.isInline
      ? justMentioned.delete(node)
      : this.views?.isSettled
    if (isNew) this.dom.dataset.landing = ""
    if (this.views) this.publish()
    else this.host.textContent = parts.fallback
  }

  update(node: Node) {
    if (node.type !== this.node.type) return false
    if (!node.sameMarkup(this.node)) {
      this.node = node
      this.publish()
    }
    this.node = node
    return true
  }

  destroy() {
    this.views?.remove(this.key)
  }

  /** Buttons and fields inside keep their own clicks and keys. */
  stopEvent(event: Event) {
    const target = event.target
    return (
      target instanceof Element &&
      this.host.contains(target) &&
      target.closest(controls) !== null
    )
  }

  ignoreMutation(
    mutation: MutationRecord | { type: "selection"; target: globalThis.Node }
  ) {
    return (
      this.host.contains(mutation.target) ||
      (mutation.type !== "selection" && mutation.target === this.dom)
    )
  }

  private publish() {
    this.views?.set({
      key: this.key,
      node: this.node,
      dom: this.host,
      view: this.view,
      getPos: this.getPos,
    })
  }
}
