import { cva } from "class-variance-authority"

const primary =
  "bg-linear-to-b from-moss-hi to-moss text-on-moss shadow-(--shadow-moss) hover:from-moss-hi hover:to-moss-hi"
const secondary =
  "bg-moss-soft text-moss hover:bg-surface hover:elevation-1 aria-expanded:bg-surface"
const ghost =
  "text-ink-2 hover:bg-tray hover:text-ink aria-expanded:bg-tray aria-expanded:text-ink"
const danger = "text-danger hover:bg-danger-soft"

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-full border-0 font-semibold whitespace-nowrap transition-[transform,background-color,box-shadow,color] duration-(--dur-state) ease-out outline-none select-none focus-visible:shadow-(--focus-ring) active:not-disabled:scale-96 active:not-disabled:duration-(--dur-instant) disabled:pointer-events-none disabled:opacity-50 aria-busy:cursor-progress [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        primary,
        secondary,
        ghost,
        danger,
        link: "rounded-sm text-moss underline-offset-4 hover:underline",
        default: primary,
        outline: secondary,
        destructive: danger,
      },
      size: {
        md: "h-10 px-[18px] text-[15px]",
        sm: "h-8 px-3.5 text-label [&_svg:not([class*='size-'])]:size-[15px]",
        icon: "size-9 text-ink-2 [&_svg:not([class*='size-'])]:size-[18px]",
        "icon-sm": "size-[30px] [&_svg:not([class*='size-'])]:size-4",
        default: "h-10 px-[18px] text-[15px]",
        xs: "h-7 px-3 text-caption",
        lg: "h-11 px-5 text-[15px]",
        "icon-xs": "size-6 [&_svg:not([class*='size-'])]:size-3.5",
        "icon-lg": "size-10",
      },
    },
    compoundVariants: [
      {
        size: ["icon", "icon-sm", "icon-xs", "icon-lg"],
        class: "active:not-disabled:scale-90",
      },
    ],
    defaultVariants: {
      variant: "secondary",
      size: "md",
    },
  }
)

export { buttonVariants }
