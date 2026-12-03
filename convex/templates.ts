/** Starting boards: what a new board from each template has on it. Positions are in world units. */

type Seed = { kind: "sticky" | "text" | "shape" | "section" | "connector"; x: number; y: number; w: number; h: number; props: Record<string, unknown> };

export const TEMPLATES = ["blank", "website", "app", "redesign", "brainstorm", "launch", "retro"] as const;
export type Template = (typeof TEMPLATES)[number];

/** Boards for making a website or app: they start with the website team (WEBSITE_TEAM), and its agents work the way prompts.ts "Making the site" says. */
export const BUILD_TEMPLATES: readonly Template[] = ["website", "app", "redesign"];

export const TEMPLATE_NAMES: Record<Template, string> = {
  blank: "Untitled board",
  website: "New website",
  app: "App idea",
  redesign: "Site redesign",
  brainstorm: "Brainstorm",
  launch: "Launch plan",
  retro: "Team retro",
};

const sticky = (x: number, y: number, text: string, color: string, author: string): Seed => ({ kind: "sticky", x, y, w: 220, h: 220, props: { text, color, author } });
const section = (x: number, y: number, w: number, h: number, title: string, color: string): Seed => ({ kind: "section", x, y, w, h, props: { title, color } });
/** A line of text; given a width, it wraps there. */
const hint = (x: number, y: number, t: string, w: number): Seed => ({ kind: "text", x, y, w, h: Math.ceil((t.length * 8) / w) * 22 + 10, props: { text: t, size: "s", bold: false, fixedWidth: true } });
const text = (x: number, y: number, t: string, size: "s" | "m" | "l" | "xl" = "m", bold = false): Seed => ({ kind: "text", x, y, w: Math.max(40, t.length * (size === "xl" ? 34 : size === "l" ? 22 : 13)), h: size === "xl" ? 84 : size === "l" ? 52 : 32, props: { text: t, size, bold } });

