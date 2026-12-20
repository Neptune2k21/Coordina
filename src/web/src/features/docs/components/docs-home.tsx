import { File, FolderSimplePlus } from "@phosphor-icons/react"

import { DocIcon } from "@/features/docs/components/doc-icon"
import type { NewPageChoice } from "@/features/docs/components/docs-sidebar"
import { titleOf } from "@/features/docs/model/doc-tree"
import type { DocPageSummary, DocTemplate } from "@/types/doc"

/** Where the docs open: recent pages to go back to, and ways to start a new one. */
export function DocsHome({
  recent,
  templates,
  canCreate,
  onOpen,
  onCreate,
}: {
  recent: DocPageSummary[]
  templates: DocTemplate[]
  canCreate: boolean
  onOpen: (page: DocPageSummary) => void
  onCreate: (choice: NewPageChoice) => void
}) {
  return (
    <div className="mx-auto grid w-full max-w-[760px] gap-10 py-6">
      <header className="grid gap-2">
        <h2 className="font-display text-[34px] leading-tight font-bold tracking-[-0.03em]">
          Documents
        </h2>
        <p className="max-w-xl text-body-lg text-ink-2">
          Specs, decisions and notes, next to the work they describe.
        </p>
      </header>

      {recent.length > 0 ? (
        <section aria-labelledby="docs-recent" className="grid gap-3">
          <h3 id="docs-recent" className="text-label text-ink-2">
            Recently opened
          </h3>
          <ul className="grid gap-2 sm:grid-cols-2">
            {recent.map((page) => (
              <li key={page.id}>
                <button
                  type="button"
                  onClick={() => onOpen(page)}
                  className="flex w-full items-center gap-3 rounded-md border border-line bg-surface px-4 py-3 text-left transition-[box-shadow,transform] duration-(--dur-state) outline-none hover:elevation-1 focus-visible:shadow-(--focus-ring)"
                >
                  <DocIcon
                    icon={page.icon}
                    kind={page.kind}
                    className="size-6 text-moss"
                  />
                  <span className="min-w-0 flex-1 truncate text-body-strong">
                    {titleOf(page)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {canCreate ? (
        <section aria-labelledby="docs-start" className="grid gap-3">
          <h3 id="docs-start" className="text-label text-ink-2">
            Start a document
          </h3>
          <ul className="grid gap-2 sm:grid-cols-3">
            <StartCard
              icon={<File weight="duotone" />}
              title="Blank page"
              body="Write freely."
              onClick={() => onCreate({ kind: "PAGE" })}
            />
            {templates.map((template) => (
              <StartCard
                key={template.template}
                icon={<DocIcon icon={template.icon} />}
                title={template.name}
                body={template.description}
                onClick={() =>
                  onCreate({ kind: "PAGE", template: template.template })
                }
              />
            ))}
            <StartCard
              icon={<FolderSimplePlus weight="duotone" />}
              title="Folder"
              body="Group pages together."
              onClick={() => onCreate({ kind: "FOLDER" })}
            />
          </ul>
        </section>
      ) : null}
    </div>
  )
}

function StartCard({
  icon,
  title,
  body,
  onClick,
}: {
  icon: React.ReactNode
  title: string
  body: string
  onClick: () => void
}) {
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        className="grid h-full w-full content-start gap-2 rounded-md border border-line bg-surface-2/70 p-4 text-left transition-[background-color,box-shadow] duration-(--dur-state) outline-none hover:bg-surface hover:elevation-1 focus-visible:shadow-(--focus-ring) [&_svg]:size-7 [&_svg]:text-moss"
      >
        {icon}
        <span className="text-body-strong">{title}</span>
        <span className="text-caption text-ink-2">{body}</span>
      </button>
    </li>
  )
}
