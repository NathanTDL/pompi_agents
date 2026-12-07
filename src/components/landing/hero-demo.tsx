"use client";

import * as React from "react";
import { Check, Globe, Hand, ImageIcon, Lock, Monitor, MousePointer2, Palette, SquareDashed, Type } from "lucide-react";
import { CursorArrow } from "@/components/canvas/cursors";
import { Pom } from "@/components/canvas/pom";

/** The demo board is drawn at this size, then scaled to fit. */
const W = 1200;
const H = 700;
const LOOP = 24_000;

type Agent = { name: string; role: string; color: string };
const DEV: Agent = { name: "Dev", role: "Builder", color: "#14AE5C" };
const COPY: Agent = { name: "Juno", role: "Copywriter", color: "#FF24BD" };
const DESIGN: Agent = { name: "Ivy", role: "Designer", color: "#FF8A00" };
const YOU = { name: "You", color: "#0D99FF" };

/** `text` typed out between `from` and `to` (ms into the loop). */
function typed(text: string, t: number, from: number, to: number) {
  if (t < from) return "";
  if (t >= to) return text;
  return text.slice(0, Math.ceil(((t - from) / (to - from)) * text.length));
}
const at = (t: number, from: number, to = Infinity) => t >= from && t < to;

/** What Dev's computer shows, line by line, as it builds the site and puts it live. */
const TERMINAL: { at: number; text: string; tone?: "cmd" | "bad" | "good" | "dim" }[] = [
  { at: 3600, text: "$ npm create vite kaffa-house", tone: "cmd" },
  { at: 4300, text: "Writing the home, menu and visit pages…", tone: "dim" },
  { at: 5400, text: "Adding your photos and logo…", tone: "dim" },
  { at: 6300, text: "$ npm run build", tone: "cmd" },
  { at: 7000, text: "✓ Built, and checked on a phone", tone: "good" },
  { at: 11_000, text: "$ vercel deploy --prod", tone: "cmd" },
  { at: 11_700, text: "Uploading… ", tone: "dim" },
  { at: 12_600, text: "✓ Live at kaffa-house.vercel.app", tone: "good" },
];

/**
 * A scripted board, as Pompi really looks: a café owner's notes and the sites
 * they like, "make my site", and the team building it on the board's computer.
 * Dev asks before it goes live, and a change later takes one line.
 */