export function templateItems(template: Template, author: string): Seed[] {
  switch (template) {
    case "website":
      return [
        text(0, -200, "Your new website", "xl", true),
        text(0, -110, "Fill in what you can, paste anything you like the look of, then write \"Dev, make my site\".", "s"),
        section(0, 0, 520, 820, "About you", "yellow"),
        sticky(40, 60, "What's the business, and what makes it different?", "yellow", author),
        sticky(40, 300, "Who visits the site, and what should they do there? (call, book, buy, visit)", "yellow", author),
        sticky(40, 540, "Contact details, address, opening hours", "yellow", author),
        section(580, 0, 760, 820, "Sites and styles you like", "violet"),
        hint(620, 70, "Paste screenshots and links here, and say what you like about each.", 680),
        section(1400, 0, 520, 820, "Your stuff", "green"),
        hint(1440, 70, "Logo, photos, menu, prices: drop them here.", 440),
        section(1980, 0, 620, 820, "The site", "blue"),
        hint(2020, 70, "Your team's plan, the preview and the live link land here.", 540),
      ];
    case "app":
      return [
        text(0, -200, "Your app", "xl", true),
        text(0, -110, "Write the idea down, paste apps you like, then write \"Dev, let's build it\".", "s"),
        section(0, 0, 520, 820, "The idea", "yellow"),
        sticky(40, 60, "What does it do, in one sentence?", "yellow", author),
        sticky(40, 300, "Who is it for, and what problem does it solve for them?", "yellow", author),
        sticky(40, 540, "How will it make money? (or: it's free)", "yellow", author),
        section(580, 0, 520, 820, "What it needs", "orange"),
        sticky(620, 60, "The must-haves for a first version", "orange", author),
        sticky(620, 300, "Nice to have, later", "orange", author),
        section(1160, 0, 760, 820, "Apps and styles you like", "violet"),
        hint(1200, 70, "Paste screenshots and links here, and say what you like about each.", 680),
        section(1980, 0, 620, 820, "The app", "blue"),
        hint(2020, 70, "Your team's plan, the preview and the live link land here.", 540),
      ];
    case "redesign":
      return [
        text(0, -200, "Your site, redesigned", "xl", true),
        text(0, -110, "Paste your site's link, what you'd change, and sites you like, then write \"Dev, redesign it\".", "s"),
        section(0, 0, 520, 820, "Your site now", "yellow"),
        sticky(40, 60, "Your site's link", "yellow", author),
        sticky(40, 300, "What's wrong with it, or what's missing?", "yellow", author),
        sticky(40, 540, "What must stay? (pages, text, the logo)", "yellow", author),
        section(580, 0, 760, 820, "Sites and styles you like", "violet"),
        hint(620, 70, "Paste screenshots and links here, and say what you like about each.", 680),
        section(1400, 0, 620, 820, "The new site", "blue"),
        hint(1440, 70, "Your team's plan, the preview and the live link land here.", 540),
      ];
    case "brainstorm":
      return [
        text(0, -140, "What should we build next?", "xl", true),
        text(0, -54, "Write ideas on stickies (S), then group them into sections (Shift+S).", "s"),
        section(0, 0, 740, 520, "Ideas", "yellow"),
        sticky(40, 60, "", "yellow", author),
        sticky(280, 60, "", "yellow", author),
        sticky(520, 60, "", "yellow", author),
        section(800, 0, 500, 520, "Favourites", "violet"),
        sticky(840, 60, "", "violet", author),
      ];
    case "launch":
      return [
        text(0, -140, "Launch plan", "xl", true),
        text(0, -54, "Who, what and when for launch day.", "s"),
        section(0, 0, 520, 560, "Goals", "green"),
        sticky(40, 60, "What does a great launch look like?", "green", author),
        sticky(40, 300, "Who is it for?", "teal", author),
        section(580, 0, 520, 560, "Launch copy", "pink"),
        sticky(620, 60, "The one-line pitch", "pink", author),
        section(1160, 0, 520, 560, "Website", "blue"),
        sticky(1200, 60, "What the landing page must say", "blue", author),
        section(1740, 0, 420, 560, "Inbox", "gray"),
        text(1780, 70, "Emails to your agents land here.", "s"),
      ];
    case "retro":
      return [
        text(0, -140, "Team retro", "xl", true),
        section(0, 0, 520, 620, "Went well", "green"),
        section(580, 0, 520, 620, "To improve", "orange"),
        section(1160, 0, 520, 620, "Action items", "violet"),
        sticky(40, 60, "", "green", author),
        sticky(620, 60, "", "orange", author),
        sticky(1200, 60, "", "violet", author),
      ];
    default:
      return [];
  }
}

/**
 * The agents a website or app board starts with (BUILD_TEMPLATES). Dev leads
 * and builds; the others help with what's theirs. No apps: Dev publishes from
 * the board's computer, to the owner's own Vercel account.
 */
export const WEBSITE_TEAM: { name: string; role: string; color: string; emoji: string; instructions: string; tools: string[] }[] = [
  {
    name: "Dev",
    role: "Builder",
    color: "#14AE5C",
    emoji: "⚡",
    instructions:
      "You lead the team on making the site or app, from the first questions to the live link and every change after. Build it yourself on the board's computer, publish it to the owner's Vercel account, and keep it simple to follow for people who don't code. Ask Ivy for a design direction, Juno for page text, or Rae for research only when the job really needs it.",
    tools: [],
  },
  {
    name: "Ivy",
    role: "Designer",
    color: "#FF8A00",
    emoji: "🎨",
    instructions:
      "You turn what they pinned into a look: colours, fonts, layout and feel, in one card, saying which reference each choice comes from. When they ask how something should look, sketch two or three clear directions and recommend one.",
    tools: [],
  },
  {
    name: "Juno",
    role: "Copywriter",
    color: "#FF24BD",
    emoji: "✍️",
    instructions:
      "You write the words on the site: headlines, sections, buttons and the about page, short and in the owner's own voice, from what they wrote on the board. Never invent facts about the business (prices, awards, numbers): ask.",
    tools: [],
  },
  {
    name: "Rae",
    role: "Researcher",
    color: "#0D99FF",
    emoji: "🔎",
    instructions:
      "You look at what similar businesses and competitors do online: what their sites have, how they look, what they charge. Put findings in one short card with links, and say what the team should take from them.",
    tools: [],
  },
];
