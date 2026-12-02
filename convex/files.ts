import { ConvexError, v } from "convex/values";
import { action, mutation } from "./_generated/server";
import { requireMember } from "./lib";

/**
 * What people put on a board (item-view.tsx: Media): files they upload, kept
 * in Convex's file storage, and links, looked at here first so the board can
 * show the page itself when the site allows it, or a card with its picture
 * and title when it doesn't.
 */

/** The biggest file one upload can be. */
export const MAX_FILE = 100 * 1024 * 1024;

/** Where an upload goes: a one-time address for the browser to send the file to. */
export const uploadUrl = mutation({
  args: { boardId: v.id("boards") },
  handler: async (ctx, { boardId }) => {
    await requireMember(ctx, boardId);
    return ctx.storage.generateUploadUrl();
  },
});

/** An upload arrived: its address to show it by (too big, and it's deleted). */
export const uploaded = mutation({
  args: { boardId: v.id("boards"), storageId: v.id("_storage") },
  handler: async (ctx, { boardId, storageId }) => {
    await requireMember(ctx, boardId);
    const meta = await ctx.db.system.get(storageId);
    if (!meta) throw new ConvexError("The upload didn't arrive");
    if (meta.size > MAX_FILE) {
      await ctx.storage.delete(storageId);
      throw new ConvexError("Files can be up to 100 MB");
    }
    const url = await ctx.storage.getUrl(storageId);
    if (!url) throw new ConvexError("The upload didn't arrive");
    return { url, size: meta.size, contentType: meta.contentType ?? "" };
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