export function HeroDemo() {
  const box = React.useRef<HTMLDivElement>(null);
  const [scale, setScale] = React.useState(1);
  const [t, setT] = React.useState(0);

  React.useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setScale(el.clientWidth / W));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  React.useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      // Still: just show the finished board.
      const id = window.setTimeout(() => setT(LOOP - 1500), 0);
      return () => window.clearTimeout(id);
    }
    const start = performance.now();
    const id = window.setInterval(() => setT((performance.now() - start) % LOOP), 50);
    return () => window.clearInterval(id);
  }, []);

  // You ask for the site; Dev builds it while Ivy picks the look and Juno writes the words.
  const q1 = typed("@Dev make my site", t, 600, 1700);
  const reply1 = typed("Built it from your picks: dark roast browns and big photos, like the first one. Put it live?", t, 7800, 9200);
  const approved = at(t, 10_300);
  const live = at(t, 12_800);
  const done1 = typed("It's live:", t, 13_300, 13_800);
  const showScreen = at(t, 3300);
  const site = at(t, 7200);
  const look = at(t, 5200);

  // A week later: one line, and it's changed.
  const q2 = typed("@Dev open at 8 on Sundays now", t, 15_200, 16_600);
  const reply2 = typed("Done, and it's live.", t, 18_600, 19_300);
  const changed = at(t, 18_300);
  const changing = at(t, 17_100, 18_300);

  // Who's walking where (CSS transitions glide them between points).
  const you = t < 1900 ? { x: 600, y: 110 } : t < 9400 ? { x: 560, y: 520 } : t < 10_600 ? { x: 520, y: 262 } : t < 15_000 ? { x: 640, y: 520 } : { x: 790, y: 386 };
  const dev =
    t < 2400 ? { x: 1260, y: -40 } : t < 3300 ? { x: 690, y: 110 } : t < 7600 ? { x: 1010, y: 210 } : t < 10_400 ? { x: 790, y: 168 } : t < 13_200 ? { x: 1010, y: 210 } : t < 17_000 ? { x: 820, y: 190 } : t < 18_500 ? { x: 1050, y: 250 } : { x: 790, y: 470 };
  const ivy = t < 3600 ? { x: -60, y: 760 } : t < 6600 ? { x: 1030, y: 470 } : { x: 1170, y: 660 };
  const juno = t < 4000 ? { x: 1260, y: 760 } : t < 7000 ? { x: 1110, y: 150 } : { x: 1260, y: 760 };

  const devDoing =
    at(t, 1900, 2600) ? "think" : at(t, 3300, 7000) ? "Building your site" : at(t, 7000, 7800) ? "Checking it on a phone" : at(t, 10_600, 12_800) ? "Putting it live" : changing ? "Changing the hours" : null;
  const ivyDoing = at(t, 3800, 6600) ? "Picking the look" : null;
  const junoDoing = at(t, 4200, 7000) ? "Writing the words" : null;

  // Under what you wrote: Pompi finding the right agent, then who's on it.
  const pill1 = at(t, 1800, 2400) ? null : at(t, 2400, 7800) ? DEV : undefined;
  const pill2 = at(t, 16_700, 17_100) ? null : at(t, 17_100, 18_600) ? DEV : undefined;

  const status = (a: Agent) => {
    if (a === DEV) return at(t, 2400, 7800) || at(t, 10_300, 12_800) || changing ? "On the computer" : at(t, 7800, 10_300) ? "Needs you" : live ? "Live" : "Idle";
    if (a === COPY) return at(t, 4200, 7000) ? "Writing" : t >= 7000 ? "Done" : "Idle";
    return at(t, 3800, 6600) ? "Designing" : t >= 6600 ? "Done" : "Idle";
  };

  return (
    <div ref={box} className="relative w-full overflow-hidden" style={{ height: H * scale }}>
      <div className="pompi-canvas absolute top-0 left-0 origin-top-left" style={{ width: W, height: H, transform: `scale(${scale})`, backgroundSize: "22px 22px" }}>
        {/* What they like, and what they wrote about themselves */}
        <div className="absolute rounded-[16px] border-2 border-[#7B4DFF]/15 bg-[#F1EBFF]/70" style={{ left: 40, top: 92, width: 380, height: 250 }} />
        <div className="absolute rounded-lg bg-[#D3BDFF] px-3 py-1 text-[15px] font-semibold" style={{ left: 40, top: 56 }}>
          Sites I like
        </div>
        <RefSite x={62} y={118} rot={-2} dark />
        <RefSite x={238} y={128} rot={2} />
        <div className="pompi-sticky absolute w-[164px] rounded-[3px] px-3 py-2 text-[13px] leading-[1.25] font-semibold" style={{ left: 72, top: 280, background: "#FFE48C", transform: "rotate(-1deg)" }}>
          love the big photos ↑
        </div>
        <Sticky x={66} y={372} color="#FFBDF2" rot={-2} text="Kaffa House: we roast our own beans" by="You" />
        <Sticky x={236} y={384} color="#B3EFBD" rot={2} text={changed ? "Open 7–9, Sundays from 8" : "Open 7am–9pm, Bole Road"} by="You" />

        {/* You ask for the site */}
        <div className="absolute text-[26px] font-bold tracking-[-0.02em] text-ink" style={{ left: 470, top: 74 }}>
          {q1}
          {at(t, 600, 1900) ? <Caret /> : null}
        </div>
        <Going agent={pill1} x={472} y={120} />
        {t >= 7800 ? (
          <Reply
            agent={DEV}
            x={472}
            y={122}
            w={340}
            tag={
              !approved ? (
                <span className="ml-auto flex items-center gap-1 rounded-full bg-[#FFF4DB] px-2 py-0.5 text-[11px] font-semibold text-[#A86B00]">
                  <span className="inline-block origin-bottom animate-hand">✋</span> Needs you
                </span>
              ) : null
            }
          >
            <p>{reply1}</p>
            {!approved ? (
              <div className="mt-3 flex gap-2">
                <span className={`rounded-full bg-ink px-3.5 py-1.5 text-[12px] font-semibold text-white transition-transform ${t > 10_000 ? "scale-95" : ""}`}>Put it live</span>
                <span className="rounded-full bg-black/[0.05] px-3.5 py-1.5 text-[12px] font-semibold">Not now</span>
              </div>
            ) : (
              <p className="mt-2.5 flex items-center gap-1.5 text-[12px] font-semibold text-[#0E8A47]">
                <Check className="size-3.5" strokeWidth={3} /> You said yes
              </p>
            )}
            {done1 ? (
              <p className="mt-2.5 border-t border-black/[0.06] pt-2.5">
                {done1}
                {t >= 13_800 ? <span className="ml-1 font-semibold whitespace-nowrap text-[#0D7FD9] underline decoration-[#0D7FD9]/30 underline-offset-2">kaffa-house.vercel.app</span> : null}
              </p>
            ) : null}
          </Reply>
        ) : null}

        {/* A change, a week later */}
        <div className="absolute text-[26px] font-bold tracking-[-0.02em] text-ink" style={{ left: 470, top: 420 }}>
          {q2}
          {at(t, 15_200, 16_800) ? <Caret /> : null}
        </div>
        <Going agent={pill2} x={472} y={466} />
        {t >= 18_600 ? (
          <Reply agent={DEV} x={472} y={468} w={300}>
            <p>{reply2}</p>
          </Reply>
        ) : null}

        {/* Ivy's look, beside the work */}
        {look ? (
          <div className="absolute w-[320px] animate-pop overflow-hidden rounded-[22px] bg-white shadow-[0_0_0_1px_rgba(22,21,26,0.06),0_22px_44px_-22px_rgba(22,21,26,0.45)]" style={{ left: 846, top: 404 }}>
            <div className="flex items-center gap-2 px-4 pt-3 pb-2.5" style={{ background: `linear-gradient(180deg, ${DESIGN.color}1F, ${DESIGN.color}08)` }}>
              <Byline agent={DESIGN} />
              <span className="ml-auto flex items-center gap-1 rounded-full bg-white/80 px-2 py-0.5 text-[10.5px] font-semibold text-[#55525F] ring-1 ring-black/[0.05]">
                <Palette className="size-3" /> Design
              </span>
            </div>
            <div className="px-4 pt-2.5 pb-3.5">
              <p className="text-[17px] leading-tight font-bold tracking-[-0.025em]">The look</p>
              <div className="mt-2.5 flex gap-1.5">
                {["#3B2416", "#C8813A", "#F4E9DA", "#7A8B5C"].map((c) => (
                  <span key={c} className="h-8 flex-1 rounded-lg ring-1 ring-black/[0.06]" style={{ background: c }} />
                ))}
              </div>
              <p className="mt-2.5 text-[12.5px] leading-[1.45] text-[#2C2B33]">
                <span className="font-semibold">Fraunces</span> for headings, <span className="font-semibold">Inter</span> for text. Dark roast browns and full-width photos, from your first pick.
              </p>
            </div>
          </div>
        ) : null}

        {/* Dev's computer, on the board */}
        {showScreen ? (
          <div className="absolute w-[320px] animate-pop overflow-hidden rounded-[18px] bg-[#16151A] shadow-[0_24px_50px_-22px_rgba(0,0,0,0.6)] ring-1 ring-black/10" style={{ left: 846, top: 64 }}>
            <div className="flex items-center gap-2 px-3 py-2 text-white">
              <Monitor className="size-3.5 text-white/60" />
              <span className="text-[11.5px] font-semibold">Team computer</span>
              <span className="ml-auto flex items-center gap-1.5 rounded-full bg-white/10 py-0.5 pr-2 pl-0.5 text-[10.5px] font-semibold">
                <span className="flex size-4 items-center justify-center rounded-full bg-white">
                  <Pom color={DEV.color} size={14} head />
                </span>
                {live && !changing ? "Dev · done" : "Dev is using it"}
              </span>
            </div>
            <div className="relative mx-1.5 aspect-[16/10] overflow-hidden rounded-[10px] bg-[#0E0D12]">
              {!site || at(t, 10_600, 12_800) ? (
                <div className="space-y-[3px] p-3 font-mono text-[10.5px] leading-[1.45]">
                  {TERMINAL.filter((l) => t >= l.at && (t < 10_600 ? l.at < 10_600 : l.at >= 10_600)).map((l) => (
                    <p key={l.at} className={`animate-pop ${l.tone === "cmd" ? "text-white" : l.tone === "bad" ? "text-[#FF7A7A]" : l.tone === "good" ? "text-[#4ADE80]" : "text-white/45"}`}>
                      {l.text}
                    </p>
                  ))}
                  <span className="inline-block h-3 w-1.5 animate-blink bg-white/70" />
                </div>
              ) : (
                <SitePreview url={live ? "kaffa-house.vercel.app" : "localhost:5173"} changed={changed} />
              )}
            </div>
            <div className="flex items-center justify-between px-3 py-2 text-[10.5px]">
              {live ? (
                <span className="flex items-center gap-1 font-semibold text-[#4ADE80]">
                  <Globe className="size-3" /> Live
                </span>
              ) : (
                <span className="flex items-center gap-1.5 font-medium text-white/60">
                  <span className="size-1.5 animate-pulse rounded-full bg-[#4ADE80]" /> Watching
                </span>
              )}
              <span className="rounded-full bg-white/10 px-2 py-0.5 font-semibold text-white">Take control</span>
            </div>
          </div>
        ) : null}

        {/* The team */}
        <div className="absolute w-[236px] rounded-2xl border border-black/[0.06] bg-white/95 p-2.5 shadow-[0_12px_30px_-14px_rgba(0,0,0,0.3)] backdrop-blur" style={{ left: 24, top: 548 }}>
          <p className="px-1.5 pt-0.5 text-[10px] font-bold tracking-[0.14em] text-muted">YOUR WEBSITE TEAM</p>
          {[DEV, DESIGN, COPY].map((a) => {
            const s = status(a);
            const busy = s !== "Idle" && s !== "Done" && s !== "Live";
            return (
              <div key={a.name} className="mt-1 flex items-center gap-2 rounded-xl px-1 py-0.5">
                <span className="relative flex size-7 items-center justify-center rounded-full" style={{ background: `${a.color}2e` }}>
                  <Pom color={a.color} size={24} head />
                  {busy ? <span className="absolute -right-0.5 -bottom-0.5 size-2.5 animate-pulse rounded-full border-2 border-white bg-[#14AE5C]" /> : null}
                </span>
                <div className="min-w-0 leading-tight">
                  <p className="text-[12px] font-semibold">{a.name}</p>
                  <p className="truncate text-[10.5px] text-muted">{a.role}</p>
                </div>
                <span className={`ml-auto rounded-full px-2 py-0.5 text-[10px] font-semibold transition-colors ${busy ? "text-white" : s === "Idle" ? "bg-black/[0.04] text-muted" : "bg-[#E3F8EA] text-[#0E8A47]"}`} style={busy ? { background: a.color } : undefined}>
                  {s}
                </span>
              </div>
            );
          })}
        </div>

        {/* Toolbar */}
        <div className="absolute flex items-center gap-1 rounded-2xl border border-black/[0.07] bg-white px-2 py-1.5 shadow-[0_8px_24px_-8px_rgba(0,0,0,0.25)]" style={{ left: W / 2 - 150, top: H - 74 }}>
          <span className="flex size-10 items-center justify-center rounded-xl bg-[#0D99FF] text-white">
            <MousePointer2 className="size-[18px]" />
          </span>
          <span className="flex size-10 items-center justify-center rounded-xl text-ink-2">
            <Hand className="size-[18px]" />
          </span>
          <span className="mx-1 h-6 w-px bg-black/10" />
          <span className="mx-1 flex h-11 w-10 items-end justify-center overflow-hidden">
            <span className="block h-8 w-8 translate-y-1.5 rounded-[3px] bg-[#FFE48C] shadow-[0_2px_4px_rgba(0,0,0,0.2)]" />
          </span>
          <span className="flex size-10 items-center justify-center rounded-xl text-ink-2">
            <Type className="size-[18px]" />
          </span>
          <span className="flex size-10 items-center justify-center rounded-xl text-ink-2">
            <ImageIcon className="size-[18px]" />
          </span>
          <span className="flex size-10 items-center justify-center rounded-xl text-ink-2">
            <SquareDashed className="size-[18px]" />
          </span>
        </div>

        <DemoCursor at={ivy} agent={DESIGN} doing={ivyDoing} />
        <DemoCursor at={juno} agent={COPY} doing={junoDoing} />
        <DemoCursor at={dev} agent={DEV} doing={devDoing} />
        <DemoCursor at={you} you />
      </div>
    </div>
  );
}

