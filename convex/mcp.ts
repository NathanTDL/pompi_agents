import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { action, internalMutation, internalQuery, mutation, query } from "./_generated/server";
import { requireMember, requireUser } from "./lib";
import { seal, unseal } from "./models";

/**
 * Tool servers people connect for their agents (MCP over HTTP), the way you'd
 * connect treg.to to Claude Code: an address and a key. The board owner's
 * connections are theirs to give to the agents on their boards, each agent the
 * ones that fit its job (agents.skills). agent.ts turns a connection's tools
 * into the agent's own: ones that only look run on their own, the rest (that
 * change something, or cost money) wait for the team's OK as the board's
 * setting says, unless the owner trusts that connection.
 *
 * Keys and addresses with secrets in them are kept sealed (models.ts), and
 * opened only in the action that connects or runs an agent.
 */

const PROTOCOL = "2025-06-18";
/** Connections one person can have. */
const MAX_CONNECTIONS = 12;
/** Tools taken from one connection (the model reads every one, each time). */
export const MAX_TOOLS = 40;
/** A tool's input schema, as JSON, at most (bigger ones are left out). */
const MAX_SCHEMA = 12_000;

/* ---------------- the client ---------------- */

export class McpError extends Error {}
class SessionGone extends Error {}

/** A web address a connection may use: https, a public name (no IPs, no local names), no login in it. */
export function checkUrl(raw: string): URL {
  let u: URL;
  try {
    u = new URL(raw.trim());
  } catch {
    throw new McpError("That isn't a web address");
  }
  if (u.protocol !== "https:") throw new McpError("Use the server's https:// address");
  if (u.username || u.password) throw new McpError("Put the key in the key field, not in the address");
  const h = u.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (!h.includes(".") || h.includes(":") || /^[\d.]+$/.test(h) || /(^|\.)(localhost|local|internal|lan|home|corp)$/.test(h))
    throw new McpError("Use the server's public address (a name like treg.to)");
  u.hash = "";
  return u;
}

/** One conversation with a tool server (Streamable HTTP): opened once, then its tools listed or called. */
export class McpClient {
  private sid?: string;
  private proto = PROTOCOL;
  private opened = false;
  private id = 0;
  private url: URL;
  constructor(
    url: string,
    private headers: Record<string, string>,
  ) {
    this.url = checkUrl(url);
  }

