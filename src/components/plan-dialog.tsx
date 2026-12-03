"use client";

import * as React from "react";
import { useAction, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { ArrowRight, Check, CreditCard, HardDrive, LoaderCircle, Mail, MessageSquareText, MonitorSmartphone, Sparkles, Zap } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api";
import { track } from "@/lib/analytics";
import type { Id } from "@/convex/_generated/dataModel";
import { features, PLANS, TRIAL_OPEN, type PaidPlan } from "@/convex/plans";
import { Dialog } from "@/components/ui/dialog";
import { Pom } from "@/components/canvas/pom";

const fail = (e: unknown, fallback: string) => toast.error(e instanceof ConvexError ? String(e.data) : fallback);
const day = (at: number) => new Date(at).toLocaleDateString(undefined, { month: "short", day: "numeric" });
/** When a trial ends, as people say it: "Friday at 3:12 PM". */
const endsOn = (at: number) => `${new Date(at).toLocaleDateString(undefined, { weekday: "long" })} at ${new Date(at).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}`;

/** The clock, once a minute (0 until it first ticks): for the trial's countdown. */
function useNow() {
  const [now, setNow] = React.useState(0);
  React.useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = window.setTimeout(tick, 0);
    const id = window.setInterval(tick, 60_000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(id);
    };
  }, []);
  return now;
}

/** What's left of a free trial: "2 days left", "5 hours left". */
function trialLeft(endsAt: number, now: number) {
  const hours = Math.ceil((endsAt - now) / 3_600_000);
  if (hours <= 0) return "Ended";
  if (hours < 24) return `${hours} hour${hours > 1 ? "s" : ""} left`;
  const days = Math.ceil(hours / 24);
  return `${days} day${days > 1 ? "s" : ""} left`;
}

/** Once per browser: whether `key` is new (and remembers it). */
function firstTime(key: string) {
  try {
    if (localStorage.getItem(key)) return false;
    localStorage.setItem(key, "1");
  } catch {
    // No storage: say it anyway.
  }
  return true;
}

/* ---------------- the dialog ---------------- */

