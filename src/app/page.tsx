import Link from "next/link";
import { Caveat } from "next/font/google";
import { ArrowRight, CalendarCheck, Check, ChevronDown, Globe, ImageIcon, PenLine, Search, ShoppingBag, Smartphone, Sparkles, UtensilsCrossed, X } from "lucide-react";
import { Logo, LogoMark, GithubMark } from "@/components/brand/logo";
import { Pom } from "@/components/canvas/pom";
import { HeroDemo } from "@/components/landing/hero-demo";
import { Showcase } from "@/components/landing/showcase";
import { features, PAID_PLANS, PLANS, TRIAL_OPEN } from "@/convex/plans";

const GITHUB = "https://github.com/NathanTDL/pompi_agents";

/** For the hand-written notes on the page. */
const hand = Caveat({ subsets: ["latin"], weight: ["600"] });

export default function Home() {
  return (
    <div className="pompi-grain min-h-dvh overflow-x-hidden bg-[#FAF9F6] text-ink">
      <Nav />
      <Hero />
      <Examples />
      <Steps />
      <Needs />
      <Team />
      <Audiences />
      <Compare />
      <Pricing />
      <Faq />
      <FinalCta />
      <Footer />
    </div>
  );
}

/* ---------------- shared bits ---------------- */

/** The page's one main action, used all the way down. */
function StartButton({ big, light }: { big?: boolean; light?: boolean }) {
  return (
    <Link
      href="/app"
      className={`group inline-flex items-center gap-2 rounded-full font-semibold transition-all hover:-translate-y-0.5 ${big ? "h-14 px-7 text-[16px]" : "h-12 px-6 text-[15px]"} ${
        light ? "bg-white text-ink hover:bg-white/90" : "bg-ink text-white shadow-[0_14px_30px_-14px_rgba(22,21,26,0.8)] hover:bg-black"
      }`}
    >
      {TRIAL_OPEN ? "Start free" : "Start your website"} <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
    </Link>
  );
}

/** Small print under a main button: what people worry about before they click. */
function Reassure({ light }: { light?: boolean }) {
  return <p className={`mt-3 text-[13px] ${light ? "text-white/55" : "text-muted"}`}>{TRIAL_OPEN ? "3 days free, no card · Then from $19 a month" : "From $19 a month · Cancel any time"} · Works in your browser</p>;
}

/** A section's label: mono caps, like a tag on a board. */
function Tag({ children, tone = "plain" }: { children: React.ReactNode; tone?: "plain" | "sticky" }) {
  return (
    <p className={`inline-flex items-center font-mono text-[12px] font-semibold tracking-[0.14em] uppercase ${tone === "sticky" ? "rounded-md bg-[#FFE48C] px-2.5 py-1 text-ink" : "text-muted"}`}>
      {children}
    </p>
  );
}