  private async post(body: Record<string, unknown>, timeoutMs: number, hops = 0): Promise<unknown> {
    const res = await fetch(this.url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream",
        ...this.headers,
        ...(this.sid ? { "Mcp-Session-Id": this.sid } : {}),
        ...(this.opened ? { "MCP-Protocol-Version": this.proto } : {}),
      },
      body: JSON.stringify({ jsonrpc: "2.0", ...body }),
      signal: AbortSignal.timeout(timeoutMs),
      // Followed by hand, so a redirect can't lead somewhere a connection may not go.
      redirect: "manual",
    }).catch((e: unknown) => {
      throw new McpError((e as Error).name === "TimeoutError" ? "The server took too long to answer" : `Couldn't reach the server: ${(e as Error).message}`);
    });
    if (res.status >= 300 && res.status < 400 && res.headers.get("location") && hops < 2) {
      this.url = checkUrl(new URL(res.headers.get("location")!, this.url).toString());
      return this.post(body, timeoutMs, hops + 1);
    }
    this.sid = res.headers.get("mcp-session-id") ?? this.sid;
    if (res.status === 404 && this.sid && this.opened) throw new SessionGone();
    if (res.status === 401 || res.status === 403) throw new McpError(`The server didn't accept the key (${res.status})`);
    if (!res.ok) {
      const said = (await res.text().catch(() => "")).replace(/\s+/g, " ").trim().slice(0, 160);
      throw new McpError(`The server answered ${res.status}${said ? `: ${said}` : ""}`);
    }
    if (!("id" in body)) return null;

    const text = await res.text();
    const type = res.headers.get("content-type") ?? "";
    // Its answer: the JSON, or the message with our id among the events it streamed.
    const messages: { id?: unknown; result?: unknown; error?: { message?: string } }[] = [];
    if (type.includes("text/event-stream")) {
      for (const event of text.split(/\r?\n\r?\n/)) {
        const data = event
          .split(/\r?\n/)
          .filter((l) => l.startsWith("data:"))
          .map((l) => l.slice(5).trimStart())
          .join("\n");
        if (data) messages.push(...[JSON.parse(data)].flat());
      }
    } else messages.push(...[JSON.parse(text)].flat());
    const m = messages.find((x) => x?.id === body.id);
    if (!m) throw new McpError("The server's answer was empty");
    if (m.error) throw new McpError(String(m.error.message ?? "The server said no").slice(0, 400));
    return m.result;
  }

  private request(method: string, params: Record<string, unknown>, timeoutMs = 30_000) {
    return this.post({ id: ++this.id, method, params }, timeoutMs);
  }

  /** Says hello: what the server is, and how it says to use its tools. */
  async open(): Promise<{ name: string; instructions: string }> {
    this.sid = undefined;
    this.opened = false;
    const r = (await this.request("initialize", { protocolVersion: PROTOCOL, capabilities: {}, clientInfo: { name: "Pompi", version: "1.0.0" } })) as {
      protocolVersion?: string;
      serverInfo?: { name?: string; title?: string };
      instructions?: string;
    };
    this.proto = r?.protocolVersion ?? PROTOCOL;
    this.opened = true;
    await this.post({ method: "notifications/initialized" }, 15_000);
    return { name: String(r?.serverInfo?.title ?? r?.serverInfo?.name ?? ""), instructions: String(r?.instructions ?? "") };
  }

  private async again<T>(f: () => Promise<T>): Promise<T> {
    if (!this.opened) await this.open();
    try {
      return await f();
    } catch (e) {
      if (!(e instanceof SessionGone)) throw e;
      await this.open();
      return f();
    }
  }

  async tools() {
    return this.again(async () => {
      const out: { name: string; description?: string; inputSchema?: unknown; annotations?: { readOnlyHint?: boolean } }[] = [];
      let cursor: string | undefined;
      for (let page = 0; page < 10; page++) {
        const r = (await this.request("tools/list", cursor ? { cursor } : {})) as { tools?: typeof out; nextCursor?: string };
        out.push(...(r?.tools ?? []));
        cursor = r?.nextCursor;
        if (!cursor) break;
      }
      return out;
    });
  }

  async call(name: string, args: Record<string, unknown>) {
    return this.again(async () => (await this.request("tools/call", { name, arguments: args }, 180_000)) as CallResult);
  }
}

type CallResult = {
  content?: { type: string; text?: string; mimeType?: string; uri?: string; name?: string; resource?: { uri?: string; text?: string } }[];
  structuredContent?: unknown;
  isError?: boolean;
};

/** A tool's answer, as text for the model. */
export function resultText(r: CallResult): string {
  const parts = (r?.content ?? []).map((c) =>
    c.type === "text"
      ? (c.text ?? "")
      : c.type === "resource"
        ? (c.resource?.text ?? `(a file: ${c.resource?.uri ?? ""})`)
        : c.type === "resource_link"
          ? `${c.name ?? "A link"}: ${c.uri ?? ""}`
          : `(${c.type === "image" ? "an image" : c.type === "audio" ? "audio" : c.type}${c.mimeType ? `, ${c.mimeType}` : ""}, not shown)`,
  );
  if (!parts.join("").trim() && r?.structuredContent !== undefined) parts.push(JSON.stringify(r.structuredContent));
  return parts.join("\n").trim() || "(It answered with nothing.)";
}

/* ---------------- a connection's secrets ---------------- */

/** The header a key goes in: a bare key in Authorization is a bearer token. */
function authHeader(header: string | undefined, key: string): [string, string] {
  const name = header?.trim() || "Authorization";
  return [name, name.toLowerCase() === "authorization" && !/^(bearer|basic|token) /i.test(key) ? `Bearer ${key}` : key];
}

type Secret = { url: string; headers: Record<string, string> };

/** What a connection needs, sealed: its full address and its key's header. */
async function sealSecret(s: Secret) {
  return seal(JSON.stringify(s));
}

