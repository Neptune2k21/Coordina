import { ArrowRight } from "@phosphor-icons/react"
import type * as React from "react"
import { Link } from "react-router"

import {
  Features,
  HowItWorks,
  SectionIntro,
  Trust,
} from "@/app/landing-sections"
import { Logo } from "@/components/brand/logo"
import { Button } from "@/components/ui/button"
import { LaunchDemo, ProductFilm } from "@/features/board"
import { docsBaseUrl } from "@/lib/docs-url"

const sections = [
  { id: "how-it-works", label: "How it works" },
  { id: "film", label: "The film" },
  { id: "features", label: "Features" },
] as const

const proofs = ["Thousands of runs", "Odds before changes", "Learns your pace"]

/** The public front page: one promise, shown with the product itself. */
export function LandingPage() {
  return (
    <div className="min-h-svh text-ink ambient">
      <header className="sticky top-0 z-30 border-b border-line/60 bg-bg/75 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-5 py-3.5 sm:px-8">
          <Link
            to="/"
            aria-label="Coordina home"
            className="rounded-sm outline-none focus-visible:shadow-(--focus-ring)"
          >
            <Logo size={28} />
          </Link>
          <nav aria-label="Site" className="flex items-center gap-1 sm:gap-2">
            {sections.map((section) => (
              <Button
                key={section.id}
                asChild
                variant="ghost"
                size="sm"
                className="max-lg:hidden"
              >
                <a href={`#${section.id}`}>{section.label}</a>
              </Button>
            ))}
            <Button asChild variant="ghost" size="sm" className="max-sm:hidden">
              <a href={docsBaseUrl}>Docs</a>
            </Button>
            <span aria-hidden className="mx-1 h-5 w-px bg-line max-lg:hidden" />
            <Button asChild variant="ghost" size="sm">
              <Link to="/login">Sign in</Link>
            </Button>
            <Button asChild variant="primary" size="sm">
              <Link to="/signup">Create account</Link>
            </Button>
          </nav>
        </div>
      </header>

      <main>
        <section className="mx-auto grid w-full max-w-6xl items-center gap-12 px-5 pt-12 pb-24 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:pt-20">
          <div className="grid max-w-xl animate-rise gap-6">
            <h1 className="font-display text-[clamp(2.6rem,6vw,4.4rem)] leading-[1.02] font-bold tracking-[-0.035em] text-balance">
              See when the work will really be done.
            </h1>
            <p className="text-body-lg text-pretty text-ink-2">
              Coordina reads your cards, their sizes and what waits on what,
              plays the plan out a few thousand times, and shows every possible
              finish date as a dot. When the date can't move, it tells you what
              to change.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button asChild variant="primary">
                <Link to="/signup">
                  Create account
                  <ArrowRight />
                </Link>
              </Button>
              <Button asChild variant="secondary">
                <a href="#film">Watch the film</a>
              </Button>
            </div>
            <ul className="flex flex-wrap gap-x-5 gap-y-2 pt-2 text-label text-ink-2">
              {proofs.map((proof) => (
                <li key={proof} className="inline-flex items-center gap-2">
                  <i aria-hidden className="size-1.5 rounded-full bg-moss" />
                  {proof}
                </li>
              ))}
            </ul>
          </div>
          <LaunchDemo className="animate-rise [animation-delay:120ms]" />
        </section>

        <Section id="how-it-works">
          <SectionIntro
            id="how-it-works-title"
            eyebrow="How it works"
            title="Three things to write down. The forecast does the rest."
          />
          <HowItWorks />
        </Section>

        <Section id="film">
          <SectionIntro
            id="film-title"
            eyebrow="One launch · five chapters"
            title="From “should be” to a date you can promise."
            lead="Follow Nadia, Sam and Jun through three weeks before a trade show: the doubt, the work, the call, and what Coordina learns for next time."
          />
          <ProductFilm />
        </Section>

        <Section id="features">
          <SectionIntro
            id="features-title"
            eyebrow="Features"
            title="Everything a team needs to keep its promises."
            lead="The forecast is the start. Coordina also tells you what to change, who should do what next, and gets better with every card you finish."
          />
          <Features />
        </Section>

        <Section id="trust">
          <SectionIntro
            id="trust-title"
            eyebrow="Built to be trusted"
            title="Numbers you can check, changes you agree to."
          />
          <Trust />
        </Section>

        <section className="mx-auto w-full max-w-6xl px-5 pb-24 sm:px-8">
          <div className="grid justify-items-center gap-5 rounded-xl px-6 py-14 text-center glass">
            <Logo size={40} wordmark={false} />
            <h2 className="font-display text-title-1 tracking-[-0.02em]">
              Your first forecast takes two minutes.
            </h2>
            <p className="max-w-md text-body-lg text-ink-2">
              Create a project, give it a target date, add a few cards.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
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
        </section>
      </main>

      <footer className="border-t border-line/60">
        <div className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-12 sm:px-8 md:grid-cols-[minmax(0,1.6fr)_repeat(3,minmax(0,1fr))]">
          <div className="grid content-start gap-3">
            <Logo size={24} />
            <p className="max-w-xs text-body text-ink-2">
              See when the work will really be done.
            </p>
          </div>
          <FooterLinks title="Product">
            {sections.map((section) => (
              <FooterLink key={section.id} href={`#${section.id}`}>
                {section.label}
              </FooterLink>
            ))}
          </FooterLinks>
          <FooterLinks title="Resources">
            <FooterLink href={docsBaseUrl}>Documentation</FooterLink>
            <FooterLink href={`${docsBaseUrl}/assistants`}>
              Assistants guide
            </FooterLink>
            <FooterLink href={`${docsBaseUrl}/api-reference`}>
              API reference
            </FooterLink>
          </FooterLinks>
          <FooterLinks title="Account">
            <li>
              <Link to="/login" className={footerLink}>
                Sign in
              </Link>
            </li>
            <li>
              <Link to="/signup" className={footerLink}>
                Create account
              </Link>
            </li>
          </FooterLinks>
        </div>
      </footer>
    </div>
  )
}

function Section({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="mx-auto grid w-full max-w-6xl scroll-mt-20 gap-8 px-5 pb-28 sm:px-8"
    >
      {children}
    </section>
  )
}

const footerLink =
  "rounded-sm text-body text-ink-2 outline-none hover:text-ink focus-visible:shadow-(--focus-ring)"

function FooterLinks({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <nav aria-label={title} className="grid content-start gap-3">
      <h2 className="text-label text-muted">{title}</h2>
      <ul className="grid gap-2">{children}</ul>
    </nav>
  )
}

function FooterLink({
  href,
  children,
}: {
  href: string
  children: React.ReactNode
}) {
  return (
    <li>
      <a href={href} className={footerLink}>
        {children}
      </a>
    </li>
  )
}