/** A site they pinned, in miniature. */
function RefSite({ x, y, rot, dark }: { x: number; y: number; rot: number; dark?: boolean }) {
  return (
    <div className="absolute w-[160px] overflow-hidden rounded-[10px] bg-white shadow-[0_10px_22px_-12px_rgba(22,21,26,0.5)] ring-1 ring-black/[0.06]" style={{ left: x, top: y, transform: `rotate(${rot}deg)` }}>
      <div className="flex gap-1 border-b border-black/[0.05] px-2 py-1.5">
        {[0, 1, 2].map((i) => (
          <span key={i} className="size-1 rounded-full bg-black/15" />
        ))}
      </div>
      {dark ? (
        <div className="bg-[#2B1A10] p-2.5">
          <div className="h-[52px] rounded bg-gradient-to-br from-[#8A5A3C] to-[#3B2416]" />
          <div className="mt-2 h-2 w-3/4 rounded-full bg-[#F4E9DA]/80" />
          <div className="mt-1 h-1.5 w-1/2 rounded-full bg-[#F4E9DA]/40" />
        </div>
      ) : (
        <div className="bg-[#F7F1E8] p-2.5">
          <div className="h-2.5 w-2/3 rounded-full bg-[#3B2416]/70" />
          <div className="mt-1.5 grid grid-cols-3 gap-1">
            {["#C8813A", "#7A8B5C", "#E2C9A6"].map((c) => (
              <div key={c} className="h-[40px] rounded" style={{ background: c }} />
            ))}
          </div>
          <div className="mt-1.5 h-1.5 w-1/2 rounded-full bg-[#3B2416]/30" />
        </div>
      )}
    </div>
  );
}

