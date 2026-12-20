import {
  ArrowRight,
  ArrowsClockwise,
  CalendarDots,
  ChartBar,
  CheckCircle,
  FlagPennant,
  LinkSimple,
  Plugs,
  Scissors,
  Tray,
  UsersThree,
} from "@phosphor-icons/react"
import type * as React from "react"

import { Tag } from "@/components/ui/badge"
import { docsBaseUrl } from "@/lib/docs-url"
import { cn } from "@/lib/utils"

/** The eyebrow, heading and lead that open each section of the landing. */
export function SectionIntro({
  id,
  eyebrow,
  title,
  lead,
  className,
}: {
  id: string
  eyebrow: string
  title: string
  lead?: string
  className?: string
}) {
  return (
    <div className={cn("grid max-w-2xl gap-3", className)}>
      <span className="font-mono text-data-sm tracking-[0.18em] text-muted uppercase">
        {eyebrow}
      </span>
      <h2
        id={id}
        className="font-display text-title-1 tracking-[-0.02em] text-balance"
      >
        {title}
      </h2>
      {lead ? <p className="text-body-lg text-ink-2">{lead}</p> : null}
    </div>
  )
}

const sizeDot = { S: 7, M: 9, L: 12 } as const

const sampleCards = [
  { title: "Pricing page", size: "S" },
  { title: "Checkout flow", size: "L", waitsOn: "Pricing page" },
  { title: "Launch email", size: "M" },
] as const

function Sample({
  className,
  children,
}: {
  className?: string
  children: React.ReactNode
}) {
  return (
    <div
      className={cn(
        "rounded-sm border border-line bg-surface p-3 elevation-1",
        className
      )}
    >
      {children}
    </div>
  )
}

/** Three things to write down, each with what it looks like in the product. */
export function HowItWorks() {
  return (
    <ol className="grid gap-4 md:grid-cols-3">
      <Step
        number={1}
        title="Write the work"
        body="Cards with a rough size. A card that waits on another says so."
      >
        <ul className="grid gap-1.5">
          {sampleCards.map((card) => (
            <li key={card.title}>
              <Sample className="grid gap-1 px-3 py-2">
                <span className="text-body-strong">{card.title}</span>
                <span className="flex items-center gap-2 text-label text-ink-2">
                  <i
                    aria-hidden
                    className="rounded-full bg-moss"
                    style={{
                      width: sizeDot[card.size],
                      height: sizeDot[card.size],
                    }}
                  />
                  {card.size}
                  {"waitsOn" in card ? (
                    <Tag tone="warn" className="ml-1">
                      <LinkSimple className="size-3.5" />
                      Waiting on {card.waitsOn}
                    </Tag>
                  ) : null}
                </span>
              </Sample>
            </li>
          ))}
        </ul>
      </Step>
      <Step
        number={2}
        title="Mark what must ship"
        body="A launch, a demo, a deadline: give it a target date."
      >
        <Sample className="grid gap-2">
          <span className="text-body-strong">Public launch</span>
          <span className="inline-flex items-center gap-1.5 font-mono text-data text-prob">
            <FlagPennant className="size-4" weight="fill" />
            Target in 4 weeks
          </span>
        </Sample>
      </Step>
      <Step
        number={3}
        title="Read the odds"
        body="The chance of making it, the likely date and the safe bet, updated with every card."
      >
        <Sample className="grid gap-1">
          <span className="text-[14px] text-ink-2">
            <b className="font-display text-title-3 text-moss">86%</b> by the
            target
          </span>
          <span className="font-mono text-data text-muted">
            likely in 24 days · safe bet in 31
          </span>
        </Sample>
      </Step>
    </ol>
  )
}