/** The connection's address and headers, for its action only. */
export async function openSecret(c: Pick<Doc<"connections">, "url" | "sealed">): Promise<Secret> {
  if (!c.sealed) return { url: c.url, headers: {} };
  const s = JSON.parse(await unseal(c.sealed)) as Secret;
  return { url: s.url || c.url, headers: s.headers ?? {} };
}

/** Its tools, as kept: what the model needs of each. */
function keep(tools: Awaited<ReturnType<McpClient["tools"]>>) {
  return tools
    .filter((t) => /^[\w.-]{1,64}$/.test(t.name))
    .map((t) => {
      const schema = JSON.stringify(t.inputSchema && typeof t.inputSchema === "object" ? t.inputSchema : { type: "object", properties: {} });
      return { name: t.name, description: String(t.description ?? "").slice(0, 1500), schema, readOnly: t.annotations?.readOnlyHint === true };
    })
    .filter((t) => t.schema.length <= MAX_SCHEMA)
    .slice(0, MAX_TOOLS);
}

const shown = (u: URL) => `${u.origin}${u.pathname}`;
const friendly = (e: unknown) => (e instanceof McpError || e instanceof ConvexError ? (e instanceof ConvexError ? String(e.data) : e.message) : "Couldn't connect to it");

/* ---------------- people connecting them ---------------- */

/** For the agent dialog: the board owner's connections (only the owner manages them, and sees their addresses). */
export const forBoard = query({
  args: { boardId: v.id("boards") },
  handler: async (ctx, { boardId }) => {
    const me = await requireMember(ctx, boardId);
    const isOwner = me.board.ownerId === me.userId;
    const rows = await ctx.db
      .query("connections")
      .withIndex("by_user", (q) => q.eq("userId", me.board.ownerId))
      .collect();
    return {
      isOwner,
      connections: rows.map((c) => ({
        _id: c._id,
        name: c.name,
        url: isOwner ? c.url : "",
        last4: isOwner ? (c.last4 ?? "") : "",
        ask: c.ask,
        error: c.error ?? "",
        tools: c.tools.map((t) => ({ name: t.name, readOnly: t.readOnly })),
      })),
    };
  },
});

export const add = action({
  args: { name: v.string(), url: v.string(), key: v.optional(v.string()), header: v.optional(v.string()) },
  handler: async (ctx, a): Promise<{ id: Id<"connections">; tools: number }> => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError("Not signed in");
    const name = a.name.trim().slice(0, 32);
    if (!name) throw new ConvexError("Give it a name");
    const key = a.key?.trim() ?? "";
    if (key && (key.length > 4000 || /[\r\n]/.test(key))) throw new ConvexError("That key doesn't look right");
    if (a.header?.trim() && !/^[A-Za-z0-9-]{1,64}$/.test(a.header.trim())) throw new ConvexError("The header name can only have letters, numbers and dashes");
    if (/^(host|cookie|content-length|content-type|accept|mcp-session-id|mcp-protocol-version)$/i.test(a.header?.trim() ?? "")) throw new ConvexError("Pompi sets that header itself");
    const count = await ctx.runQuery(internal.mcp.countOf, { userId: identity.subject });
    if (count >= MAX_CONNECTIONS) throw new ConvexError(`You can connect up to ${MAX_CONNECTIONS} tool servers`);

    let url: URL;
    try {
      url = checkUrl(a.url);
    } catch (e) {
      throw new ConvexError(friendly(e));
    }
    const headers = key ? Object.fromEntries([authHeader(a.header, key)]) : {};
    // Connect now, so a wrong address or key shows up here and not halfway through an agent's work.
    const client = new McpClient(url.toString(), headers);
    let hello, tools;
    try {
      hello = await client.open();
      tools = keep(await client.tools());
    } catch (e) {
      throw new ConvexError(friendly(e));
    }
    if (!tools.length) throw new ConvexError("It connected, but it has no tools Pompi can use");
    const secret = key || url.search ? await sealSecret({ url: url.toString(), headers }) : undefined;
    const id = await ctx.runMutation(internal.mcp.insert, {
      userId: identity.subject,
      name,
      url: shown(url),
      ...(a.header?.trim() && key ? { header: a.header.trim() } : {}),
      ...(secret ? { sealed: secret } : {}),
      ...(key ? { last4: key.slice(-4) } : {}),
      instructions: hello.instructions.slice(0, 4000),
      tools,
    });
    return { id, tools: tools.length };
  },
});