/** The site Dev made, in the computer's browser. */
function SitePreview({ url, changed }: { url: string; changed: boolean }) {
  return (
    <div className="absolute inset-0 animate-pop bg-[#F4E9DA]">
      <div className="flex items-center gap-1.5 border-b border-black/[0.06] bg-[#FAFAFC] px-2 py-1.5">
        <span className="size-1.5 rounded-full bg-[#FF5F57]" />
        <span className="size-1.5 rounded-full bg-[#FEBC2E]" />
        <span className="size-1.5 rounded-full bg-[#28C840]" />
        <span className="ml-1.5 flex flex-1 items-center gap-1 truncate rounded bg-white px-1.5 py-px text-[9px] text-muted ring-1 ring-black/[0.05]">
          <Lock className="size-2" /> {url}
        </span>
      </div>
      <div className="h-[92px] bg-gradient-to-br from-[#6B4129] via-[#3B2416] to-[#20130B] px-4 pt-3">
        <p className="font-serif text-[16px] leading-tight font-bold tracking-[-0.01em] text-[#F4E9DA]">Kaffa House</p>
        <p className="mt-0.5 text-[9px] text-[#F4E9DA]/70">Roasted here. Poured with ceremony.</p>
        <span className="mt-2 inline-block rounded-full bg-[#C8813A] px-2 py-0.5 text-[8.5px] font-semibold text-white">See the menu</span>
      </div>
      <div className="flex items-center gap-1.5 px-3 py-1.5">
        {["#C8813A", "#7A8B5C", "#E2C9A6"].map((c) => (
          <div key={c} className="h-6 flex-1 rounded" style={{ background: c }} />
        ))}
      </div>
      <p className={`mx-3 rounded px-1 text-[8.5px] font-semibold text-[#3B2416] transition-colors duration-700 ${changed ? "bg-[#FFE48C]" : ""}`}>{changed ? "Open daily 7am–9pm · Sundays from 8am" : "Open daily 7am–9pm · Bole Road"}</p>
    </div>
  );
}