function Step({
  number,
  title,
  body,
  children,
}: {
  number: number
  title: string
  body: string
  children: React.ReactNode
}) {
  return (
    <li className="grid content-start gap-4 rounded-lg border border-line bg-surface-2/70 p-5">
      <div className="grid gap-1">
        <span className="font-mono text-data-sm text-muted">0{number}</span>
        <h3 className="font-display text-title-3">{title}</h3>
        <p className="text-body text-ink-2">{body}</p>
      </div>
      {children}
    </li>
  )
}

/** What the product does beyond the forecast, each tile with a glimpse of it. */
export function Features() {
  return (
    <ul className="grid gap-4 md:grid-cols-6">
      <Feature
        icon={<Scissors />}
        title="Proposals, not alarms"
        body="When a date slips, Coordina proposes what to take out or who should take which card, and shows the new odds before anything changes."
        className="md:col-span-4"
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <Proposal icon={<Scissors />} title="Cut the scope">
            <p className="flex items-center gap-2.5 font-display text-title-1">
              <span className="text-prob">38%</span>
              <ArrowRight className="size-5 text-muted" aria-label="to" />
              <span className="text-moss">86%</span>
            </p>
            <p className="text-body text-ink-2">Take out Export PDF</p>
          </Proposal>
          <Proposal icon={<UsersThree />} title="Share the work">
            <p className="font-display text-title-2 text-moss">
              Ships 6 days sooner
            </p>
            <p className="text-body text-ink-2">Give SSO to Grace</p>
          </Proposal>
        </div>
      </Feature>

      <Feature
        icon={<Tray />}
        title="My work, across projects"
        body="Each person sees what to do now, what comes next and what is blocked, in every project at once."
        className="md:col-span-2"
      >
        <Sample className="grid gap-2 text-body">
          <WorkRow label="Now" title="Push notifications" />
          <WorkRow
            label="Next"
            title="Store listing"
            tag={<Tag tone="moss">Ready</Tag>}
          />
          <WorkRow
            label="Blocked"
            title="Offline mode"
            tag={<Tag tone="warn">Waiting</Tag>}
          />
        </Sample>
      </Feature>

      <Feature
        icon={<ChartBar />}
        title="It learns your pace"
        body="Each finished card tells Coordina how long that size really takes for your team, and the next forecasts follow."
        className="md:col-span-2"
      >
        <Sample className="grid gap-2">
          {(
            [
              ["S", 1.0],
              ["M", 1.2],
              ["L", 1.4],
            ] as const
          ).map(([size, factor]) => (
            <span
              key={size}
              className="grid grid-cols-[1.25rem_1fr_3rem] items-center gap-2 font-mono text-data"
            >
              <span className="text-muted">{size}</span>
              <span className="h-2 overflow-hidden rounded-full bg-tray">
                <span
                  className="block h-full rounded-full bg-moss"
                  style={{ width: `${(factor / 1.4) * 100}%` }}
                />
              </span>
              <span className="text-right text-ink-2">
                {factor.toFixed(1)}×
              </span>
            </span>
          ))}
        </Sample>
      </Feature>

      <Feature
        icon={<CalendarDots />}
        title="Try another date"
        body="Drag the target and see what a later date would buy, before promising anything."
        className="md:col-span-2"
      >
        <Sample className="grid gap-1.5 font-mono text-data">
          <DateOdds date="Mar 15" share={41} />
          <DateOdds date="Mar 24" share={81} />
        </Sample>
      </Feature>

      <Feature
        icon={<LinkSimple />}
        title="What waits on what"
        body="Dependencies shape the plan: a card starts once what it waits on is done, and the forecast knows it."
        className="md:col-span-2"
      >
        <Sample className="grid gap-1.5 text-body">
          <span className="flex items-center justify-between gap-2">
            Checkout flow
            <Tag tone="moss">
              <CheckCircle className="size-3.5" weight="fill" />
              Done
            </Tag>
          </span>
          <span className="flex items-center justify-between gap-2">
            Store listing
            <Tag tone="moss">Ready</Tag>
          </span>
        </Sample>
      </Feature>
    </ul>
  )
}