/** Choosing a plan (through Polar's checkout), or yours and what you've used this month. */
export function PlanDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const me = useQuery(api.billing.mine, open ? {} : "skip");
  const checkout = useAction(api.billing.checkout);
  const portal = useAction(api.billing.portal);
  const change = useAction(api.billing.changePlan);
  const cancelPlan = useAction(api.billing.cancel);
  const [cancelling, setCancelling] = React.useState(false);
  React.useEffect(() => {
    if (open) track("plans_viewed");
  }, [open]);
  const [busy, setBusy] = React.useState<string | null>(null);
  const [confirm, setConfirm] = React.useState<PaidPlan | null>(null);
  /** No paid plan (none yet, or the free trial): choosing one goes to checkout. */
  const none = me?.plan === "none" || me?.plan === "trial";
  const now = useNow();

  const choose = async (key: PaidPlan) => {
    if (!me) return;
    if (!none) {
      setConfirm(key);
      return;
    }
    setBusy(key);
    try {
      track("checkout_started", { plan: key });
      const { url } = await checkout({ plan: key, origin: window.location.origin });
      window.location.assign(url);
    } catch (e) {
      fail(e, "Couldn't open checkout");
      setBusy(null);
    }
  };

  const switchTo = async (key: PaidPlan) => {
    setBusy(key);
    try {
      await change({ plan: key });
      toast.success(`You're on ${PLANS[key].name} now`);
      setConfirm(null);
    } catch (e) {
      fail(e, "Couldn't change your plan");
    } finally {
      setBusy(null);
    }
  };

  /** Cancel at the period's end, or keep it going after all. */
  const setEnding = async (end: boolean) => {
    setBusy(end ? "cancel" : "resume");
    try {
      await cancelPlan({ resume: !end });
      toast.success(end ? "Your plan is cancelled. You keep it until the end of this period." : "Your plan keeps going.");
      setCancelling(false);
    } catch (e) {
      fail(e, end ? "Couldn't cancel your plan" : "Couldn't keep your plan");
    } finally {
      setBusy(null);
    }
  };

  const manage = async () => {
    setBusy("portal");
    try {
      track("billing_portal_opened");
      const { url } = await portal({ returnUrl: window.location.href });
      window.location.assign(url);
    } catch (e) {
      fail(e, "Couldn't open billing");
      setBusy(null);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} title={me?.plan === "trial" ? "Your free trial" : none ? "Choose your plan" : "Plan & usage"} width={820}>
      {!me ? (
        <div className="flex h-72 items-center justify-center">
          <LoaderCircle className="size-6 animate-spin text-muted" />
        </div>
      ) : (
        <div className="mt-2 space-y-6">
          {me.plan === "trial" && me.trial ? (
            <div className="rounded-2xl bg-[#FAF9F6] p-5 ring-1 ring-black/[0.06]">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="flex items-center gap-2 text-[15px] font-bold">
                  <Pom color="#7B4DFF" size={30} head /> Free trial
                </span>
                <span className="text-[12.5px] text-muted">Ends {endsOn(me.trial.endsAt)}</span>
                {now ? <span className="ml-auto rounded-full bg-[#FFF4DB] px-2.5 py-1 text-[11.5px] font-semibold text-[#7A5200]">{trialLeft(me.trial.endsAt, now)}</span> : null}
              </div>
              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <Meter icon={MessageSquareText} label="Agent answers" used={me.used.answers} limit={me.limits.answers} />
                <Meter icon={MonitorSmartphone} label="Computer tasks" used={me.used.computerTasks} limit={me.limits.computerTasks} />
              </div>
              <p className="mt-4 text-[12px] text-muted">For the whole trial, no card needed. Agents with their own email come with a plan. Pick one any time: everything your team made stays.</p>
            </div>
          ) : none ? (
            <p className="max-w-xl text-[14px] leading-relaxed text-muted">
              {me.trial?.ended
                ? "Your free trial has ended. Your boards, agents and everything they made are still here: pick a plan to put your team back to work."
                : TRIAL_OPEN && me.trial === null
                  ? "Try it free first: your 3-day trial starts with your first request to an agent, no card needed. Or pick a plan now. Change or cancel any time."
                  : "Your agents answer, use their apps and work on your own cloud computer on your plan. Change or cancel any time."}
            </p>
          ) : (
            <div className="rounded-2xl bg-[#FAF9F6] p-5 ring-1 ring-black/[0.06]">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="flex items-center gap-2 text-[15px] font-bold">
                  <span className="flex size-7 items-center justify-center rounded-lg bg-[#16151A] text-white">
                    <Zap className="size-3.5" />
                  </span>
                  {me.limits.name}
                </span>
                <span className="text-[12.5px] text-muted">
                  {me.granted ? "On the house" : `$${me.limits.price}/month`}
                  {me.renews?.at ? ` · ${me.renews.cancelling ? "ends" : "renews"} ${day(me.renews.at)}` : ""}
                </span>
                {me.granted ? (
                  <span className="ml-auto rounded-full bg-[#E3F8EA] px-2.5 py-1 text-[11.5px] font-semibold text-[#0E8A47]">Complimentary</span>
                ) : (
                  <button type="button" onClick={() => void manage()} disabled={!!busy} className="ml-auto flex h-8 items-center gap-1.5 rounded-lg bg-white px-3 text-[12.5px] font-semibold ring-1 ring-black/10 transition-colors hover:bg-black/[0.03] disabled:opacity-60">
                    {busy === "portal" ? <LoaderCircle className="size-3.5 animate-spin" /> : <CreditCard className="size-3.5" />} Billing & invoices
                  </button>
                )}
              </div>
              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <Meter icon={MessageSquareText} label="Agent answers" used={me.used.answers} limit={me.limits.answers} />
                <Meter icon={MonitorSmartphone} label="Computer tasks" used={me.used.computerTasks} limit={me.limits.computerTasks} />
                <Meter icon={Mail} label="Agents with email" used={me.used.emailAgents} limit={me.limits.emailAgents} />
                <Meter icon={HardDrive} label="File storage" used={me.used.storage} limit={me.limits.storage} format={gb} />
              </div>
              <p className="mt-4 text-[12px] text-muted">Answers and computer tasks start over on {day(me.resetsAt)}. Agents on your boards use your plan, whoever asks them.</p>
              {me.granted ? null : me.renews?.cancelling ? (
                <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl bg-[#FFF4DB] px-3.5 py-2.5">
                  <p className="min-w-0 flex-1 text-[12.5px] text-[#7A5200]">
                    Your plan is cancelled. You keep {me.limits.name} until {me.renews.at ? day(me.renews.at) : "the end of this period"}, then your agents stop working.
                  </p>
                  <button type="button" onClick={() => void setEnding(false)} disabled={!!busy} className="flex h-8 items-center gap-1.5 rounded-lg bg-[#16151A] px-3 text-[12.5px] font-semibold text-white hover:bg-black disabled:opacity-60">
                    {busy === "resume" ? <LoaderCircle className="size-3.5 animate-spin" /> : null} Keep my plan
                  </button>
                </div>
              ) : cancelling ? (
                <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl bg-white px-3.5 py-2.5 ring-1 ring-black/[0.08]">
                  <p className="min-w-0 flex-1 text-[12.5px] text-ink-2">
                    Cancel {me.limits.name}? You keep it until {me.renews?.at ? day(me.renews.at) : "the end of this period"} and won&apos;t be charged again.
                  </p>
                  <button type="button" onClick={() => void setEnding(true)} disabled={!!busy} className="flex h-8 items-center gap-1.5 rounded-lg bg-[#E5484D] px-3 text-[12.5px] font-semibold text-white hover:bg-[#D13C41] disabled:opacity-60">
                    {busy === "cancel" ? <LoaderCircle className="size-3.5 animate-spin" /> : null} Yes, cancel
                  </button>
                  <button type="button" onClick={() => setCancelling(false)} className="h-8 rounded-lg px-3 text-[12.5px] font-semibold ring-1 ring-black/10 hover:bg-black/[0.03]">
                    Keep it
                  </button>
                </div>
              ) : (
                <button type="button" onClick={() => setCancelling(true)} className="mt-3 text-[12px] font-medium text-muted underline-offset-2 hover:text-[#B4261E] hover:underline">
                  Cancel plan
                </button>
              )}
            </div>
          )}

          {!me.configured ? (
            <p className="rounded-xl bg-[#FFF4DB] px-3.5 py-2.5 text-[12.5px] text-[#7A5200]">Plans aren&apos;t set up on this deployment yet (Polar keys and products are missing).</p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-3">
              {me.plans.map((p) => {
                const current = me.plan === p.key;
                const popular = p.key === "pro";
                return (
                  <div key={p.key} className={`relative flex flex-col rounded-2xl p-5 ring-1 transition-shadow ${popular ? "bg-[#16151A] text-white shadow-[0_24px_50px_-24px_rgba(22,21,26,0.8)] ring-black" : "bg-white ring-black/[0.08] hover:shadow-[0_18px_40px_-26px_rgba(22,21,26,0.5)]"}`}>
                    {popular ? (
                      <span className="absolute -top-2.5 left-5 flex items-center gap-1 rounded-full bg-[#FFE48C] px-2 py-0.5 text-[10.5px] font-bold text-[#16151A]">
                        <Sparkles className="size-3" /> Most popular
                      </span>
                    ) : null}
                    <p className="text-[15px] font-bold">{p.name}</p>
                    <p className="mt-1.5 flex items-baseline gap-1">
                      <span className="text-[32px] leading-none font-bold tracking-[-0.04em]">${p.price}</span>
                      <span className={`text-[12.5px] ${popular ? "text-white/55" : "text-muted"}`}>/ month</span>
                    </p>
                    <p className={`mt-2 text-[12.5px] leading-snug ${popular ? "text-white/65" : "text-muted"}`}>{p.blurb}</p>
                    <ul className="mt-4 space-y-2 text-[13px]">
                      {features(p).map((f) => (
                        <li key={f} className="flex items-start gap-2">
                          <Check className={`mt-0.5 size-3.5 shrink-0 ${popular ? "text-[#5BE39A]" : "text-[#0E8A47]"}`} strokeWidth={2.5} />
                          {f}
                        </li>
                      ))}
                    </ul>
                    <div className="mt-auto pt-5">
                      {me.granted && !current ? (
                        <span className={`flex h-10 items-center justify-center rounded-xl text-[12.5px] ${popular ? "text-white/50" : "text-muted"}`}>Not needed</span>
                      ) : current ? (
                        <span className={`flex h-10 items-center justify-center gap-1.5 rounded-xl text-[13px] font-semibold ${popular ? "bg-white/10" : "bg-black/[0.04]"}`}>
                          <Check className="size-4" /> Your plan
                        </span>
                      ) : confirm === p.key ? (
                        <div className="flex gap-1.5">
                          <button type="button" onClick={() => void switchTo(p.key)} disabled={!!busy} className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0D99FF] text-[13px] font-semibold text-white hover:bg-[#0A8AE8] disabled:opacity-60">
                            {busy === p.key ? <LoaderCircle className="size-3.5 animate-spin" /> : null} Switch now
                          </button>
                          <button type="button" onClick={() => setConfirm(null)} className={`h-10 rounded-xl px-3 text-[13px] font-semibold ${popular ? "bg-white/10" : "bg-black/[0.05]"}`}>
                            Keep
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={!!busy}
                          onClick={() => void choose(p.key)}
                          className={`group flex h-10 w-full items-center justify-center gap-1.5 rounded-xl text-[13px] font-semibold transition-colors disabled:opacity-60 ${popular ? "bg-white text-[#16151A] hover:bg-white/90" : "bg-[#16151A] text-white hover:bg-black"}`}
                        >
                          {busy === p.key ? <LoaderCircle className="size-3.5 animate-spin" /> : null}
                          {none ? `Get ${p.name}` : p.price > me.limits.price ? `Upgrade to ${p.name}` : `Switch to ${p.name}`}
                          {busy === p.key ? null : <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          <p className="text-center text-[12px] text-muted">
            {confirm ? "Switching changes your plan right away; Polar settles the difference on your next bill." : "Payments by Polar. Cancel any time from Billing & invoices."}
          </p>
        </div>
      )}
    </Dialog>
  );
}

/** Bytes as GB, for the storage meter. */
const gb = (n: number) => `${(n / 1024 ** 3).toFixed(n > 0 && n < 10 * 1024 ** 3 ? 1 : 0)} GB`;

function Meter({ icon: Icon, label, used, limit, format = (n: number) => n.toLocaleString() }: { icon: React.ElementType; label: string; used: number; limit: number; format?: (n: number) => string }) {
  const share = limit ? Math.min(1, used / limit) : 1;
  const full = used >= limit;
  return (
    <div>
      <div className="flex items-center gap-1.5 text-[12.5px] font-medium text-ink-2">
        <Icon className="size-3.5 text-muted" />
        {label}
      </div>
      <p className="mt-1 text-[20px] leading-none font-bold tracking-[-0.03em] tabular-nums">
        {format(Math.max(0, limit - used))}
        <span className="ml-1 text-[12px] font-medium tracking-normal text-muted">of {format(limit)} left</span>
      </p>
      <Bar share={share} full={full} className="mt-2.5" />
    </div>
  );
}

function Bar({ share, full, className = "" }: { share: number; full: boolean; className?: string }) {
  return (
    <div className={`h-1.5 overflow-hidden rounded-full bg-black/[0.07] ${className}`}>
      <div className={`h-full rounded-full transition-[width] ${full ? "bg-[#E5484D]" : share > 0.8 ? "bg-[#FFB020]" : "bg-[#16151A]"}`} style={{ width: `${share > 0 ? Math.max(Math.min(1, share) * 100, 4) : 0}%` }} />
    </div>
  );
}

/* ---------------- on the boards page ---------------- */

/** Your plan, small, in the sidebar: it opens Plan & usage. Without one, it asks you to choose. */
export function PlanBadge({ onOpen }: { onOpen: () => void }) {
  const me = useQuery(api.billing.mine, {});
  const now = useNow();
  if (!me) return null;
  if (me.plan === "none") {
    const fresh = TRIAL_OPEN && me.trial === null;
    return (
      <button type="button" onClick={onOpen} className="group w-full rounded-2xl bg-[#16151A] p-3.5 text-left text-white shadow-[0_14px_30px_-16px_rgba(22,21,26,0.9)] transition-transform hover:-translate-y-0.5">
        <span className="flex items-center gap-1.5 text-[13px] font-semibold">
          <Zap className="size-3.5 text-[#FFE48C]" /> {fresh ? "3 days free" : me.trial?.ended ? "Your trial has ended" : "Choose a plan"}
        </span>
        <span className="mt-1 block text-[12px] leading-snug text-white/60">
          {fresh ? "No card needed. Your trial starts with your first request to an agent." : me.trial?.ended ? "Everything's still here. Pick a plan to put your team back to work." : "Your agents start working as soon as you pick one."}
        </span>
        <span className="mt-2.5 flex items-center gap-1 text-[12px] font-semibold text-[#FFE48C]">
          See plans <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
        </span>
      </button>
    );
  }
  const left = me.limits.answers - me.used.answers;
  return (
    <div className="overflow-hidden rounded-2xl bg-white/70 ring-1 ring-black/[0.05]">
      <button type="button" onClick={onOpen} className="w-full px-3.5 py-3 text-left transition-colors hover:bg-white">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-[13px] font-semibold">
            <Zap className="size-3.5" /> {me.limits.name}
          </span>
          <span className="text-[11.5px] font-semibold text-[#0D7FD9]">{me.plan === "trial" && me.trial && now ? trialLeft(me.trial.endsAt, now) : "Plan & usage"}</span>
        </div>
        <Bar share={me.used.answers / Math.max(1, me.limits.answers)} full={left <= 0} className="mt-2" />
        <p className="mt-1.5 text-[11.5px] text-muted">
          {Math.max(0, left)} answers · {Math.max(0, me.limits.computerTasks - me.used.computerTasks)} computer tasks left
        </p>
      </button>
      {me.granted || me.plan === "trial" ? null : <ManageBilling />}
    </div>
  );
}

/** Polar's billing portal: card, invoices, cancelling. */
function ManageBilling() {
  const portal = useAction(api.billing.portal);
  const [busy, setBusy] = React.useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      onClick={() => {
        setBusy(true);
        track("billing_portal_opened");
        portal({ returnUrl: window.location.href })
          .then(({ url }) => window.location.assign(url))
          .catch((e: unknown) => {
            fail(e, "Couldn't open billing");
            setBusy(false);
          });
      }}
      className="flex w-full items-center gap-1.5 border-t border-black/[0.05] px-3.5 py-2.5 text-left text-[12px] font-semibold text-ink-2 transition-colors hover:bg-white hover:text-ink disabled:opacity-60"
    >
      {busy ? <LoaderCircle className="size-3.5 animate-spin" /> : <CreditCard className="size-3.5" />}
      Manage billing
      <ArrowRight className="ml-auto size-3.5 text-muted" />
    </button>
  );
}

/** Across the top of the boards page while you have no plan: what to do first. */
export function ChoosePlanBanner({ onOpen }: { onOpen: () => void }) {
  const me = useQuery(api.billing.mine, {});
  if (me?.plan !== "none") return null;
  const fresh = TRIAL_OPEN && me.trial === null;
  return (
    <div className="mt-8 flex flex-col gap-4 rounded-[22px] bg-[#16151A] p-5 text-white sm:flex-row sm:items-center sm:p-6">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-[#FFE48C] text-[#16151A]">
        <Zap className="size-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[16px] font-bold tracking-[-0.01em]">{fresh ? "Your AI team is free for 3 days" : me.trial?.ended ? "Your free trial has ended" : "Choose a plan to put your AI team to work"}</p>
        <p className="mt-1 text-[13.5px] text-white/60">
          {fresh
            ? "No card needed. Open a board and ask an agent for something: your trial starts then."
            : me.trial?.ended
              ? "Your boards, agents and their work are all still here. Pick a plan, from $19 a month, and they're back to work."
              : "Your boards are ready. Agents answer, use apps and work on your own computer once you pick a plan, from $19 a month."}
        </p>
      </div>
      <button type="button" onClick={onOpen} className="group flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-white px-5 text-[14px] font-semibold text-[#16151A] transition-colors hover:bg-white/90">
        See plans <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
      </button>
    </div>
  );
}

/* ---------------- on the canvas ---------------- */

/**
 * The board's plan (its owner's) and what's left this month, at the top right
 * of the canvas. Click for the details; the owner can open Plan & usage.
 */
export function PlanStatus({ boardId }: { boardId: Id<"boards"> }) {
  const s = useQuery(api.billing.forBoard, { boardId });
  const [open, setOpen] = React.useState(false);
  const [dialog, setDialog] = React.useState(false);
  const ref = React.useRef<HTMLDivElement>(null);
  const now = useNow();

  // The owner's trial: a hello when it starts, and a heads-up when answers run low.
  const trial = s?.mine && s.plan === "trial" ? s.trial : null;
  const answersLeftNow = s ? s.limits.answers - s.used.answers : 0;
  React.useEffect(() => {
    if (!trial || !now) return;
    if (now - trial.startedAt < 5 * 60_000 && firstTime(`pompi:trial-started:${trial.startedAt}`)) {
      toast.success("🎉 Your 3-day free trial just started", { description: `Your team is all yours until ${endsOn(trial.endsAt)}.` });
    }
  }, [trial, now]);
  React.useEffect(() => {
    if (trial && answersLeftNow === 5 && firstTime(`pompi:trial-low:${trial.startedAt}`)) toast("Heads up: 5 answers left in your trial", { description: "Your team's on a roll 🔥" });
  }, [trial, answersLeftNow]);

  React.useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("pointerdown", away, true);
    window.addEventListener("keydown", esc);
    return () => {
      window.removeEventListener("pointerdown", away, true);
      window.removeEventListener("keydown", esc);
    };
  }, [open]);

  if (!s) return null;
  const none = s.plan === "none";
  const onTrial = s.plan === "trial" && !!s.trial;
  const lastDay = onTrial && !!now && s.trial!.endsAt - now < 24 * 3_600_000;
  const trialEnded = none && !!s.trial?.ended;
  const answersLeft = Math.max(0, s.limits.answers - s.used.answers);
  const tasksLeft = Math.max(0, s.limits.computerTasks - s.used.computerTasks);
  const low = !none && (answersLeft <= s.limits.answers * 0.1 || tasksLeft === 0);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => (none && s.mine ? setDialog(true) : setOpen((o) => !o))}
        aria-expanded={open}
        aria-label={none ? undefined : `${s.limits.name} plan${low ? ", running low" : ""}`}
        className={`group flex h-9 items-center gap-1.5 rounded-xl px-2.5 text-[12.5px] font-semibold transition-colors ${
          none || lastDay ? "bg-[#FFF4DB] text-[#7A5200] hover:bg-[#FFEBC2]" : open ? "bg-black/[0.06] text-ink" : "text-ink-2 hover:bg-black/[0.05]"
        }`}
      >
        {none ? (
          <>
            <Zap className="size-3.5" /> {trialEnded ? "Trial ended" : s.mine ? (TRIAL_OPEN && s.trial === null ? "3 days free" : "Choose a plan") : "No plan"}
          </>
        ) : onTrial ? (
          <>
            <Pom color="#7B4DFF" size={20} head />
            Trial{now ? ` · ${trialLeft(s.trial!.endsAt, now)}` : ""}
          </>
        ) : (
          <>
            <span className="relative flex size-5 items-center justify-center rounded-md bg-gradient-to-br from-[#FFE48C] to-[#FFC94D] text-[#5C3D00] shadow-[inset_0_0_0_1px_rgba(0,0,0,0.06)]">
              <Sparkles className="size-3" />
              {low ? <span className="absolute -top-0.5 -right-0.5 size-2 rounded-full bg-[#E5484D] ring-2 ring-white" /> : null}
            </span>
            <span className="hidden sm:inline">{s.limits.name}</span>
          </>
        )}
      </button>

      {open ? (
        <div className="absolute top-11 right-0 z-40 w-[296px] animate-pop overflow-hidden rounded-2xl bg-white text-left shadow-[0_0_0_1px_rgba(22,21,26,0.07),0_18px_40px_-14px_rgba(22,21,26,0.35)]">
          <div className="bg-gradient-to-b from-[#FFF8E1] to-white px-4 pt-4 pb-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-semibold tracking-[0.08em] text-muted uppercase">{s.mine ? "Your plan" : "The owner's plan"}</p>
              {!none ? <span className="rounded-full bg-white/80 px-2 py-0.5 text-[11px] font-medium text-muted shadow-[0_0_0_1px_rgba(22,21,26,0.06)]">{onTrial ? `Ends ${endsOn(s.trial!.endsAt)}` : `Resets ${day(s.resetsAt)}`}</span> : null}
            </div>
            <p className="mt-1 flex items-center gap-1.5 text-[18px] font-bold tracking-[-0.02em]">
              <Sparkles className="size-4 text-[#C98A00]" /> {trialEnded ? "Free trial ended" : none ? "No plan yet" : s.limits.name}
            </p>
          </div>
          <div className="px-4 pb-4">
            {none ? (
              <p className="text-[12.5px] leading-snug text-muted">
                {trialEnded
                  ? "The free trial is over, so the agents here are taking a break. Everything they made stays."
                  : s.trial === null
                    ? "Ask an agent for something and a 3-day free trial starts, no card needed."
                    : "The agents on this board start working once the board's owner chooses a plan."}
              </p>
            ) : (
              <>
                <div className="space-y-2">
                  <MiniMeter icon={<MessageSquareText className="size-3.5" />} label="Agent answers" used={s.used.answers} limit={s.limits.answers} />
                  <MiniMeter icon={<MonitorSmartphone className="size-3.5" />} label="Computer tasks" used={s.used.computerTasks} limit={s.limits.computerTasks} />
                </div>
                <p className="mt-3 text-[11.5px] leading-snug text-muted">
                  {onTrial ? "For the whole trial, on all your boards. Email for agents comes with a plan." : s.mine ? "Agents on all your boards share this plan." : "Agents here use the board owner's plan."}
                </p>
              </>
            )}
            {s.mine ? (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  setDialog(true);
                }}
                className="mt-3.5 flex h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-[#16151A] text-[12.5px] font-semibold text-white transition-colors hover:bg-black"
              >
                {onTrial || none ? "Pick a plan" : low ? "Upgrade" : "Plan & usage"} <ArrowRight className="size-3.5" />
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
      {s.mine ? <PlanDialog open={dialog} onClose={() => setDialog(false)} /> : null}
      {s.mine && trialEnded && !dialog ? <TrialEnded boardId={boardId} onPlans={() => setDialog(true)} /> : null}
    </div>
  );
}

/**
 * Over the board when the owner's free trial is over: a note from Nathan, a sad
 * Pom, and the way back. Nothing is gone; they can also just look around.
 */
function TrialEnded({ boardId, onPlans }: { boardId: Id<"boards">; onPlans: () => void }) {
  const checkout = useAction(api.billing.checkout);
  const [busy, setBusy] = React.useState(false);
  const key = `pompi:trial-ended-seen:${boardId}`;
  // Once a visit: put away, it stays away until they come back. (It only shows after the board's plan loads, so on the client.)
  const [away, setAway] = React.useState(() => {
    try {
      return !!sessionStorage.getItem(key);
    } catch {
      return false;
    }
  });
  React.useEffect(() => {
    if (!away) track("trial_ended_seen");
  }, [away]);
  if (away) return null;
  const dismiss = () => {
    try {
      sessionStorage.setItem(key, "1");
    } catch {
      // Fine: it's only for this visit.
    }
    setAway(true);
  };
  const keep = async () => {
    setBusy(true);
    try {
      track("checkout_started", { plan: "solo", from: "trial_ended" });
      const { url } = await checkout({ plan: "solo", origin: window.location.origin });
      window.location.assign(url);
    } catch (e) {
      fail(e, "Couldn't open checkout");
      setBusy(false);
    }
  };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#16151A]/30 p-4 backdrop-blur-[2px]">
      <div className="w-full max-w-[440px] animate-pop rounded-[28px] bg-white p-7 text-center shadow-[0_30px_80px_-20px_rgba(0,0,0,0.45)] ring-1 ring-black/5">
        <Pom color="#7B4DFF" size={120} mood="sad" className="mx-auto" />
        <h2 className="mt-4 text-[24px] font-bold tracking-[-0.03em]">Your free trial is over 🥲</h2>
        <div className="mt-3 space-y-3 text-left text-[14.5px] leading-relaxed text-ink-2">
          <p>I know, it sucks. I&apos;d honestly keep Pompi free forever if I could, but every time your agents think or hop on the computer, it costs me real money (Pom eats a <em>lot</em> of tokens).</p>
          <p>The good news: nothing is gone. Your board, your agents and everything they made are right here. Pick a plan and they&apos;re back to work in a second.</p>
          <p className="font-semibold text-ink">Nathan, who makes Pompi</p>
        </div>
        <button
          type="button"
          onClick={() => void keep()}
          disabled={busy}
          className="mt-6 flex h-12 w-full items-center justify-center gap-1.5 rounded-2xl bg-[#16151A] text-[15px] font-semibold text-white transition-colors hover:bg-black disabled:opacity-60"
        >
          {busy ? <LoaderCircle className="size-4 animate-spin" /> : null} Keep my team, ${PLANS.solo.price}/mo
        </button>
        <div className="mt-3 flex items-center justify-center gap-4 text-[13px] font-semibold">
          <button type="button" onClick={onPlans} className="text-[#0D7FD9] hover:underline">
            See all plans
          </button>
          <span className="text-black/15">·</span>
          <button type="button" onClick={dismiss} className="text-muted hover:text-ink">
            Just look around
          </button>
        </div>
      </div>
    </div>
  );
}

function MiniMeter({ icon, label, used, limit }: { icon: React.ReactNode; label: string; used: number; limit: number }) {
  const left = Math.max(0, limit - used);
  return (
    <div className="rounded-xl bg-[#F7F7F9] px-3 py-2.5">
      <div className="flex items-center justify-between text-[12px]">
        <span className="flex items-center gap-1.5 font-medium text-ink-2">
          <span className="text-muted">{icon}</span>
          {label}
        </span>
        <span className={`font-semibold tabular-nums ${used >= limit ? "text-[#B4261E]" : ""}`}>
          {left.toLocaleString()} <span className="font-medium text-muted">left</span>
        </span>
      </div>
      <Bar share={used / Math.max(1, limit)} full={used >= limit} className="mt-2" />
      <p className="mt-1.5 text-[11px] text-muted tabular-nums">
        {used.toLocaleString()} of {limit.toLocaleString()} used
      </p>
    </div>
  );
}
