import { useEffect, useMemo } from "react"

import {
  getDocFile,
  uploadDocFile,
  type DocsScope,
} from "@/features/docs/api/docs-api"
import type { DocFiles } from "@/features/docs/editor/doc-files"
import {
  docFilesSource,
  parseDocFilesSource,
} from "@/features/docs/model/doc-files-source"
import { ApiError } from "@/lib/api"
import { toast } from "@/lib/toast"

/**
 * A page's files for its editor and cover. Each image is fetched once with
 * the user's session and shown from a local address, since files are never
 * public; the addresses are released when the page closes.
 */
export function useDocFiles(scope: DocsScope, pageId: string): DocFiles {
  const files = useMemo(() => {
    const urls = new Map<string, Promise<string>>()

    const service: DocFiles & { release: () => void } = {
      upload: (file) => uploadDocFile(scope, pageId, file),
      source: docFilesSource(scope, pageId),
      adopt: async (source, fileId, name) => {
        const from = parseDocFilesSource(source)
        if (!from) throw new Error("Not a page of Coordina.")
        const blob = await getDocFile(
          { ...scope, ...from },
          from.pageId,
          fileId
        )
        return uploadDocFile(
          scope,
          pageId,
          new File([blob], name || "file", { type: blob.type })
        )
      },
      urlOf: (fileId) => {
        let url = urls.get(fileId)
        if (!url) {
          url = getDocFile(scope, pageId, fileId).then((blob) =>
            URL.createObjectURL(blob)
          )
          url.catch(() => urls.delete(fileId))
          urls.set(fileId, url)
        }
        return url
      },
      download: async (fileId, name) => {
        try {
          const blob = await getDocFile(scope, pageId, fileId)
          const url = URL.createObjectURL(blob)
          const link = document.createElement("a")
          link.href = url
          link.download = name
          link.click()
          setTimeout(() => URL.revokeObjectURL(url), 10_000)
        } catch (error) {
          toast({
            message:
              error instanceof ApiError
                ? error.message
                : `${name} could not be downloaded.`,
          })
        }
      },
      report: (message) => toast({ message }),
      release: () => {
        for (const url of urls.values())
          void url.then(
            (address) => URL.revokeObjectURL(address),
            () => undefined
          )
        urls.clear()
      },
    }
    return service
  }, [pageId, scope])

  useEffect(() => () => files.release(), [files])

  return files
}
