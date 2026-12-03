import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { action, internalMutation, mutation, type MutationCtx, type QueryCtx } from "./_generated/server";
import { planOf } from "./billing";
import { requireMember } from "./lib";
import { PLANS } from "./plans";

/**
 * What people put on a board (item-view.tsx: Media): files they upload, kept
 * in Convex's file storage, and links, looked at here first so the board can
 * show the page itself when the site allows it, or a card with its picture
 * and title when it doesn't. Uploads count against the board owner's storage
 * (plans.ts) and are deleted a day after no item shows them.
 */

/** The biggest file one upload can be. */
export const MAX_FILE = 100 * 1024 * 1024;

/** How much someone's files take, on boards they own (files on their way out don't count). */
export async function storageOf(ctx: QueryCtx, ownerId: string) {
  const rows = await ctx.db
    .query("files")
    .withIndex("by_owner", (q) => q.eq("ownerId", ownerId))
    .collect();
  return rows.reduce((n, f) => (f.goneSince ? n : n + f.size), 0);
}

/** Whether `size` more fits in the board owner's storage; says why not when it doesn't. */
async function roomFor(ctx: QueryCtx, ownerId: string, size: number) {
  const limit = PLANS[await planOf(ctx, ownerId)].storage;
  const used = await storageOf(ctx, ownerId);
  if (used + size <= limit) return null;
  const gb = (n: number) => `${(n / 1024 ** 3).toFixed(n < 10 * 1024 ** 3 ? 1 : 0)} GB`;
  return `This board's file storage is full (${gb(used)} of ${gb(limit)}). Delete some files from your boards, or upgrade from the plan button at the top right.`;
}

/** Where an upload goes: a one-time address for the browser to send the file to, if it fits. */
export const uploadUrl = mutation({
  args: { boardId: v.id("boards"), size: v.optional(v.number()) },
  handler: async (ctx, { boardId, size }) => {
    const { board } = await requireMember(ctx, boardId);
    if (size !== undefined) {
      if (size > MAX_FILE) throw new ConvexError("Files can be up to 100 MB");
      const full = await roomFor(ctx, board.ownerId, size);
      if (full) throw new ConvexError(full);
    }
    return ctx.storage.generateUploadUrl();
  },
});

/** An upload arrived: its address to show it by (too big, or no room left, and it's deleted). */
export const uploaded = mutation({
  args: { boardId: v.id("boards"), storageId: v.id("_storage") },
  handler: async (ctx, { boardId, storageId }) => {
    const { board } = await requireMember(ctx, boardId);
    const meta = await ctx.db.system.get(storageId);
    if (!meta) throw new ConvexError("The upload didn't arrive");
    if (await ctx.db.query("files").withIndex("by_storage", (q) => q.eq("storageId", storageId)).first()) throw new ConvexError("That upload is already on a board");
    const tooBig = meta.size > MAX_FILE ? "Files can be up to 100 MB" : await roomFor(ctx, board.ownerId, meta.size);
    if (tooBig) {
      await ctx.storage.delete(storageId);
      throw new ConvexError(tooBig);
    }
    const url = await ctx.storage.getUrl(storageId);
    if (!url) throw new ConvexError("The upload didn't arrive");
    // Gone until an item shows it: if the page closes before then, it's cleared away like a deleted one.
    const now = Date.now();
    await ctx.db.insert("files", { storageId, boardId, ownerId: board.ownerId, size: meta.size, createdAt: now, goneSince: now });
    return { url, size: meta.size, contentType: meta.contentType ?? "" };
  },
});

/* ---------------- keeping and clearing files ---------------- */

/** The uploaded file an item's props point at (media items keep it as `storageId`). */
export async function fileOf(ctx: QueryCtx, kind: string, props: unknown): Promise<Id<"_storage"> | undefined> {
  const id = kind === "media" && props && typeof props === "object" ? (props as { storageId?: unknown }).storageId : undefined;
  if (typeof id !== "string") return undefined;
  const row = await ctx.db
    .query("files")
    .withIndex("by_storage", (q) => q.eq("storageId", id as Id<"_storage">))
    .first();
  return row?.storageId;
}

/** An item shows the file now: it stays. */
export async function keepFile(ctx: MutationCtx, storageId: Id<"_storage">) {
  const row = await ctx.db
    .query("files")
    .withIndex("by_storage", (q) => q.eq("storageId", storageId))
    .first();
  if (row?.goneSince) await ctx.db.patch(row._id, { goneSince: undefined });
}

/** An item that showed the file went: if none shows it now, it's deleted in a day (`sweep`). */
export async function releaseFile(ctx: MutationCtx, storageId: Id<"_storage">) {
  const used = await ctx.db
    .query("items")
    .withIndex("by_file", (q) => q.eq("file", storageId))
    .first();
  if (used) return;
  const row = await ctx.db
    .query("files")
    .withIndex("by_storage", (q) => q.eq("storageId", storageId))
    .first();
  if (row && !row.goneSince) await ctx.db.patch(row._id, { goneSince: Date.now() });
}

/** A day to undo a delete before its file goes for good. */
const GRACE = 24 * 60 * 60_000;

