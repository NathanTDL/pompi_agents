"use client";

import * as React from "react";
import { useAction, useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { Brain, Check, Globe, LoaderCircle, Mail, MonitorSmartphone, Plug, Plus, RefreshCw, ShieldCheck, Sparkles, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api";
import { track } from "@/lib/analytics";
import type { Id } from "@/convex/_generated/dataModel";
import { Dialog } from "@/components/ui/dialog";
import { CursorArrow } from "./cursors";
import type { Agent } from "./agents-panel";
import { ModelPicker } from "./model-picker";
import { Pom } from "./pom";

export type AgentDraft = { name: string; role: string; color: string; emoji: string; instructions: string; tools: string[]; model?: string; skills?: string[] };

export const AGENT_COLORS = ["#7B4DFF", "#14AE5C", "#FF24BD", "#FF8A00", "#0D99FF", "#F24822", "#0FA394", "#E0A100"];

/** Apps an agent can be given (Composio toolkits), with a colour for their badge. */
export const TOOL_INFO: Record<string, { name: string; color: string; blurb: string }> = {
  github: { name: "GitHub", color: "#24292F", blurb: "Code and issues" },
  vercel: { name: "Vercel", color: "#000000", blurb: "Deploy sites" },
  notion: { name: "Notion", color: "#37352F", blurb: "Docs and wikis" },
  slack: { name: "Slack", color: "#611F69", blurb: "Messages" },
  gmail: { name: "Gmail", color: "#EA4335", blurb: "Email" },
  x: { name: "X", color: "#0F1419", blurb: "Post and read" },
  linear: { name: "Linear", color: "#5E6AD2", blurb: "Issues" },
  figma: { name: "Figma", color: "#F24E1E", blurb: "Designs" },
  googledrive: { name: "Google Drive", color: "#1FA463", blurb: "Files" },
  googlecalendar: { name: "Google Calendar", color: "#4285F4", blurb: "Events" },
  hubspot: { name: "HubSpot", color: "#FF7A59", blurb: "CRM" },
  stripe: { name: "Stripe", color: "#635BFF", blurb: "Payments" },
};

/** A tool's own logo (public/tools/<id>.svg). */
export function ToolLogo({ tool, size = 20, className = "" }: { tool: string; size?: number; className?: string }) {
  return TOOL_INFO[tool] ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={`/tools/${tool}.svg`} alt="" width={size} height={size} draggable={false} className={`object-contain ${className}`} style={{ width: size, height: size }} />
  ) : (
    <span className="flex items-center justify-center rounded-[4px] bg-[#6F6C7A] text-[9px] font-bold text-white" style={{ width: size, height: size }}>
      {tool[0]?.toUpperCase()}
    </span>
  );
}

export const PRESETS: (AgentDraft & { blurb: string })[] = [
  {
    name: "Dev",
    role: "Engineer",
    color: "#14AE5C",
    emoji: "⚡",
    blurb: "Builds and deploys websites",
    instructions: "You're the team's engineer. Build what's asked on the board's computer, keep tests passing, and ask before deploying anything public.",
    tools: ["github", "vercel"],
  },
  {
    name: "Juno",
    role: "Copywriter",
    color: "#FF24BD",
    emoji: "✍️",
    blurb: "Writes posts, pages and emails",
    instructions: "You're the team's copywriter. Write clear, warm, punchy copy in the brand's voice. Put drafts on the canvas as cards, and never post without an OK.",
    tools: ["x", "notion"],
  },
  {
    name: "Ivy",
    role: "Designer",
    color: "#FF8A00",
    emoji: "🎨",
    blurb: "Makes images and layouts",
    instructions: "You're the team's designer. Make images and layouts that fit the brand, and explain your choices in a sentence.",
    tools: ["figma"],
  },
  {
    name: "Rae",
    role: "Researcher",
    color: "#0D99FF",
    emoji: "🔎",
    blurb: "Digs up facts, with sources",
    instructions: "You're the team's researcher. Look things up on the web, compare sources, and put findings on the canvas as short notes with links.",
    tools: ["notion", "googledrive"],
  },
];

const BLANK: AgentDraft = { name: "", role: "", color: AGENT_COLORS[0], emoji: "🧠", instructions: "", tools: [] };

/** Create an agent (from scratch or a preset), or edit one. */
export function AgentDialog({ boardId, state, onClose }: { boardId: Id<"boards">; state: { agent?: Agent; draft?: Partial<AgentDraft> } | null; onClose: () => void }) {
  return (
    <Dialog open={!!state} onClose={onClose} title={state?.agent ? `Edit ${state.agent.name}` : "Create an agent"} width={760}>
      {state ? <AgentForm key={state.agent?._id ?? JSON.stringify(state.draft ?? {})} boardId={boardId} agent={state.agent} draft={state.draft} onClose={onClose} /> : null}
    </Dialog>
  );
}

function AgentForm({ boardId, agent, draft, onClose }: { boardId: Id<"boards">; agent?: Agent; draft?: Partial<AgentDraft>; onClose: () => void }) {
  const create = useMutation(api.agents.create);
  const update = useMutation(api.agents.update);
  const remove = useMutation(api.agents.remove);
  const retryEmail = useMutation(api.email.retry);
  const editMemory = useMutation(api.memory.edit);
  // Its notes, and the board's team memory: shown, and saved with the form when changed.
  const team = useQuery(api.memory.team, { boardId });
  const [notes, setNotes] = React.useState(agent?.memory ?? "");
  const [teamNotes, setTeamNotes] = React.useState<string | null>(null);
  const teamText = teamNotes ?? team ?? "";
  const [deleting, setDeleting] = React.useState<"ask" | "busy" | null>(null);
  const del = async () => {
    if (!agent) return;
    setDeleting("busy");
    try {
      await remove({ agentId: agent._id });
      toast.success(`${agent.name} was deleted`);
      onClose();
    } catch {
      toast.error("Couldn't delete it");
      setDeleting(null);
    }
  };
  const [f, setF] = React.useState<AgentDraft>(() => (agent ? { name: agent.name, role: agent.role, color: agent.color, emoji: agent.emoji, instructions: agent.instructions, tools: agent.tools, model: agent.model ?? "", skills: agent.skills } : { ...BLANK, ...draft }));
  const [saving, setSaving] = React.useState(false);
  const set = (patch: Partial<AgentDraft>) => setF((prev) => ({ ...prev, ...patch }));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.name.trim()) {
      toast.error("Give your agent a name");
      return;
    }
    setSaving(true);
    // Only the agent's own fields: a preset also carries its blurb for the list.
    const fields = { name: f.name, role: f.role, color: f.color, emoji: f.emoji, instructions: f.instructions, tools: f.tools, model: f.model ?? "", skills: f.skills ?? [] };
    try {
      if (agent) {
        await update({ agentId: agent._id, ...fields });
        if (notes.trim() !== (agent.memory ?? "").trim()) await editMemory({ boardId, agentId: agent._id, text: notes });
      } else {
        await create({ boardId, ...fields });
        track("agent_created", { role: fields.role });
      }
      if (teamNotes !== null && team !== undefined && teamNotes.trim() !== team.trim()) await editMemory({ boardId, text: teamNotes });
      toast.success(agent ? `${f.name} updated` : `${f.name} joined the board`, { description: agent ? undefined : `${f.role || "Teammate"} · getting its own email address` });
      onClose();
    } catch (err) {
      toast.error(err instanceof ConvexError ? String(err.data) : "Couldn't save the agent");
      setSaving(false);
    }
  };

  const input = "h-11 w-full rounded-xl border border-line bg-white px-3.5 text-[14.5px] outline-none transition-all placeholder:text-black/30 focus:border-black/25 focus:ring-4 focus:ring-black/[0.05]";

  return (
    <form onSubmit={(e) => void save(e)} className="mt-5 grid gap-6 md:grid-cols-[230px_minmax(0,1fr)]">
      {/* Preview */}
      <div className="flex flex-col gap-3">
        <div className="pompi-canvas relative flex h-[210px] flex-col items-center justify-center overflow-hidden rounded-2xl ring-1 ring-line" style={{ backgroundSize: "14px 14px" }}>
          <div className="pointer-events-none absolute inset-0" style={{ background: `radial-gradient(60% 60% at 50% 40%, ${f.color}24, transparent 70%)` }} />
          <Pom key={f.color} color={f.color} size={96} className="relative animate-pop" />
          <div className="relative mt-2 flex items-start">
            <CursorArrow color={f.color} />
            <span className="mt-3 -ml-1 rounded-full px-2 py-[3px] text-[12px] font-semibold whitespace-nowrap text-white shadow-sm" style={{ background: f.color }}>
              ✦ {f.name.trim() || "Agent"}
              {f.role.trim() ? ` · ${f.role.trim()}` : ""}
            </span>
          </div>
        </div>

        <div>
          <p className="font-mono text-[11px] font-semibold tracking-[0.14em] text-muted uppercase">Pick its Pom</p>
          <div className="mt-2 grid grid-cols-4 gap-1.5">
            {AGENT_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => set({ color: c })}
                className="flex aspect-square items-center justify-center rounded-xl transition-transform hover:scale-105"
                style={{ background: `${c}26`, boxShadow: f.color === c ? `0 0 0 2px white, 0 0 0 4px ${c}` : undefined }}
                aria-label={`Pom in ${c}`}
                aria-pressed={f.color === c}
              >
                <Pom color={c} size={40} head />
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5 rounded-2xl bg-[#FAF9F6] p-3.5 ring-1 ring-black/[0.06]">
          <p className="font-mono text-[11px] font-semibold tracking-[0.14em] text-muted uppercase">Always included</p>
          <Included icon={MonitorSmartphone} label="The board's computer" />
          <Included icon={Globe} label="Web browsing" />
          <Included
            icon={Mail}
            label={
              agent?.email ? (
                <button
                  type="button"
                  title="Copy its address"
                  onClick={() => void navigator.clipboard.writeText(agent.email!).then(() => toast.success("Address copied"))}
                  className="min-w-0 truncate font-mono text-[11px] hover:text-ink"
                >
                  {agent.email}
                </button>
              ) : agent?.emailError ? (
                <span className="flex min-w-0 items-center gap-1.5">
                  <span className="truncate text-[#A86B00]">{agent.emailError}</span>
                  <button type="button" onClick={() => void retryEmail({ agentId: agent._id }).catch(() => toast.error("Couldn't try again"))} className="shrink-0 font-semibold text-ink underline-offset-2 hover:underline">
                    Try again
                  </button>
                </span>
              ) : (
                <span className="truncate">{agent ? "Setting up its email…" : "Its own email address"}</span>
              )
            }
          />
        </div>
      </div>

      {/* Fields */}
      <div className="flex min-w-0 flex-col">
        {!agent ? (
          <div className="mb-5">
            <p className="font-mono text-[11px] font-semibold tracking-[0.14em] text-muted uppercase">Start from a role</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {PRESETS.map((p) => {
                const on = f.role === p.role && f.name === p.name;
                return (
                  <button
                    key={p.role}
                    type="button"
                    onClick={() => setF((prev) => ({ name: p.name, role: p.role, color: p.color, emoji: p.emoji, instructions: p.instructions, tools: p.tools, model: prev.model, skills: prev.skills }))}
                    className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12.5px] font-semibold transition-all ${on ? "border-transparent text-white" : "border-line text-ink-2 hover:border-black/20"}`}
                    style={on ? { background: p.color } : undefined}
                  >
                    <span className="-ml-1.5 flex size-[22px] items-center justify-center rounded-full bg-white">
                      <Pom color={p.color} size={20} head />
                    </span>
                    {p.role}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="text-[12.5px] font-semibold text-ink-2">Name</span>
            <input autoFocus value={f.name} onChange={(e) => set({ name: e.target.value })} placeholder="Juno" maxLength={32} className={`${input} mt-1.5`} />
          </label>
          <label className="block">
            <span className="text-[12.5px] font-semibold text-ink-2">Role</span>
            <input value={f.role} onChange={(e) => set({ role: e.target.value })} placeholder="Copywriter" maxLength={48} className={`${input} mt-1.5`} />
          </label>
        </div>

        <label className="mt-4 block">
          <span className="flex items-center justify-between text-[12.5px] font-semibold text-ink-2">
            Instructions
            <span className="font-normal text-muted">How it should work, in plain words</span>
          </span>
          <textarea
            value={f.instructions}
            onChange={(e) => set({ instructions: e.target.value })}
            rows={4}
            maxLength={4000}
            placeholder="You're our copywriter. Keep it short and warm. Always ask before posting."
            className="mt-1.5 w-full resize-none rounded-xl border border-line bg-white px-3.5 py-3 text-[14px] leading-relaxed outline-none transition-all placeholder:text-black/30 focus:border-black/25 focus:ring-4 focus:ring-black/[0.05]"
          />
        </label>

        <div className="mt-4">
          <span className="flex items-center justify-between text-[12.5px] font-semibold text-ink-2">
            Thinks with
            <span className="font-normal text-muted">The model behind it</span>
          </span>
          <ModelPicker boardId={boardId} value={f.model ?? ""} onChange={(model) => set({ model })} />
        </div>

        <div className="mt-4">
          <p className="flex items-center justify-between text-[12.5px] font-semibold text-ink-2">
            Tools
            {f.tools.length ? (
              <button type="button" onClick={() => set({ tools: [] })} className="font-normal text-muted hover:text-ink">
                {f.tools.length} selected · Clear
              </button>
            ) : (
              <span className="font-normal text-muted">Apps this agent may use</span>
            )}
          </p>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {Object.entries(TOOL_INFO).map(([id, t]) => {
              const on = f.tools.includes(id);
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => set({ tools: on ? f.tools.filter((x) => x !== id) : [...f.tools, id] })}
                  className={`flex items-center gap-2.5 rounded-xl bg-white px-2.5 py-2 text-left transition-all ${on ? "shadow-[0_0_0_1.5px_#16151A,0_8px_18px_-12px_rgba(22,21,26,0.6)]" : "ring-1 ring-black/[0.08] hover:ring-black/20"}`}
                >
                  <span className="relative flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-white ring-1 ring-black/[0.07]">
                    <ToolLogo tool={id} size={20} />
                    {on ? (
                      <span className="absolute -top-1.5 -right-1.5 flex size-4 animate-pop items-center justify-center rounded-full bg-ink text-white ring-2 ring-white">
                        <Check className="size-2.5" strokeWidth={3.5} />
                      </span>
                    ) : null}
                  </span>
                  <span className="min-w-0 flex-1 leading-tight">
                    <span className="block truncate text-[12.5px] font-semibold">{t.name}</span>
                    <span className="block truncate text-[11px] text-muted">{t.blurb}</span>
                  </span>
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-[11.5px] text-muted">You&apos;ll connect each app once, the first time an agent needs it.</p>
        </div>

        <Skills boardId={boardId} value={f.skills ?? []} onChange={(skills) => set({ skills })} />

        <div className="mt-4">
          <p className="flex items-center justify-between text-[12.5px] font-semibold text-ink-2">
            <span className="flex items-center gap-1.5">
              <Brain className="size-3.5 text-muted" /> Memory
            </span>
            <span className="font-normal text-muted">What it keeps between tasks, one note a line</span>
          </p>
          {agent ? (
            <Notes label={`${agent.name}'s own notes`} value={notes} onChange={setNotes} empty={`${agent.name} writes notes here as it works: where things are, what worked.`} />
          ) : null}
          <Notes label="Team memory · every agent on this board" value={teamText} onChange={setTeamNotes} empty="The product, the brand's voice, who's who, preferences: agents add what they learn, and you can too." />
        </div>

        <Approvals boardId={boardId} />

        <div className="mt-6 flex items-center justify-end gap-2 border-t border-line pt-4">
          {agent ? (
            deleting ? (
              <span className="mr-auto flex items-center gap-1.5 text-[13.5px] font-medium text-ink-2">
                Delete {agent.name} for good?
                <button type="button" onClick={() => void del()} disabled={deleting === "busy"} className="flex h-9 items-center gap-1.5 rounded-full bg-[#E5484D] px-3.5 text-[13px] font-semibold text-white hover:bg-[#D93D42] disabled:opacity-60">
                  {deleting === "busy" ? <LoaderCircle className="size-3.5 animate-spin" /> : null}
                  Delete
                </button>
                <button type="button" onClick={() => setDeleting(null)} disabled={deleting === "busy"} className="h-9 rounded-full px-3 text-[13px] font-semibold text-ink-2 hover:bg-black/[0.04]">
                  Keep
                </button>
              </span>
            ) : (
              <button type="button" onClick={() => setDeleting("ask")} className="mr-auto flex h-10 items-center gap-2 rounded-full px-3.5 text-[14px] font-semibold text-[#E5484D] hover:bg-[#FFF0F0]">
                <Trash2 className="size-4" /> Delete agent
              </button>
            )
          ) : null}
          <button type="button" onClick={onClose} className="h-10 rounded-full px-4 text-[14px] font-semibold text-ink-2 hover:bg-black/[0.04]">
            Cancel
          </button>
          <button type="submit" disabled={saving} className="flex h-10 items-center gap-2 rounded-full bg-ink px-5 text-[14px] font-semibold text-white transition-colors hover:bg-black disabled:opacity-60">
            {saving ? <LoaderCircle className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
            {agent ? "Save changes" : "Create agent"}
          </button>
        </div>
      </div>
    </form>
  );
}

const MODES = [
  { id: "ask", name: "Ask first", blurb: "Agents ask before anything that publishes, sends, deploys, buys or deletes." },
  { id: "auto", name: "Auto", blurb: "A reviewer checks each such action against what you asked: ones that plainly fit go ahead, the rest still ask." },
  { id: "never", name: "Never ask", blurb: "Agents just do it, emails included. Emails answering an email that came in still wait for your OK." },
] as const;

/** How much the board's agents may do without asking (the board's owner sets it). */
function Approvals({ boardId }: { boardId: Id<"boards"> }) {
  const a = useQuery(api.agents.approvals, { boardId });
  const set = useMutation(api.agents.setApprovals);
  if (!a) return null;
  const mode = MODES.find((m) => m.id === a.mode) ?? MODES[0];
  return (
    <div className="mt-4">
      <p className="flex items-center justify-between text-[12.5px] font-semibold text-ink-2">
        <span className="flex items-center gap-1.5">
          <ShieldCheck className="size-3.5 text-muted" /> Asking first
        </span>
        <span className="font-normal text-muted">For every agent on this board</span>
      </p>
      <div className="mt-2 flex gap-1 rounded-full bg-black/[0.04] p-1">
        {MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            disabled={!a.isOwner}
            onClick={() => m.id !== a.mode && void set({ boardId, mode: m.id }).then(() => toast.success(`${m.name}, for every agent on this board`), (e: unknown) => toast.error(e instanceof ConvexError ? String(e.data) : "Couldn't change it"))}
            className={`h-8 flex-1 rounded-full text-[12.5px] font-semibold transition-all disabled:cursor-default ${m.id === a.mode ? "bg-white text-ink shadow-sm" : "text-ink-2 hover:text-ink"}`}
          >
            {m.name}
          </button>
        ))}
      </div>
      <p className="mt-1.5 text-[11.5px] text-muted">
        {mode.blurb}
        {a.isOwner ? "" : " Only the board's owner can change this."}
      </p>
    </div>
  );
}

/**
 * Skills: tool servers the board's owner connected (MCP, like treg.to in
 * Claude Code), and which of them this agent may use. Only the owner connects
 * them and gives them out; everyone else sees what the agent has.
 */
function Skills({ boardId, value, onChange }: { boardId: Id<"boards">; value: string[]; onChange: (v: string[]) => void }) {
  const data = useQuery(api.mcp.forBoard, { boardId });
  const refresh = useAction(api.mcp.refresh);
  const setAsk = useMutation(api.mcp.setAsk);
  const remove = useMutation(api.mcp.remove);
  const [adding, setAdding] = React.useState(false);
  const [busy, setBusy] = React.useState<string | null>(null);
  if (!data) return null;
  const { isOwner, connections } = data;
  const shown = isOwner ? connections : connections.filter((c) => value.includes(c._id));
  if (!isOwner && !shown.length) return null;
  const fail = (e: unknown, fallback: string) => toast.error(e instanceof ConvexError ? String(e.data) : fallback);

  return (
    <div className="mt-4">
      <p className="flex items-center justify-between text-[12.5px] font-semibold text-ink-2">
        <span className="flex items-center gap-1.5">
          <Plug className="size-3.5 text-muted" /> Skills
        </span>
        <span className="font-normal text-muted">Tool servers it can use (MCP)</span>
      </p>
      <div className="mt-2 space-y-1.5">
        {shown.map((c) => {
          const on = value.includes(c._id);
          const acts = c.tools.filter((t) => !t.readOnly).length;
          return (
            <div key={c._id} className={`flex items-center gap-2.5 rounded-xl bg-white px-2.5 py-2 transition-all ${on ? "shadow-[0_0_0_1.5px_#16151A]" : "ring-1 ring-black/[0.08]"}`}>
              <button
                type="button"
                disabled={!isOwner}
                aria-pressed={on}
                onClick={() => onChange(on ? value.filter((x) => x !== c._id) : [...value, c._id])}
                className="flex min-w-0 flex-1 items-center gap-2.5 text-left disabled:cursor-default"
              >
                <span className={`relative flex size-9 shrink-0 items-center justify-center rounded-[10px] text-[14px] font-bold ${on ? "bg-ink text-white" : "bg-[#F4F3F7] text-ink-2"}`}>
                  {c.name[0]?.toUpperCase()}
                  {on ? (
                    <span className="absolute -top-1.5 -right-1.5 flex size-4 animate-pop items-center justify-center rounded-full bg-ink text-white ring-2 ring-white">
                      <Check className="size-2.5" strokeWidth={3.5} />
                    </span>
                  ) : null}
                </span>
                <span className="min-w-0 flex-1 leading-tight">
                  <span className="block truncate text-[12.5px] font-semibold">{c.name}</span>
                  <span className={`block truncate text-[11px] ${c.error ? "text-[#A86B00]" : "text-muted"}`}>
                    {c.error || `${c.tools.length} tools${c.url ? ` · ${c.url.replace(/^https:\/\//, "")}` : ""}${c.last4 ? ` · key …${c.last4}` : ""}`}
                  </span>
                </span>
              </button>
              {isOwner ? (
                <>
                  {acts ? (
                    <button
                      type="button"
                      title={c.ask ? "Its tools that act or cost money wait for the team's OK. Click to trust it." : "Trusted: agents use all its tools without asking. Click to ask first again."}
                      onClick={() => void setAsk({ connectionId: c._id, ask: !c.ask }).then(() => toast.success(c.ask ? `${c.name}: trusted, no asking` : `${c.name}: asks first`), (e: unknown) => fail(e, "Couldn't change it"))}
                      className={`h-7 shrink-0 rounded-full px-2.5 text-[11.5px] font-semibold ${c.ask ? "bg-black/[0.05] text-ink-2 hover:bg-black/[0.08]" : "bg-[#FFF4E0] text-[#A86B00] hover:bg-[#FFEACC]"}`}
                    >
                      {c.ask ? "Asks first" : "Trusted"}
                    </button>
                  ) : null}
                  <button
                    type="button"
                    title="Check it again"
                    disabled={busy === c._id}
                    onClick={() => {
                      setBusy(c._id);
                      void refresh({ connectionId: c._id })
                        .then((r) => toast.success(`${c.name}: ${r.tools} tools`), (e: unknown) => fail(e, "Couldn't reach it"))
                        .finally(() => setBusy(null));
                    }}
                    className="flex size-7 shrink-0 items-center justify-center rounded-full text-muted hover:bg-black/[0.05] hover:text-ink"
                  >
                    <RefreshCw className={`size-3.5 ${busy === c._id ? "animate-spin" : ""}`} />
                  </button>
                  <button
                    type="button"
                    title="Disconnect it (from every agent)"
                    onClick={() => {
                      if (!window.confirm(`Disconnect ${c.name}? Agents that have it lose it, and its key is deleted.`)) return;
                      void remove({ connectionId: c._id }).then(() => onChange(value.filter((x) => x !== c._id)), (e: unknown) => fail(e, "Couldn't disconnect it"));
                    }}
                    className="flex size-7 shrink-0 items-center justify-center rounded-full text-muted hover:bg-[#FFF0F0] hover:text-[#E5484D]"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </>
              ) : null}
            </div>
          );
        })}
      </div>
      {isOwner ? (
        adding ? (
          <ConnectForm
            onDone={(id) => {
              setAdding(false);
              if (id) onChange([...value, id]);
            }}
          />
        ) : (
          <button type="button" onClick={() => setAdding(true)} className="mt-2 flex h-9 items-center gap-1.5 rounded-full border border-dashed border-black/20 px-3.5 text-[12.5px] font-semibold text-ink-2 hover:border-black/40 hover:text-ink">
            <Plus className="size-3.5" /> Connect a tool server
          </button>
        )
      ) : (
        <p className="mt-1.5 text-[11.5px] text-muted">Only the board&apos;s owner can change its skills.</p>
      )}
    </div>
  );
}

/** Connecting a tool server: its MCP address, and the key it takes. */
function ConnectForm({ onDone }: { onDone: (id?: string) => void }) {
  const add = useAction(api.mcp.add);
  const [name, setName] = React.useState("");
  const [url, setUrl] = React.useState("");
  const [key, setKey] = React.useState("");
  const [header, setHeader] = React.useState("");
  const [more, setMore] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const field = "h-10 w-full rounded-xl border border-line bg-white px-3 text-[13.5px] outline-none transition-all placeholder:text-black/30 focus:border-black/25 focus:ring-4 focus:ring-black/[0.05]";
  // A name from the address, until they type one: "treg" for https://treg.to/mcp/.
  const guess = (() => {
    try {
      return new URL(url.trim()).hostname.replace(/^(www|mcp|api)\./, "").split(".")[0];
    } catch {
      return "";
    }
  })();

  const connect = async () => {
    setBusy(true);
    try {
      const r = await add({ name: name.trim() || guess, url: url.trim(), ...(key.trim() ? { key: key.trim() } : {}), ...(header.trim() ? { header: header.trim() } : {}) });
      toast.success(`Connected: ${r.tools} tools`, { description: "Given to this agent. Save to keep it." });
      track("skill_connected", { tools: r.tools });
      onDone(r.id);
    } catch (e) {
      toast.error(e instanceof ConvexError ? String(e.data) : "Couldn't connect to it");
      setBusy(false);
    }
  };

  return (
    <div
      className="mt-2 rounded-2xl bg-[#FAF9F6] p-3 ring-1 ring-black/[0.06]"
      // Enter connects it (it's inside the agent's form, which it mustn't save).
      onKeyDown={(e) => {
        if (e.key !== "Enter") return;
        e.preventDefault();
        if (url.trim() && !busy) void connect();
      }}
    >
      <div className="flex items-center justify-between">
        <p className="text-[12.5px] font-semibold">Connect a tool server</p>
        <button type="button" onClick={() => onDone()} className="flex size-6 items-center justify-center rounded-full text-muted hover:bg-black/[0.05]" aria-label="Cancel">
          <X className="size-3.5" />
        </button>
      </div>
      <div className="mt-2 grid gap-2 sm:grid-cols-[1fr_130px]">
        <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://treg.to/mcp/" className={field} autoComplete="off" spellCheck={false} />
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder={guess || "Name"} maxLength={32} className={field} />
      </div>
      <input value={key} onChange={(e) => setKey(e.target.value)} type="password" placeholder="API key (if it needs one)" className={`${field} mt-2`} autoComplete="off" />
      {more ? (
        <input value={header} onChange={(e) => setHeader(e.target.value)} placeholder="Header for the key (Authorization)" maxLength={64} className={`${field} mt-2`} autoComplete="off" spellCheck={false} />
      ) : null}
      <div className="mt-2.5 flex items-center gap-2">
        <button type="button" onClick={() => setMore(!more)} className="mr-auto text-[11.5px] font-medium text-muted hover:text-ink">
          {more ? "Fewer options" : "Key in another header?"}
        </button>
        <button
          type="button"
          disabled={busy || !url.trim()}
          onClick={() => void connect()}
          className="flex h-9 items-center gap-1.5 rounded-full bg-ink px-4 text-[12.5px] font-semibold text-white hover:bg-black disabled:opacity-50"
        >
          {busy ? <LoaderCircle className="size-3.5 animate-spin" /> : <Plug className="size-3.5" />}
          Connect
        </button>
      </div>
      <p className="mt-2 text-[11px] leading-relaxed text-muted">
        Any MCP server on the web with an address and a key. The key is kept encrypted, and only you can see or change it. Tools that act or cost money ask the team first.
      </p>
    </div>
  );
}

function Notes({ label, value, onChange, empty }: { label: string; value: string; onChange: (v: string) => void; empty: string }) {
  const count = value.split("\n").filter((l) => l.trim()).length;
  return (
    <label className="mt-2 block">
      <span className="flex items-center justify-between text-[11.5px] text-muted">
        {label}
        <span>{count ? `${count} note${count === 1 ? "" : "s"}` : ""}</span>
      </span>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={Math.min(6, Math.max(2, count + 1))}
        maxLength={4000}
        placeholder={empty}
        className="mt-1 w-full resize-y rounded-xl border border-line bg-white px-3 py-2 text-[12.5px] leading-relaxed outline-none transition-all placeholder:text-black/30 focus:border-black/25 focus:ring-4 focus:ring-black/[0.05]"
      />
    </label>
  );
}

function Included({ icon: Icon, label }: { icon: React.ElementType; label: React.ReactNode }) {
  return (
    <p className="flex min-w-0 items-center gap-2 text-[12px] text-ink-2">
      <Icon className="size-3.5 shrink-0 text-muted" />
      {label}
    </p>
  );
}
