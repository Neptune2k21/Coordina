import { cn } from "@/lib/utils"

// Four dots of the forecast: three that land in time, one that runs late.
const markDots = [
  { cx: 6, cy: 19, r: 3, tone: "fill-moss" },
  { cx: 9, cy: 10, r: 3.4, tone: "fill-moss" },
  { cx: 17, cy: 6, r: 3.8, tone: "fill-moss" },
  { cx: 21, cy: 16, r: 2.6, tone: "fill-prob" },
] as const

/** The Coordina mark, four dots of a forecast, with the wordmark beside it. The dots hop on hover. */
export function Logo({
  size = 28,
  wordmark = true,
  className,
}: {
  size?: number
  wordmark?: boolean
  className?: string
}) {
  return (
    <span
      role={wordmark ? undefined : "img"}
      aria-label={wordmark ? undefined : "Coordina"}
      className={cn("group/logo inline-flex items-center text-ink", className)}
      style={{ gap: size * 0.36 }}
    >
      <svg
        viewBox="0 0 26 26"
        width={size}
        height={size}
        aria-hidden
        className="shrink-0 overflow-visible"
      >
        {markDots.map((dot, index) => (
          <circle
            key={index}
            cx={dot.cx}
            cy={dot.cy}
            r={dot.r}
            className={cn(
              dot.tone,
              "origin-center transition-transform duration-(--dur-move) ease-spring [transform-box:fill-box] group-hover/logo:-translate-y-[1.5px] group-hover/logo:scale-110"
            )}
            style={{ transitionDelay: `${index * 40}ms` }}
          />
        ))}
      </svg>
      {wordmark ? (
        <span
          className="font-display leading-none font-bold tracking-[-0.03em]"
          style={{ fontSize: size * 0.72 }}
        >
          Coordina
        </span>
      ) : null}
    </span>
  )
}
