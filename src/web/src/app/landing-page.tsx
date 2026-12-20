import {
  ArrowRight,
  FlagPennant,
  LinkSimple,
  Scissors,
  UsersThree,
} from "@phosphor-icons/react"
import { Link } from "react-router"

import { Logo } from "@/components/brand/logo"
import { Tag } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ForecastDemo } from "@/features/board"
import { docsBaseUrl } from "@/lib/docs-url"

const sizeDot = { S: 7, M: 9, L: 12 } as const

const sampleCards = [
  { title: "Pricing page", size: "S" },
  { title: "Checkout flow", size: "L", waitsOn: "Pricing page" },
  { title: "Launch email", size: "M" },
] as const

/** The public front page: one promise, shown with the product itself. */
export function LandingPage() {
  return (
    <div className="min-h-svh text-ink ambient">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-5 py-5 sm:px-8">
        <Link
          to="/"
          aria-label="Coordina home"
          className="rounded-sm outline-none focus-visible:shadow-(--focus-ring)"
        >
          <Logo size={28} />
        </Link>
        <nav aria-label="Site" className="flex items-center gap-1 sm:gap-2">
          <Button asChild variant="ghost" size="sm" className="max-sm:hidden">
            <a href={docsBaseUrl}>Docs</a>
          </Button>
          <Button asChild variant="ghost" size="sm">
            <Link to="/login">Sign in</Link>
          </Button>
          <Button asChild variant="primary" size="sm">
            <Link to="/signup">Create account</Link>
          </Button>
        </nav>
      </header>

      <main>
        <section className="mx-auto grid w-full max-w-6xl items-center gap-12 px-5 pt-10 pb-20 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:pt-16">
          <div className="grid max-w-xl animate-rise gap-6">
            <h1 className="font-display text-[clamp(2.6rem,6vw,4.4rem)] leading-[1.02] font-bold tracking-[-0.035em] text-balance">
              See when the work will really be done.
            </h1>
            <p className="text-body-lg text-pretty text-ink-2">
              Coordina reads your cards, their sizes and what waits on what,
              plays the plan out a few thousand times, and shows every possible
              finish date as a dot. Move the target and watch the odds change.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button asChild variant="primary">
                <Link to="/signup">
                  Create account
                  <ArrowRight />
                </Link>
              </Button>
              <Button asChild variant="secondary">
                <Link to="/login">Sign in</Link>
              </Button>
            </div>
          </div>
          <ForecastDemo className="animate-rise [animation-delay:120ms]" />
        </section>

        <section
          aria-labelledby="how-it-works"
          className="mx-auto grid w-full max-w-6xl gap-8 px-5 pb-24 sm:px-8"
        >
          <h2
            id="how-it-works"
            className="font-display text-title-1 tracking-[-0.02em]"
          >
            Three things to write down. The forecast does the rest.
          </h2>
          <ol className="grid gap-4 md:grid-cols-3">
            <Step
              number={1}
              title="Write the work"
              body="Cards with a rough size. A card that waits on another says so."
            >
              <ul className="grid gap-1.5">
                {sampleCards.map((card) => (
                  <li
                    key={card.title}
                    className="grid gap-1 rounded-sm border border-line bg-surface px-3 py-2 elevation-1"
                  >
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
                  </li>
                ))}
              </ul>
            </Step>
            <Step
              number={2}
              title="Mark what must ship"
              body="A launch, a demo, a deadline: give it a target date."
            >
              <div className="grid gap-2 rounded-sm border border-line bg-surface p-3 elevation-1">
                <span className="text-body-strong">Public launch</span>
                <span className="inline-flex items-center gap-1.5 font-mono text-data text-prob">
                  <FlagPennant className="size-4" weight="fill" />
                  Target in 4 weeks
                </span>
              </div>
            </Step>
            <Step
              number={3}
              title="Read the odds"
              body="The chance of making it, the likely date and the safe bet, updated with every card."
            >
              <div className="grid gap-1 rounded-sm border border-line bg-surface p-3 elevation-1">
                <span className="text-[14px] text-ink-2">
                  <b className="font-display text-title-3 text-moss">86%</b> by
                  the target
                </span>
                <span className="font-mono text-data text-muted">
                  likely in 24 days · safe bet in 31
                </span>
              </div>
            </Step>
          </ol>
        </section>

        <section
          aria-labelledby="when-it-slips"
          className="mx-auto grid w-full max-w-6xl gap-6 px-5 pb-24 sm:px-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] md:items-center"
        >
          <div className="grid gap-3">
            <h2
              id="when-it-slips"
              className="font-display text-title-1 tracking-[-0.02em]"
            >
              When a date slips, it tells you what to do.
            </h2>
            <p className="text-body-lg text-ink-2">
              Coordina proposes what to take out of a milestone, or who should
              take which card, and shows the new odds before anything changes.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Proposal
              icon={<Scissors />}
              title="Cut the scope"
              before={38}
              after={86}
              detail="Take out Export PDF"
            />
            <Proposal
              icon={<UsersThree />}
              title="Share the work"
              detail="Give SSO to Grace"
              gain="Ships 6 days sooner"
            />
          </div>
        </section>

        <section className="mx-auto w-full max-w-6xl px-5 pb-20 sm:px-8">
          <div className="grid justify-items-center gap-5 rounded-xl px-6 py-12 text-center glass">
            <Logo size={40} wordmark={false} />
            <h2 className="font-display text-title-1 tracking-[-0.02em]">
              Your first forecast takes two minutes.
            </h2>
            <p className="max-w-md text-body-lg text-ink-2">
              Create a project, give it a target date, add a few cards.
            </p>
            <Button asChild variant="primary">
              <Link to="/signup">
                Create account
                <ArrowRight />
              </Link>
            </Button>
          </div>
        </section>
      </main>

      <footer className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-8 text-caption text-muted sm:px-8">
        <Logo size={20} />
        <a
          href={docsBaseUrl}
          className="rounded-sm outline-none hover:text-ink focus-visible:shadow-(--focus-ring)"
        >
          Documentation
        </a>
      </footer>
    </div>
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

function Proposal({
  icon,
  title,
  detail,
  before,
  after,
  gain,
}: {
  icon: React.ReactNode
  title: string
  detail: string
  before?: number
  after?: number
  gain?: string
}) {
  return (
    <div className="grid gap-3 rounded-lg border border-line bg-surface p-5 elevation-1">
      <span className="inline-flex items-center gap-2 text-label text-ink-2 [&_svg]:size-4">
        {icon}
        {title}
      </span>
      {before !== undefined && after !== undefined ? (
        <p className="flex items-center gap-2.5 font-display text-title-1">
          <span className="text-prob">{before}%</span>
          <ArrowRight className="size-5 text-muted" aria-label="to" />
          <span className="text-moss">{after}%</span>
        </p>
      ) : (
        <p className="font-display text-title-2 text-moss">{gain}</p>
      )}
      <p className="text-body text-ink-2">{detail}</p>
    </div>
  )
}
