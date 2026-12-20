import { clsx, type ClassValue } from "clsx"
import { extendTailwindMerge } from "tailwind-merge"

// The Feutre type scale; without it, merging `text-title-2 text-ink` would
// drop the size, taking it for a second color.
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [
        {
          text: [
            "figure",
            "display",
            "title-1",
            "title-2",
            "title-3",
            "body-lg",
            "body",
            "body-strong",
            "label",
            "caption",
            "data",
            "data-sm",
          ],
        },
      ],
    },
  },
})

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