function H2({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <h2 className={`text-[clamp(2.2rem,4.6vw,3.6rem)] leading-[1] font-bold tracking-[-0.045em] text-balance ${className}`}>{children}</h2>;
}

/* ---------------- nav ---------------- */

function Nav() {
  return (
    <header className="sticky top-0 z-50 border-b border-black/[0.05] bg-[#FAF9F6]/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
        <Logo />
        <nav className="hidden items-center gap-8 text-[14px] font-medium text-ink-2 md:flex">
          <a href="#examples" className="hover:text-ink">Examples</a>
          <a href="#how" className="hover:text-ink">How it works</a>
          <a href="#pricing" className="hover:text-ink">Pricing</a>
          <a href="#faq" className="hover:text-ink">FAQ</a>
        </nav>
        <div className="flex items-center gap-1.5">
          <a href={GITHUB} aria-label="Pompi on GitHub" className="hidden size-9 items-center justify-center rounded-full text-ink-2 hover:bg-black/[0.05] sm:flex">
            <GithubMark className="size-[18px]" />
          </a>
          <Link href="/login" className="hidden h-9 items-center rounded-full px-3.5 text-[14px] font-medium text-ink-2 hover:bg-black/[0.05] sm:flex">
            Sign in
          </Link>
          <Link href="/app" className="flex h-9 items-center rounded-full bg-ink px-4 text-[14px] font-semibold text-white hover:bg-black">
            {TRIAL_OPEN ? "Start free" : "Get started"}
          </Link>
        </div>
      </div>
    </header>
  );
}

/* ---------------- hero ---------------- */

function Hero() {
  return (
    <section className="relative">
      <div className="mx-auto max-w-6xl px-5 pt-16 text-center sm:px-8 sm:pt-24">
        <div className="animate-fade-up">
          <Tag tone="sticky">No code. No designer. No agency.</Tag>
        </div>
        <h1 className="mx-auto mt-7 max-w-5xl animate-fade-up text-[clamp(2.9rem,7.6vw,6rem)] leading-[0.95] font-bold tracking-[-0.055em] [animation-delay:80ms]">
          The whiteboard that{" "}
          <br className="hidden sm:block" />
          <span className="text-black/35">builds your website.</span>
        </h1>
        <p className="mx-auto mt-7 max-w-2xl animate-fade-up text-[clamp(1.05rem,1.6vw,1.25rem)] leading-relaxed text-pretty text-ink-2 [animation-delay:160ms]">
          Show it the sites you love and tell it about your business. An AI team designs your site, builds it and puts it live. When something changes, just say so.
        </p>
        <div className="mt-9 flex animate-fade-up flex-col items-center [animation-delay:200ms]">
          <div className="flex flex-wrap items-center justify-center gap-3">
            <StartButton big />
            <a href="#examples" className="inline-flex h-14 items-center rounded-full px-5 text-[15px] font-semibold text-ink hover:bg-black/[0.05]">
              See examples
            </a>
          </div>
          <Reassure />
        </div>
      </div>

      <div className="relative mx-auto mt-14 max-w-6xl animate-fade-up px-3 [animation-delay:260ms] sm:mt-16 sm:px-8">
        <p className={`${hand.className} absolute -top-9 right-6 hidden rotate-[-4deg] items-center gap-2 text-[22px] text-[#7B4DFF] sm:right-12 sm:flex`}>
          watch it work
          <svg width="34" height="26" viewBox="0 0 34 26" fill="none" className="mt-3">
            <path d="M2 3c9 2 19 8 27 19" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            <path d="M22 21l7 2 1-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </p>
        <div className="pompi-window overflow-hidden rounded-[20px] bg-white">
          <AppChrome />
          <HeroDemo />
        </div>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-x-7 gap-y-3 text-[14px] text-muted">
          <span className="font-mono text-[11.5px] font-semibold tracking-[0.14em] uppercase">Made for</span>
          {["Cafés and restaurants", "Shops", "Studios and salons", "Freelancers", "Side projects"].map((p) => (
            <span key={p} className="font-semibold tracking-[-0.01em] text-ink-2">
              {p}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}

/** The app's frame around the demo board: what Pompi itself looks like. */
function AppChrome() {
  return (
    <div className="flex items-center justify-between border-b border-black/[0.06] bg-white px-4 py-2.5">
      <div className="flex items-center gap-3">
        <div className="hidden gap-1.5 sm:flex">
          <span className="size-3 rounded-full bg-[#FF5F57]" />
          <span className="size-3 rounded-full bg-[#FEBC2E]" />
          <span className="size-3 rounded-full bg-[#28C840]" />
        </div>
        <div className="flex items-center gap-2 rounded-lg px-2 py-1">
          <LogoMark className="size-5" />
          <span className="text-[13px] text-muted">Kaffa House</span>
          <span className="text-[13px] text-black/25">/</span>
          <span className="text-[13px] font-semibold">New website</span>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <div className="hidden -space-x-1.5 sm:flex">
          {[
            ["M", "#9747FF"],
            ["S", "#0FA394"],
          ].map(([l, c]) => (
            <span key={l} className="flex size-7 items-center justify-center rounded-full border-2 border-white text-[11px] font-bold text-white" style={{ background: c }}>
              {l}
            </span>
          ))}
          {["#14AE5C", "#FF24BD", "#FF8A00"].map((c) => (
            <span key={c} className="flex size-7 items-center justify-center rounded-full border-2 border-white" style={{ background: `color-mix(in srgb, ${c} 22%, white)` }}>
              <Pom color={c} size={22} head />
            </span>
          ))}
        </div>
        <span className="rounded-lg bg-figblue px-3 py-1.5 text-[12px] font-semibold text-white">Share</span>
      </div>
    </div>
  );
}

/* ---------------- examples ---------------- */

function Examples() {
  return (
    <section id="examples" className="mx-auto max-w-6xl scroll-mt-20 px-5 pt-32 sm:px-8">
      <div className="text-center">
        <Tag>Examples</Tag>
        <H2 className="mx-auto mt-4 max-w-3xl">
          A site that looks like yours, <span className="text-black/35">not a template.</span>
        </H2>
        <p className="mx-auto mt-5 max-w-xl text-[17px] leading-relaxed text-muted">Every site starts from what you show the team: the sites you like, your photos and your own words. So no two come out the same.</p>
      </div>
      <Showcase />
    </section>
  );
}

/* ---------------- how it works ---------------- */

function Steps() {
  const steps = [
    {
      title: "Show what you like",
      body: "Paste the sites you love, your logo and photos, and a few words about your business. That's the whole brief.",
      visual: (
        <div className="relative flex h-full items-center justify-center">
          <div className="absolute top-8 left-[16%] w-[112px] rotate-[-5deg] overflow-hidden rounded-lg bg-white shadow-md ring-1 ring-black/[0.06]">
            <div className="h-[56px] bg-gradient-to-br from-[#8A5A3C] to-[#2B1A10]" />
            <div className="space-y-1 p-2">
              <div className="h-1.5 w-3/4 rounded-full bg-black/20" />
              <div className="h-1.5 w-1/2 rounded-full bg-black/10" />
            </div>
          </div>
          <div className="absolute top-12 right-[14%] w-[112px] rotate-[4deg] overflow-hidden rounded-lg bg-[#F7F1E8] p-2 shadow-md ring-1 ring-black/[0.06]">
            <div className="h-2 w-2/3 rounded-full bg-[#3B2416]/60" />
            <div className="mt-1.5 grid grid-cols-3 gap-1">
              {["#C8813A", "#7A8B5C", "#E2C9A6"].map((c) => (
                <div key={c} className="h-8 rounded" style={{ background: c }} />
              ))}
            </div>
          </div>
          <div className="pompi-sticky absolute bottom-6 left-1/2 w-[120px] -translate-x-1/2 rotate-[-2deg] rounded-[3px] bg-[#FFE48C] px-2.5 py-2 text-[12.5px] leading-tight font-semibold">love the big photos</div>
        </div>
      ),
    },
    {
      title: "Say yes, and it's live",
      body: "The team designs it, writes it and builds it while you watch. Nothing goes public until you say so. Then you get your link.",
      visual: (
        <div className="relative flex h-full items-center justify-center">
          <div className="w-[230px] rounded-xl bg-white p-3 shadow-[0_12px_26px_-14px_rgba(0,0,0,0.35)] ring-1 ring-black/[0.05]">
            <p className="text-[11px] font-semibold text-[#14AE5C]">Dev · Ready</p>
            <p className="mt-1 text-[12.5px] leading-snug">Built from your picks. Put it live?</p>
            <div className="mt-2 flex gap-1.5">
              <span className="rounded-md bg-ink px-2 py-1 text-[10.5px] font-semibold text-white">Put it live</span>
              <span className="rounded-md border border-black/10 px-2 py-1 text-[10.5px] font-semibold">Not now</span>
            </div>
          </div>
          <div className="absolute top-[66%] left-[64%] animate-float">
            <svg width="18" height="20" viewBox="0 0 20 22"><path d="M2.5 1.8v16.9c0 .5.6.7.9.4l4.4-4.6c.2-.2.5-.3.8-.3h6.6c.5 0 .7-.6.4-.9L3.4 1.4c-.3-.3-.9-.1-.9.4Z" fill="#0D99FF" stroke="white" strokeWidth="1.5" /></svg>
          </div>
        </div>
      ),
    },
    {
      title: "Change it in plain words",
      body: "New hours, a new menu, a sale this weekend: write it on the board, and the team updates your live site.",
      visual: (
        <div className="flex h-full flex-col items-center justify-center gap-2.5 px-6">
          <span className="text-[17px] font-semibold tracking-[-0.01em]">Open at 8 on Sundays now</span>
          <span className="flex items-center gap-1.5 rounded-full bg-white py-1 pr-3 pl-1 text-[12px] font-semibold shadow-sm ring-1 ring-black/[0.06]">
            <span className="flex size-6 items-center justify-center rounded-full bg-[#DDF6E5]">
              <Pom color="#14AE5C" size={20} head />
            </span>
            Done, and it&apos;s live
          </span>
        </div>
      ),
    },
  ];
  return (
    <section id="how" className="mx-auto max-w-6xl scroll-mt-20 px-5 pt-32 sm:px-8">
      <div className="text-center">
        <Tag>How it works</Tag>
        <H2 className="mx-auto mt-4 max-w-3xl">
          Three steps. <span className="text-black/35">No code.</span>
        </H2>
      </div>
      <div className="mt-12 grid gap-5 md:grid-cols-3">
        {steps.map((s, i) => (
          <div key={s.title} className="rounded-3xl bg-white p-2 ring-1 ring-black/[0.06]">
            <div className="pompi-canvas h-48 overflow-hidden rounded-[20px]" style={{ backgroundSize: "18px 18px" }}>
              {s.visual}
            </div>
            <div className="px-4 pt-5 pb-5">
              <p className="font-mono text-[12px] font-semibold text-muted">{`0${i + 1}`}</p>
              <h3 className="mt-1.5 text-[21px] font-bold tracking-[-0.025em]">{s.title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-muted">{s.body}</p>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-10 flex flex-col items-center">
        <StartButton />
      </div>
    </section>
  );
}

/* ---------------- what your site can do ---------------- */

function Needs() {
  const needs = [
    { icon: UtensilsCrossed, color: "#C8813A", title: "Menu, prices and hours", body: "Kept up to date whenever you say." },
    { icon: CalendarCheck, color: "#0D99FF", title: "Bookings and sign-ups", body: "Tables, chairs, classes and calls." },
    { icon: ShoppingBag, color: "#F24822", title: "Sell online", body: "Products, prices and a way to pay." },
    { icon: ImageIcon, color: "#7B4DFF", title: "Show your work", body: "Galleries and portfolios that load fast." },
    { icon: PenLine, color: "#FF24BD", title: "Words in your voice", body: "Juno writes every page, never invents facts." },
    { icon: Smartphone, color: "#14AE5C", title: "Great on phones", body: "Checked at phone size before it goes live." },
    { icon: Search, color: "#0FA394", title: "Easy to find", body: "Titles and descriptions set up for Google." },
    { icon: Globe, color: "#FF8A00", title: "Your own domain", body: "yourcafe.com, set up step by step." },
  ];
  return (
    <section className="mx-auto max-w-6xl px-5 pt-32 sm:px-8">
      <div className="text-center">
        <Tag>Everything included</Tag>
        <H2 className="mx-auto mt-4 max-w-3xl">
          Everything your site needs, <span className="text-black/35">done for you.</span>
        </H2>
      </div>
      <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {needs.map((n) => (
          <div key={n.title} className="rounded-3xl bg-white p-6 ring-1 ring-black/[0.06]">
            <span className="flex size-11 items-center justify-center rounded-2xl" style={{ background: `color-mix(in srgb, ${n.color} 14%, white)` }}>
              <n.icon className="size-[21px]" style={{ color: n.color }} strokeWidth={2.2} />
            </span>
            <h3 className="mt-5 text-[17px] font-bold tracking-[-0.02em]">{n.title}</h3>
            <p className="mt-1.5 text-[14.5px] leading-relaxed text-muted">{n.body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ---------------- the team ---------------- */

function Team() {
  const team = [
    { name: "Dev", role: "Builder", color: "#14AE5C", job: "Builds your site on its own computer and puts it live." },
    { name: "Ivy", role: "Designer", color: "#FF8A00", job: "Turns the sites you like into your colours, fonts and layout." },
    { name: "Juno", role: "Copywriter", color: "#FF24BD", job: "Writes your pages in your voice, from what you tell it." },
    { name: "Rae", role: "Researcher", color: "#0D99FF", job: "Looks at what others near you do, so yours stands out." },
  ];
  return (
    <section className="mx-auto max-w-6xl px-5 pt-32 sm:px-8">
      <div className="relative overflow-hidden rounded-[36px] bg-ink px-6 py-16 text-white sm:px-12 sm:py-20">
        <div className="pointer-events-none absolute inset-0 opacity-[0.08]" style={{ backgroundImage: "radial-gradient(circle, #fff 1px, transparent 1.3px)", backgroundSize: "22px 22px" }} />
        <div className="relative">
          <p className="font-mono text-[12px] font-semibold tracking-[0.14em] text-white/50 uppercase">Your team</p>
          <h2 className="mt-4 max-w-3xl text-[clamp(2.2rem,4.6vw,3.6rem)] leading-[1] font-bold tracking-[-0.045em] text-balance">
            Four experts, <span className="text-white/40">on every website board.</span>
          </h2>
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {team.map((a) => (
              <div key={a.name} className="rounded-3xl bg-white/[0.05] p-6 ring-1 ring-white/10">
                <span className="flex size-14 items-center justify-center rounded-2xl" style={{ background: `color-mix(in srgb, ${a.color} 25%, transparent)` }}>
                  <Pom color={a.color} size={46} head />
                </span>
                <p className="mt-5 text-[20px] font-bold tracking-[-0.02em]">
                  {a.name} <span className="text-[14px] font-medium text-white/45">{a.role}</span>
                </p>
                <p className="mt-1.5 text-[14.5px] leading-relaxed text-white/60">{a.job}</p>
              </div>
            ))}
          </div>
          <p className="mt-8 max-w-2xl text-[15px] leading-relaxed text-white/55">They ask before anything goes public, remember your site for next time, and can also write your posts and emails. Add more teammates whenever you need them.</p>
        </div>
      </div>
    </section>
  );
}

/* ---------------- for you, or for your clients ---------------- */

function Audiences() {
  const sides = [
    {
      tag: "For your business",
      title: "Your site, without hiring anyone.",
      body: "Tell the team about you, show what you like, and get a site that looks like yours. When something changes, just write it on the board.",
      points: ["No code and no design skills", "It's yours, on your own free Vercel account", "Updates in plain words, any time"],
      color: "#14AE5C",
      bg: "#E9F8EE",
    },
    {
      tag: "For freelancers",
      title: "Build sites for clients, faster.",
      body: "Invite your client to the board. They pin what they like and answer the team's questions; you steer, the agents build, and the client approves before it goes live.",
      points: ["Clients join free with a link", "References, feedback and approvals in one place", "One board per client, kept for every change after"],
      color: "#7B4DFF",
      bg: "#F1EBFF",
    },
  ];
  return (
    <section className="mx-auto max-w-6xl px-5 pt-32 sm:px-8">
      <div className="text-center">
        <Tag>Who it&apos;s for</Tag>
        <H2 className="mx-auto mt-4 max-w-3xl">
          For your business, <span className="text-black/35">or your clients&apos;.</span>
        </H2>
      </div>
      <div className="mt-12 grid gap-5 md:grid-cols-2">
        {sides.map((s) => (
          <div key={s.tag} className="flex flex-col rounded-[28px] p-8 ring-1 ring-black/[0.06]" style={{ background: s.bg }}>
            <p className="font-mono text-[12px] font-semibold tracking-[0.14em] uppercase" style={{ color: s.color }}>
              {s.tag}
            </p>
            <h3 className="mt-3 text-[clamp(1.6rem,2.6vw,2.1rem)] leading-[1.05] font-bold tracking-[-0.035em]">{s.title}</h3>
            <p className="mt-3 text-[15.5px] leading-relaxed text-ink-2">{s.body}</p>
            <ul className="mt-6 space-y-3">
              {s.points.map((p) => (
                <li key={p} className="flex items-start gap-2.5 text-[15px] font-medium">
                  <span className="mt-0.5 flex size-[18px] shrink-0 items-center justify-center rounded-full text-white" style={{ background: s.color }}>
                    <Check className="size-3" strokeWidth={3} />
                  </span>
                  {p}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ---------------- compare ---------------- */

function Compare() {
  const builders = ["Pick a template, then fill it in yourself", "Looks like everyone else's site", "Every change after launch is on you"];
  const pompi = ["Show what you like; the team builds it", "Designed from your own picks", "Ask for changes in plain words"];
  return (
    <section className="mx-auto max-w-6xl px-5 pt-32 sm:px-8">
      <div className="text-center">
        <Tag>Why Pompi</Tag>
        <H2 className="mx-auto mt-4 max-w-3xl">Not another site builder.</H2>
        <p className="mx-auto mt-5 max-w-xl text-[17px] leading-relaxed text-muted">Site builders hand you a template and a to-do list. Pompi hands the work to a team.</p>
      </div>
      <div className="mx-auto mt-12 grid max-w-4xl overflow-hidden rounded-3xl ring-1 ring-black/[0.07] md:grid-cols-2">
        <div className="bg-[#F1F0EC] p-8">
          <p className="text-[15px] font-semibold text-muted">Website builders</p>
          <ul className="mt-5 space-y-4">
            {builders.map((c) => (
              <li key={c} className="flex items-start gap-3 text-[15.5px] text-muted">
                <X className="mt-0.5 size-[18px] shrink-0 text-black/30" /> {c}
              </li>
            ))}
          </ul>
        </div>
        <div className="bg-white p-8">
          <p className="flex items-center gap-2 text-[15px] font-semibold">
            <LogoMark className="size-5" /> Pompi
          </p>
          <ul className="mt-5 space-y-4">
            {pompi.map((c) => (
              <li key={c} className="flex items-start gap-3 text-[15.5px] font-medium">
                <span className="mt-0.5 flex size-[18px] shrink-0 items-center justify-center rounded-full bg-[#14AE5C] text-white">
                  <Check className="size-3" strokeWidth={3} />
                </span>
                {c}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

/* ---------------- pricing ---------------- */

function Pricing() {
  return (
    <section id="pricing" className="mx-auto max-w-6xl scroll-mt-20 px-5 pt-32 sm:px-8">
      <div className="text-center">
        <Tag>Pricing</Tag>
        <H2 className="mx-auto mt-4 max-w-3xl">One team. Pick how hard it works.</H2>
        <p className="mx-auto mt-5 max-w-xl text-[17px] leading-relaxed text-muted">Every plan has unlimited boards, agents and teammates, and your own cloud computer for building. Your sites live on your own free Vercel account. Plans differ in how much your agents can do each month.{TRIAL_OPEN ? " Try it free for 3 days first, no card needed." : ""}</p>
      </div>
      <div className="mx-auto mt-14 grid max-w-5xl gap-4 md:grid-cols-3 md:items-stretch">
        {PAID_PLANS.map((key) => {
          const p = PLANS[key];
          const popular = key === "pro";
          return (
            <div
              key={key}
              className={`relative flex flex-col rounded-[28px] p-7 ${popular ? "bg-ink text-white shadow-[0_40px_80px_-40px_rgba(22,21,26,0.9)] md:-my-3 md:py-10" : "bg-white shadow-[0_30px_70px_-45px_rgba(22,21,26,0.45)] ring-1 ring-black/[0.06]"}`}
            >
              {popular ? (
                <span className="absolute -top-3 left-7 inline-flex items-center gap-1 rounded-full bg-[#FFE48C] px-2.5 py-1 text-[11.5px] font-bold text-ink">
                  <Sparkles className="size-3.5" /> Most popular
                </span>
              ) : null}
              <p className="text-[17px] font-semibold">{p.name}</p>
              <p className="mt-3 flex items-baseline gap-1">
                <span className="text-[48px] leading-none font-bold tracking-[-0.045em]">${p.price}</span>
                <span className={`text-[15px] ${popular ? "text-white/55" : "text-muted"}`}>/month</span>
              </p>
              <p className={`mt-3 text-[14.5px] leading-snug ${popular ? "text-white/65" : "text-muted"}`}>{p.blurb}</p>
              <ul className={`mt-6 space-y-3 border-t pt-6 ${popular ? "border-white/10" : "border-black/[0.06]"}`}>
                {features(p).map((f) => (
                  <li key={f} className="flex items-start gap-2.5 text-[14.5px]">
                    <Check className={`mt-0.5 size-[17px] shrink-0 ${popular ? "text-[#5BE39A]" : "text-[#14AE5C]"}`} strokeWidth={2.5} /> {f}
                  </li>
                ))}
              </ul>
              <Link
                href="/app"
                className={`group mt-8 flex h-12 w-full items-center justify-center gap-2 rounded-full text-[15px] font-semibold transition-colors md:mt-auto ${popular ? "bg-white text-ink hover:bg-white/90" : "bg-ink text-white hover:bg-black"}`}
              >
                Get {p.name} <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </div>
          );
        })}
      </div>
      {TRIAL_OPEN ? (
      <div className="mx-auto mt-8 flex max-w-5xl flex-col items-center gap-5 rounded-[28px] bg-[#F3EEFF] p-6 ring-1 ring-[#7B4DFF]/15 sm:flex-row sm:p-7">
        <Pom color="#7B4DFF" size={72} head />
        <div className="min-w-0 flex-1 text-center sm:text-left">
          <p className="text-[19px] font-bold tracking-[-0.02em]">Not sure yet? Try it free for 3 days.</p>
          <p className="mt-1.5 text-[14.5px] leading-snug text-muted">
            {PLANS.trial.answers} agent answers and {PLANS.trial.computerTasks} computer tasks, on us. No card needed, and the clock only starts when you first ask an agent for something.
          </p>
        </div>
        <Link href="/app" className="group flex h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-[#7B4DFF] px-6 text-[15px] font-semibold text-white transition-colors hover:bg-[#6A3BF0]">
          Start free <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>
      ) : null}
      <p className="mx-auto mt-10 max-w-2xl text-center text-[14px] leading-relaxed text-muted">
        An answer is one reply from an agent on your board; a computer task is one job it does on your computer, like building your site or putting a change live. Change or cancel any time. Prefer to run it yourself?{" "}
        <a href={GITHUB} className="font-medium text-ink underline underline-offset-4">
          Pompi is open source
        </a>
        .
      </p>
    </section>
  );
}

/* ---------------- faq ---------------- */

function Faq() {
  const qs = [
    ["Do I need to know how to code?", "No. You write or say what you want in plain words, the way you'd tell a friend who builds websites. The team asks what it needs, shows you the plan and the look, and only puts it live when you say yes."],
    ["How long does it take?", "Mostly as long as it takes you to show what you like. Fill in what you can on the board, write “make my site” and answer a few questions; the team builds while you watch. Changes after that are quick."],
    ["Where does my site live, and who owns it?", "On your own free Vercel account, so it's yours. If you don't have one, the team opens the sign-up page on the board's computer and walks you through it. They never type your passwords."],
    ["Can I use my own domain?", "Yes. Ask the team and they'll walk you through buying or connecting a domain like yourcafe.com, step by step. You pay the domain company directly."],
    ["How do I change my site later?", "Open its board and write what's changed. The team makes the change, checks it, and puts it live once you say yes. It remembers your site, so you never start over."],
    ["I build sites for clients. Can they join?", "Yes. Share the board's link and your client joins free: they pin what they like, answer the team's questions and approve the site. You steer, and the agents do the building."],
    ["Can it build apps too?", "Yes. Start an App idea board for things like booking pages, sign-ups or a small tool. The same team plans it with you, builds it and puts it live."],
    ["What does it cost?", `${TRIAL_OPEN ? "Your first 3 days are free, no card needed. After that, plans" : "Plans"} are $19, $59 or $100 a month, and each includes the team's cloud computer. Hosting on Vercel's free plan costs nothing. Change or cancel any time.`],
    ["Which AI models does it use?", "Good ones are included. You can also pick one per agent from OpenAI, Anthropic, Google, or hundreds more through OpenRouter, and add your own API keys."],
    ["Can I run it myself?", "Yes. Pompi is open source under the MIT license. Run it with your own keys, read every line, and change whatever you like."],
  ];
  return (
    <section id="faq" className="mx-auto max-w-6xl scroll-mt-20 px-5 pt-32 sm:px-8">
      <div className="grid gap-10 lg:grid-cols-[1fr_1.6fr]">
        <div>
          <Tag>FAQ</Tag>
          <H2 className="mt-4">
            Questions,
            <br />
            <span className="text-black/35">answered.</span>
          </H2>
          <p className="mt-5 text-[15px] text-muted">
            Something else? <a href={`${GITHUB}/issues`} className="font-medium text-ink underline underline-offset-4">Ask on GitHub</a>.
          </p>
        </div>
        <div className="divide-y divide-black/[0.07] border-y border-black/[0.07]">
          {qs.map(([q, a]) => (
            <details key={q} className="group py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-[17px] font-semibold tracking-[-0.01em] [&::-webkit-details-marker]:hidden">
                {q}
                <ChevronDown className="size-5 shrink-0 text-muted transition-transform group-open:rotate-180" />
              </summary>
              <p className="mt-3 max-w-2xl text-[15.5px] leading-relaxed text-muted">{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------- final call ---------------- */

function FinalCta() {
  return (
    <section className="mx-auto max-w-6xl px-5 pt-32 pb-24 sm:px-8">
      <div className="relative overflow-hidden rounded-[36px] bg-ink px-8 py-20 text-center text-white sm:py-24">
        <div className="pointer-events-none absolute inset-0 opacity-[0.12]" style={{ backgroundImage: "radial-gradient(circle, #fff 1px, transparent 1.3px)", backgroundSize: "22px 22px" }} />
        <div className="pointer-events-none absolute top-10 left-[8%] hidden rotate-[-8deg] rounded-[3px] bg-[#FFE48C] p-4 text-left text-[15px] leading-tight font-semibold text-ink shadow-xl md:block">
          a site for
          <br />
          my café
        </div>
        <div className="pointer-events-none absolute right-[8%] bottom-12 hidden rotate-[6deg] rounded-[3px] bg-[#A6D9FF] p-4 text-left text-[15px] leading-tight font-semibold text-ink shadow-xl md:block">
          make it look
          <br />
          like this ↗
        </div>
        <div className="relative">
          <LogoMark className="mx-auto size-14" />
          <h2 className="mx-auto mt-7 max-w-2xl text-[clamp(2.4rem,5vw,4rem)] leading-[0.98] font-bold tracking-[-0.05em] text-balance">Your website starts on a whiteboard.</h2>
          <p className="mx-auto mt-5 max-w-md text-[17px] leading-relaxed text-white/60">Open a New website board, drop in what you like, and write “make my site”. Your team takes it from there.</p>
          <div className="mt-9 flex flex-col items-center">
            <StartButton big light />
            <Reassure light />
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------------- footer ---------------- */

function Footer() {
  const cols = [
    { title: "Product", links: [["Examples", "#examples"], ["How it works", "#how"], ["Pricing", "#pricing"], ["FAQ", "#faq"]] },
    { title: "Open source", links: [["GitHub", GITHUB], ["Report an issue", `${GITHUB}/issues`], ["MIT license", `${GITHUB}/blob/main/LICENSE`]] },
    { title: "Account", links: [["Sign in", "/login"], ["Your boards", "/app"]] },
  ];
  return (
    <footer className="border-t border-black/[0.06]">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 sm:px-8 md:grid-cols-[1.5fr_1fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-3 max-w-xs text-[14px] leading-relaxed text-muted">The whiteboard that builds your website.</p>
        </div>
        {cols.map((c) => (
          <div key={c.title}>
            <p className="text-[13px] font-semibold">{c.title}</p>
            <ul className="mt-3 space-y-2 text-[14px] text-muted">
              {c.links.map(([label, href]) => (
                <li key={label}>
                  <a href={href} className="hover:text-ink">{label}</a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="mx-auto flex max-w-6xl justify-between border-t border-black/[0.06] px-5 py-6 text-[13px] text-muted sm:px-8">
        <p>© {new Date().getFullYear()} Pompi contributors</p>
        <p>MIT licensed</p>
      </div>
    </footer>
  );
}
