/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as agent from "../agent.js";
import type * as agentmail from "../agentmail.js";
import type * as agents from "../agents.js";
import type * as ai from "../ai.js";
import type * as analytics from "../analytics.js";
import type * as billing from "../billing.js";
import type * as boards from "../boards.js";
import type * as brain from "../brain.js";
import type * as browser from "../browser.js";
import type * as composio from "../composio.js";
import type * as computer from "../computer.js";
import type * as computerUse from "../computerUse.js";
import type * as config from "../config.js";
import type * as crons from "../crons.js";
import type * as email from "../email.js";
import type * as feed from "../feed.js";
import type * as files from "../files.js";
import type * as http from "../http.js";
import type * as items from "../items.js";
import type * as lib from "../lib.js";
import type * as links from "../links.js";
import type * as mcp from "../mcp.js";
import type * as memory from "../memory.js";
import type * as models from "../models.js";
import type * as orgo from "../orgo.js";
import type * as outbox from "../outbox.js";
import type * as plans from "../plans.js";
import type * as presence from "../presence.js";
import type * as prompts from "../prompts.js";
import type * as routines from "../routines.js";
import type * as templates from "../templates.js";
import type * as tidy from "../tidy.js";
import type * as toolUse from "../toolUse.js";
import type * as users from "../users.js";
import type * as voice from "../voice.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  agent: typeof agent;
  agentmail: typeof agentmail;
  agents: typeof agents;
  ai: typeof ai;
  analytics: typeof analytics;
  billing: typeof billing;
  boards: typeof boards;
  brain: typeof brain;
  browser: typeof browser;
  composio: typeof composio;
  computer: typeof computer;
  computerUse: typeof computerUse;
  config: typeof config;
  crons: typeof crons;
  email: typeof email;
  feed: typeof feed;
  files: typeof files;
  http: typeof http;
  items: typeof items;
  lib: typeof lib;
  links: typeof links;
  mcp: typeof mcp;
  memory: typeof memory;
  models: typeof models;
  orgo: typeof orgo;
  outbox: typeof outbox;
  plans: typeof plans;
  presence: typeof presence;
  prompts: typeof prompts;
  routines: typeof routines;
  templates: typeof templates;
  tidy: typeof tidy;
  toolUse: typeof toolUse;
  users: typeof users;
  voice: typeof voice;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {
  betterAuth: import("../betterAuth/_generated/component.js").ComponentApi<"betterAuth">;
};