function Sticky({ x, y, color, rot, text, by }: { x: number; y: number; color: string; rot: number; text: string; by: string }) {
  return (
    <div className="pompi-sticky absolute flex size-[150px] flex-col rounded-[3px] p-4" style={{ left: x, top: y, background: color, transform: `rotate(${rot}deg)` }}>
      <p className="flex-1 text-[18px] leading-[1.25] font-semibold">{text}</p>
      <p className="text-[11px] font-medium opacity-50">{by}</p>
    </div>
  );
}

function Caret() {
  return <span className="ml-0.5 inline-block h-[28px] w-[2px] translate-y-[5px] animate-blink bg-[#0D99FF]" />;
}

function Byline({ agent }: { agent: Agent }) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="flex size-6 items-center justify-center rounded-full" style={{ background: `${agent.color}2e` }}>
        <Pom color={agent.color} size={22} head />
      </span>
      <span className="text-[12.5px] font-semibold text-[#16151A]">{agent.name}</span>
      <span className="text-[11.5px] text-[#6F6C7A]">{agent.role}</span>
    </div>
  );
}

/** An agent's answer under what you wrote, as on the real board. */
function Reply({ agent, x, y, w, tag, children }: { agent: Agent; x: number; y: number; w: number; tag?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="absolute animate-pop rounded-[18px] rounded-tl-[6px] bg-white px-4 pt-3 pb-3.5 text-[14px] leading-[1.45] text-[#2C2B33] shadow-[0_0_0_1px_rgba(22,21,26,0.06),0_10px_28px_-14px_rgba(22,21,26,0.4)]" style={{ left: x, top: y + 8, width: w }}>
      <div className="flex items-center">
        <Byline agent={agent} />
        {tag}
      </div>
      <div className="mt-2">{children}</div>
    </div>
  );
}

