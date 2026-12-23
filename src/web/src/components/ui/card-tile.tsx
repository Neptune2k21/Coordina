import { cn } from "@/lib/utils"

/** One card as a tile the shape of a card. */
export function CardTile({
  fill,
  isSmall = false,
  className,
}: {
  /** How far along it is, from 0 to 1. */
  fill: number
  isSmall?: boolean
  className?: string
}) {
  return (
    <span
      className={cn(
        "relative block overflow-hidden border border-line-control bg-surface",
        isSmall ? "h-[9px] w-[7px] rounded-[2px]" : "h-4 w-3 rounded-[4px]",
        className
      )}
    >
      <span
        className="absolute inset-0 origin-bottom bg-moss transition-transform duration-(--dur-move) ease-spring-soft"
        style={{ transform: `scaleY(${fill})` }}
      />
    </span>
  )
}