/** Deletes files no item has shown for a day (crons.ts). */
export const sweep = internalMutation({
  args: {},
  handler: async (ctx) => {
    const due = await ctx.db
      .query("files")
      .withIndex("by_gone", (q) => q.gte("goneSince", 0).lt("goneSince", Date.now() - GRACE))
      .take(200);
    for (const f of due) {
      const used = await ctx.db
        .query("items")
        .withIndex("by_file", (q) => q.eq("file", f.storageId))
        .first();
      if (used) {
        await ctx.db.patch(f._id, { goneSince: undefined });
        continue;
      }
      if (await ctx.db.system.get(f.storageId)) await ctx.storage.delete(f.storageId);
      await ctx.db.delete(f._id);
    }
    if (due.length === 200) await ctx.scheduler.runAfter(0, internal.files.sweep, {});
  },
});

/* ---------------- links ---------------- */

/** A web address worth fetching: http(s), a public name, no login in it. */
function publicUrl(raw: string): URL | null {
  let u: URL;
  try {
    u = new URL(raw.trim());
  } catch {
    return null;
  }
  if (!/^https?:$/.test(u.protocol) || u.username || u.password) return null;
  const h = u.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (!h.includes(".") || h.includes(":") || /^[\d.]+$/.test(h) || /(^|\.)(localhost|local|internal|lan|home|corp)$/.test(h)) return null;
  return u;
}

const decode = (s: string) =>
  s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCharCode(Number(n)))
    .trim();

/** A <meta> tag's content, by its property or name. */
function meta(html: string, key: string) {
  for (const tag of html.match(/<meta\b[^>]*>/gi) ?? []) {
    const k = /\b(?:property|name)\s*=\s*["']([^"']+)["']/i.exec(tag)?.[1]?.toLowerCase();
    if (k !== key) continue;
    const c = /\bcontent\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(tag);
    if (c) return decode(c[1] ?? c[2] ?? "");
  }
  return "";
}

/**
 * What a link is: its title, words, picture and icon, and whether the site
 * lets other pages show it in a frame (X-Frame-Options, CSP frame-ancestors).
 */
export const peek = action({
  args: { boardId: v.id("boards"), url: v.string() },
  handler: async (ctx, { url }) => {
    if (!(await ctx.auth.getUserIdentity())) throw new ConvexError("Not signed in");
    let u = publicUrl(url);
    if (!u) throw new ConvexError("That isn't a link Pompi can open");
    let res: Response | null = null;
    // Redirects followed by hand, each checked the same way.
    for (let hop = 0; hop < 4 && u; hop++) {
      res = await fetch(u, {
        redirect: "manual",
        headers: { "User-Agent": "Mozilla/5.0 (compatible; PompiBot/1.0; +https://pompi.cc)", Accept: "text/html,application/xhtml+xml,*/*;q=0.8" },
        signal: AbortSignal.timeout(8000),
      }).catch(() => null);
      const next = res && res.status >= 300 && res.status < 400 ? res.headers.get("location") : null;
      if (!next) break;
      u = publicUrl(new URL(next, u).toString());
      res = null;
    }
    if (!res || !u) return { url, title: "", description: "", image: "", icon: "", site: "", embeddable: false, kind: "page" };

    const xfo = (res.headers.get("x-frame-options") ?? "").toLowerCase();
    const ancestors = /frame-ancestors([^;]*)/i.exec(res.headers.get("content-security-policy") ?? "")?.[1]?.trim() ?? null;
    const embeddable = res.ok && !xfo && (ancestors === null || /(^|\s)(\*|https:)(\s|$)/.test(ancestors));
    const type = (res.headers.get("content-type") ?? "").toLowerCase();
    const kind = type.startsWith("image/") ? "image" : type.startsWith("video/") ? "video" : type.startsWith("audio/") ? "audio" : type.includes("pdf") ? "pdf" : "page";

    let html = "";
    if (type.includes("html") && res.body) {
      // The head is enough: at most the first 400 KB.
      const reader = res.body.getReader();
      const chunks: Uint8Array[] = [];
      let got = 0;
      while (got < 400_000) {
        const { value, done } = await reader.read();
        if (done || !value) break;
        chunks.push(value);
        got += value.length;
        if (/<\/head>/i.test(new TextDecoder().decode(value))) break;
      }
      await reader.cancel().catch(() => {});
      const all = new Uint8Array(got);
      let at = 0;
      for (const c of chunks) {
        all.set(c, at);
        at += c.length;
      }
      html = new TextDecoder().decode(all);
    } else await res.body?.cancel().catch(() => {});

    const abs = (s: string) => {
      try {
        return s ? new URL(s, u).toString() : "";
      } catch {
        return "";
      }
    };
    const iconHref = /<link\b[^>]*rel\s*=\s*["'][^"']*icon[^"']*["'][^>]*>/i.exec(html)?.[0];
    return {
      url: u.toString(),
      title: (meta(html, "og:title") || decode(/<title[^>]*>([^<]*)<\/title>/i.exec(html)?.[1] ?? "")).slice(0, 200),
      description: (meta(html, "og:description") || meta(html, "description")).slice(0, 400),
      image: abs(meta(html, "og:image") || meta(html, "twitter:image")),
      icon: abs(iconHref ? (/\bhref\s*=\s*["']([^"']+)["']/i.exec(iconHref)?.[1] ?? "") : "") || `${u.origin}/favicon.ico`,
      site: (meta(html, "og:site_name") || u.hostname.replace(/^www\./, "")).slice(0, 80),
      embeddable,
      kind,
    };
  },
});
