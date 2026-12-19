import {
  initialsOf,
  toneFor,
  type AvatarTone,
} from "@/components/ui/avatar-tone"
import { cn } from "@/lib/utils"

const tones: Record<AvatarTone, string> = {
  moss: "bg-moss-soft text-moss",
  prob: "bg-prob-soft text-prob",
  warn: "bg-warn-soft text-warn",
  neutral: "bg-surface-2 text-ink-2",
}
const sizes = {
  sm: "size-[22px] text-[10px]",
  md: "size-[30px] text-[12px]",
  lg: "size-11 text-[15px]",
} as const

type AvatarSize = keyof typeof sizes

function Avatar({
  name,
  tone,
  size = "md",
  decorative = false,
  className,
}: {
  name: string
  tone?: AvatarTone
  size?: AvatarSize
  /** Next to the person's name, so it adds nothing for screen readers. */
  decorative?: boolean
  className?: string
}) {
  return (
    <span
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : name}
      aria-hidden={decorative || undefined}
      title={decorative ? undefined : name}
      data-slot="avatar"
      className={cn(
        "inline-grid shrink-0 place-items-center rounded-full font-bold tracking-[0.01em]",
        tones[tone ?? toneFor(name)],
        sizes[size],
        className
      )}
    >
      {initialsOf(name)}
    </span>
  )
}

function AvatarStack({
  people,
  max = 4,
  size = "md",
}: {
  people: ReadonlyArray<{ name: string; tone?: AvatarTone }>
  max?: number
  size?: AvatarSize
}) {
  const shown = people.slice(0, max)
  const rest = people.length - shown.length
  const ring =
    "-ml-2 shadow-[0_0_0_2px_var(--surface)] transition-[margin] duration-(--dur-move) ease-spring-soft first:ml-0 group-hover/stack:ml-[3px] group-hover/stack:first:ml-0"

  return (
    <span className="group/stack inline-flex" data-slot="avatar-stack">
      {shown.map((person) => (
        <Avatar
          key={person.name}
          name={person.name}
          tone={person.tone}
          size={size}
          className={ring}
        />
      ))}
      {rest > 0 ? (
        <span
          aria-label={`${rest} more`}
          className={cn(
            "inline-grid place-items-center rounded-full font-bold",
            tones.neutral,
            sizes[size],
            ring
          )}
        >
          +{rest}
        </span>
      ) : null}
    </span>
  )
}

export { Avatar, AvatarStack }