/** Under what you wrote: Pompi finding the right agent (null), then who's on it. */
function Going({ agent, x, y }: { agent: Agent | null | undefined; x: number; y: number }) {
  if (agent === undefined) return null;
  return (
    <div className="absolute" style={{ left: x, top: y }}>
      {agent ? (
        <span key="on" className="flex animate-pop items-center gap-1.5 rounded-full py-1 pr-3 pl-1 text-[12px] font-semibold whitespace-nowrap text-white shadow-md" style={{ background: agent.color }}>
          <span className="flex size-5 items-center justify-center rounded-full bg-white">
            <Pom color={agent.color} size={18} head />
          </span>
          {agent.name} is on it
        </span>
      ) : (
        <span key="finding" className="flex animate-pop items-center gap-1.5 rounded-full bg-white px-3 py-1 text-[12px] font-semibold whitespace-nowrap text-[#6F6C7A] shadow-md ring-1 ring-black/5">
          <span className="size-1.5 animate-pulse rounded-full bg-[#7B4DFF]" />
          Finding the right agent
        </span>
      )}
    </div>
  );
}

function DemoCursor({ at, agent, you, doing }: { at: { x: number; y: number }; agent?: Agent; you?: boolean; doing?: string | null }) {
  const color = agent?.color ?? YOU.color;
  return (
    <div className="pointer-events-none absolute top-0 left-0 z-10 transition-transform duration-[1100ms] ease-[cubic-bezier(0.45,0,0.2,1)]" style={{ transform: `translate(${at.x}px, ${at.y}px)` }}>
      <CursorArrow color={color} />
      <div className="absolute top-[18px] left-[14px] flex flex-col items-start gap-1.5">
        <span className="flex items-center gap-1 rounded-full px-2 py-[3px] text-[12px] font-semibold whitespace-nowrap text-white shadow-sm" style={{ background: color }}>
          {you ? YOU.name : <><span className="text-[10px]">✦</span> {agent?.name}</>}
        </span>
        {doing === "think" ? (
          <span className="flex animate-pop items-center gap-1 rounded-full rounded-tl-[4px] bg-white px-3 py-2 shadow-md ring-1 ring-black/5">
            {[0, 1, 2].map((i) => (
              <span key={i} className="size-1.5 animate-bounce rounded-full" style={{ background: color, animationDelay: `${i * 0.15}s` }} />
            ))}
          </span>
        ) : doing ? (
          <span key={doing} className="animate-pop rounded-full rounded-tl-[4px] bg-white px-2.5 py-1 text-[11.5px] font-medium whitespace-nowrap text-[#3D3B45] shadow-md ring-1 ring-black/5">
            {doing}…
          </span>
        ) : null}
      </div>
    </div>
  );
}
