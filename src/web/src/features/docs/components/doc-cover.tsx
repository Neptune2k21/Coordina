import { ImageSquare, UploadSimple, X } from "@phosphor-icons/react"
import { Popover } from "radix-ui"
import { useEffect, useRef, useState } from "react"

import type { DocFiles } from "@/features/docs/editor/doc-files"
import { coverGradients } from "@/features/docs/model/doc-covers"
import { cn } from "@/lib/utils"

/** What a cover value draws: a gradient, or an image of the page loaded with the session. */
function useCoverBackground(cover: string | null, files: DocFiles) {
  const [image, setImage] = useState<{ for: string; url: string } | null>(null)
  const fileId = cover?.startsWith("file:") ? cover.slice(5) : null

  useEffect(() => {
    if (!fileId) return
    let isCurrent = true
    void files.urlOf(fileId).then(
      (url) => isCurrent && setImage({ for: fileId, url }),
      () => undefined
    )
    return () => {
      isCurrent = false
    }
  }, [fileId, files])

  if (cover?.startsWith("gradient:"))
    return coverGradients[cover.slice(9)] ?? null
  return fileId && image?.for === fileId
    ? `center / cover no-repeat url("${image.url}")`
    : null
}

/** The cover over a page, with ways to change or remove it. */
export function DocCoverBanner({
  cover,
  files,
  canEdit,
  onChange,
}: {
  cover: string
  files: DocFiles
  canEdit: boolean
  onChange: (cover: string) => void
}) {
  const background = useCoverBackground(cover, files)

  return (
    <div
      className="group/cover relative -mx-5 -mt-4 mb-2 h-44 overflow-hidden rounded-t-xl bg-tray sm:-mx-8 lg:-mx-12"
      style={background ? { background } : undefined}
    >
      {canEdit ? (
        <div className="absolute right-4 bottom-3 flex gap-1.5 opacity-0 transition-opacity duration-(--dur-state) group-focus-within/cover:opacity-100 group-hover/cover:opacity-100">
          <CoverPicker files={files} onChange={onChange}>
            <button
              type="button"
              className="rounded-sm bg-surface/90 px-2.5 py-1 text-label text-ink-2 backdrop-blur outline-none hover:text-ink focus-visible:shadow-(--focus-ring)"
            >
              Change cover
            </button>
          </CoverPicker>
          <button
            type="button"
            onClick={() => onChange("")}
            className="flex items-center gap-1 rounded-sm bg-surface/90 px-2.5 py-1 text-label text-ink-2 backdrop-blur outline-none hover:text-ink focus-visible:shadow-(--focus-ring)"
          >
            <X aria-hidden className="size-3.5" />
            Remove
          </button>
        </div>
      ) : null}
    </div>
  )
}

/** "Add cover", shown on a page that has none. */
export function AddCoverButton({
  files,
  onChange,
}: {
  files: DocFiles
  onChange: (cover: string) => void
}) {
  return (
    <CoverPicker files={files} onChange={onChange}>
      <button
        type="button"
        className="flex w-fit items-center gap-1.5 rounded-sm px-2 py-1 text-label text-muted outline-none hover:bg-tray hover:text-ink-2 focus-visible:shadow-(--focus-ring)"
      >
        <ImageSquare aria-hidden className="size-4" />
        Add cover
      </button>
    </CoverPicker>
  )
}

function CoverPicker({
  files,
  onChange,
  children,
}: {
  files: DocFiles
  onChange: (cover: string) => void
  children: React.ReactElement
}) {
  const [isOpen, setIsOpen] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const input = useRef<HTMLInputElement>(null)

  const choose = (cover: string) => {
    onChange(cover)
    setIsOpen(false)
  }

  const upload = async (file: File | undefined) => {
    if (!file) return
    setIsUploading(true)
    try {
      const saved = await files.upload(file)
      if (saved.isImage) choose(`file:${saved.id}`)
      else files.report("A cover is an image: PNG, JPEG, GIF, WebP or AVIF.")
    } catch (error) {
      files.report(
        error instanceof Error ? error.message : "The image could not be added."
      )
    } finally {
      setIsUploading(false)
    }
  }

  return (
    <Popover.Root open={isOpen} onOpenChange={setIsOpen}>
      <Popover.Trigger asChild>{children}</Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={6}
          className="z-50 grid w-72 animate-fade-in gap-3 rounded-md border border-line bg-surface p-3 elevation-2"
        >
          <p className="text-caption font-semibold text-muted">Gradients</p>
          <div className="grid grid-cols-3 gap-2">
            {Object.entries(coverGradients).map(([name, background]) => (
              <button
                key={name}
                type="button"
                aria-label={`${name} gradient`}
                title={name}
                onClick={() => choose(`gradient:${name}`)}
                style={{ background }}
                className="h-12 rounded-sm outline-none hover:ring-2 hover:ring-line-control focus-visible:shadow-(--focus-ring)"
              />
            ))}
          </div>
          <button
            type="button"
            disabled={isUploading}
            aria-busy={isUploading}
            onClick={() => input.current?.click()}
            className={cn(
              "flex h-9 items-center justify-center gap-2 rounded-sm border border-dashed border-line-control text-label text-ink-2 outline-none hover:bg-tray focus-visible:shadow-(--focus-ring)",
              isUploading && "opacity-60"
            )}
          >
            <UploadSimple aria-hidden className="size-4" />
            {isUploading ? "Uploading…" : "Upload an image"}
          </button>
          <input
            ref={input}
            type="file"
            accept="image/png,image/jpeg,image/gif,image/webp,image/avif"
            className="sr-only"
            tabIndex={-1}
            onChange={(event) => void upload(event.target.files?.[0])}
          />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