/** Connects again, for what it offers now (or to see why it fails). */
export const refresh = action({
  args: { connectionId: v.id("connections") },
  handler: async (ctx, { connectionId }): Promise<{ tools: number }> => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError("Not signed in");
    const c = await ctx.runQuery(internal.mcp.get, { connectionId });
    if (!c || c.userId !== identity.subject) throw new ConvexError("That connection is gone");
    const s = await openSecret(c);
    try {
      const client = new McpClient(s.url, s.headers);
      const hello = await client.open();
      const tools = keep(await client.tools());
      await ctx.runMutation(internal.mcp.patch, { connectionId, tools, instructions: hello.instructions.slice(0, 4000), error: "" });
      return { tools: tools.length };
    } catch (e) {
      await ctx.runMutation(internal.mcp.patch, { connectionId, error: friendly(e) });
      throw new ConvexError(friendly(e));
    }
  },
});

/** Whether its actions that change something (or cost money) wait for the team's OK. */
export const setAsk = mutation({
  args: { connectionId: v.id("connections"), ask: v.boolean() },
  handler: async (ctx, { connectionId, ask }) => {
    const me = await requireUser(ctx);
    const c = await ctx.db.get(connectionId);
    if (!c || c.userId !== me.userId) throw new ConvexError("That connection is gone");
    await ctx.db.patch(connectionId, { ask, updatedAt: Date.now() });
  },
});

export const remove = mutation({
  args: { connectionId: v.id("connections") },
  handler: async (ctx, { connectionId }) => {
    const me = await requireUser(ctx);
    const c = await ctx.db.get(connectionId);
    if (!c || c.userId !== me.userId) return;
    await ctx.db.delete(connectionId);
  },
});

/* ---------------- internal ---------------- */

const toolV = v.array(v.object({ name: v.string(), description: v.string(), schema: v.string(), readOnly: v.boolean() }));

export const countOf = internalQuery({
  args: { userId: v.string() },
  handler: async (ctx, { userId }) =>
    (
      await ctx.db
        .query("connections")
        .withIndex("by_user", (q) => q.eq("userId", userId))
        .collect()
    ).length,
});

export const get = internalQuery({
  args: { connectionId: v.id("connections") },
  handler: (ctx, { connectionId }) => ctx.db.get(connectionId),
});

export const insert = internalMutation({
  args: { userId: v.string(), name: v.string(), url: v.string(), header: v.optional(v.string()), sealed: v.optional(v.string()), last4: v.optional(v.string()), instructions: v.string(), tools: toolV },
  handler: (ctx, a) => ctx.db.insert("connections", { ...a, ask: true, updatedAt: Date.now() }),
});

export const patch = internalMutation({
  args: { connectionId: v.id("connections"), tools: v.optional(toolV), instructions: v.optional(v.string()), error: v.string() },
  handler: async (ctx, { connectionId, error, ...rest }) => {
    if (!(await ctx.db.get(connectionId))) return;
    await ctx.db.patch(connectionId, { ...rest, error: error || undefined, updatedAt: Date.now() });
  },
});

/** For an agent's run: the connections it was given that its board's owner still has (sealed). */
export const forAgent = internalQuery({
  args: { agentId: v.id("agents") },
  handler: async (ctx, { agentId }) => {
    const agent = await ctx.db.get(agentId);
    const board = agent ? await ctx.db.get(agent.boardId) : null;
    if (!agent?.skills?.length || !board) return [];
    const mine = await ctx.db
      .query("connections")
      .withIndex("by_user", (q) => q.eq("userId", board.ownerId))
      .collect();
    return mine.filter((c) => agent.skills!.includes(c._id) && c.tools.length);
  },
});