function Feature({
  icon,
  title,
  body,
  className,
  children,
}: {
  icon: React.ReactNode
  title: string
  body: string
  className?: string
  children: React.ReactNode
}) {
  return (
    <li
      className={cn(
        "grid content-between gap-5 rounded-lg border border-line bg-surface-2/70 p-5",
        className
      )}
    >
      <div className="grid gap-1.5">
        <span className="grid size-8 place-items-center rounded-full bg-moss-soft text-moss [&_svg]:size-4">
          {icon}
        </span>
        <h3 className="mt-1 font-display text-title-3">{title}</h3>
        <p className="max-w-prose text-body text-ink-2">{body}</p>
      </div>
      {children}
    </li>
  )
}

function Proposal({
  icon,
  title,
  children,
}: {
  icon: React.ReactNode
  title: string
  children: React.ReactNode
}) {
  return (
    <div className="grid gap-2 rounded-lg border border-line bg-surface p-4 elevation-1">
      <span className="inline-flex items-center gap-2 text-label text-ink-2 [&_svg]:size-4">
        {icon}
        {title}
      </span>
      {children}
    </div>
  )
}

function WorkRow({
  label,
  title,
  tag,
}: {
  label: string
  title: string
  tag?: React.ReactNode
}) {
  return (
    <span className="grid grid-cols-[4rem_1fr_auto] items-center gap-2">
      <span className="font-mono text-data-sm text-muted uppercase">
        {label}
      </span>
      <span className="truncate">{title}</span>
      {tag}
    </span>
  )
}

function DateOdds({ date, share }: { date: string; share: number }) {
  return (
    <span className="grid grid-cols-[3.5rem_1fr_2.5rem] items-center gap-2">
      <span className="text-ink-2">{date}</span>
      <span className="h-2 overflow-hidden rounded-full bg-tray">
        <span
          className={cn(
            "block h-full rounded-full",
            share >= 80 ? "bg-moss" : "bg-prob"
          )}
          style={{ width: `${share}%` }}
        />
      </span>
      <span
        className={cn("text-right", share >= 80 ? "text-moss" : "text-prob")}
      >
        {share}%
      </span>
    </span>
  )
}

/** Why the numbers can be trusted, and how other tools reach them. */
export function Trust() {
  return (
    <ul className="grid gap-px overflow-hidden rounded-xl border border-line bg-line md:grid-cols-3">
      <TrustPoint
        icon={<ArrowsClockwise />}
        title="Same board, same answer"
        body="The forecast is reproducible. Ask twice, get the same odds, so a number can be checked rather than believed."
      />
      <TrustPoint
        icon={<CheckCircle />}
        title="Nothing changes behind your back"
        body="Every proposal shows its odds first. The board only changes once someone on the team agrees."
      />
      <TrustPoint
        icon={<Plugs />}
        title="Open to your tools"
        body="Everything is in a typed, documented HTTP API. An assistant or a script sees and does what its user can, no more."
        link={{ href: `${docsBaseUrl}/assistants`, label: "Read the guide" }}
      />
    </ul>
  )
}

function TrustPoint({
  icon,
  title,
  body,
  link,
}: {
  icon: React.ReactNode
  title: string
  body: string
  link?: { href: string; label: string }
}) {
  return (
    <li className="grid content-start gap-2 bg-surface-2 p-6">
      <span className="text-moss [&_svg]:size-5">{icon}</span>
      <h3 className="font-display text-title-3">{title}</h3>
      <p className="text-body text-ink-2">{body}</p>
      {link ? (
        <a
          href={link.href}
          className="inline-flex w-fit items-center gap-1 rounded-sm text-label text-moss outline-none hover:underline focus-visible:shadow-(--focus-ring)"
        >
          {link.label}
          <ArrowRight className="size-3.5" />
        </a>
      ) : null}
    </li>
  )
}
