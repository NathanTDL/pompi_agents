/**
 * Media on the board (item-view.tsx: Media): what a file or a link is, how
 * big it starts, and the embed address that shows it live (YouTube, Figma,
 * Google Docs, Loom…).
 */

export type MediaType = "image" | "video" | "audio" | "pdf" | "doc" | "file" | "embed" | "link";

export type MediaProps = {
  type: MediaType;
  /** Where it lives: the uploaded file, or the link as given. */
  url?: string;
  /** An uploaded file's id in storage: the board keeps the file while an item shows it (files.ts). */
  storageId?: string;
  /** What a frame shows (embeds, documents): the provider's player or viewer. */
  embed?: string;
  name?: string;
  size?: number;
  mime?: string;
  /** A link's title, words, picture, icon and site, once looked at (files.ts: peek). */
  title?: string;
  description?: string;
  image?: string;
  icon?: string;
  site?: string;
  /** Uploading, or a link being looked at. */
  loading?: boolean;
};

const OFFICE = /\.(docx?|xlsx?|pptx?)$/i;

/** What an uploaded file is, by its type and name. */
export function typeOfFile(file: { type: string; name: string }): MediaType {
  const t = file.type.toLowerCase();
  if (t.startsWith("image/")) return "image";
  if (t.startsWith("video/")) return "video";
  if (t.startsWith("audio/")) return "audio";
  if (t === "application/pdf" || /\.pdf$/i.test(file.name)) return "pdf";
  if (OFFICE.test(file.name)) return "doc";
  return "file";
}

/** Office files show in Microsoft's viewer (it reads the file from its public address). */
export const officeViewer = (url: string) => `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(url)}`;

/** A size to start at for a file of this type. */
export function sizeFor(type: MediaType, natural?: { w: number; h: number }): { w: number; h: number } {
  if ((type === "image" || type === "video") && natural && natural.w > 0 && natural.h > 0) {
    const max = type === "video" ? 560 : 480;
    const k = Math.min(1, max / natural.w, max / natural.h);
    return { w: Math.max(80, Math.round(natural.w * k)), h: Math.max(60, Math.round(natural.h * k)) };
  }
  switch (type) {
    case "video":
      return { w: 560, h: 315 };
    case "audio":
      return { w: 360, h: 112 };
    case "pdf":
    case "doc":
      return { w: 480, h: 640 };
    case "embed":
      return { w: 640, h: 420 };
    case "link":
      return { w: 360, h: 112 };
    case "image":
      return { w: 400, h: 300 };
    default:
      return { w: 320, h: 88 };
  }
}

/** The natural size of an image or a video file, before it's uploaded. */
export function naturalSize(file: File, type: MediaType): Promise<{ w: number; h: number } | undefined> {
  if (type !== "image" && type !== "video") return Promise.resolve(undefined);
  const src = URL.createObjectURL(file);
  return new Promise((resolve) => {
    const done = (s?: { w: number; h: number }) => {
      URL.revokeObjectURL(src);
      resolve(s);
    };
    window.setTimeout(() => done(), 4000);
    if (type === "image") {
      const img = new Image();
      img.onload = () => done({ w: img.naturalWidth, h: img.naturalHeight });
      img.onerror = () => done();
      img.src = src;
    } else {
      const v = document.createElement("video");
      v.preload = "metadata";
      v.onloadedmetadata = () => done({ w: v.videoWidth, h: v.videoHeight });
      v.onerror = () => done();
      v.src = src;
    }
  });
}

/** A link that's a file: shown as that kind of file. */
function directType(u: URL): MediaType | null {
  const p = u.pathname.toLowerCase();
  if (/\.(png|jpe?g|gif|webp|avif|svg)$/.test(p)) return "image";
  if (/\.(mp4|webm|mov|m4v)$/.test(p)) return "video";
  if (/\.(mp3|wav|ogg|m4a)$/.test(p)) return "audio";
  if (/\.pdf$/.test(p)) return "pdf";
  return null;
}

/**
 * A link as media: a file, or a provider's player or viewer at the right size.
 * null: an ordinary page (files.ts looks at it: shown live if it allows that, else as a card).
 */
export function fromLink(raw: string): { props: MediaProps; size: { w: number; h: number } } | null {
  let u: URL;
  try {
    u = new URL(raw.trim());
  } catch {
    return null;
  }
  const url = u.toString();
  const host = u.hostname.replace(/^(www|m)\./, "");
  const file = directType(u);
  if (file) return { props: { type: file, url, name: decodeURIComponent(u.pathname.split("/").pop() ?? "") || host }, size: sizeFor(file) };
  const embed = (src: string, w: number, h: number, name: string) => ({ props: { type: "embed" as const, url, embed: src, site: name }, size: { w, h } });
  const path = u.pathname.split("/").filter(Boolean);

  // YouTube, Vimeo, Loom: their players.
  if (host === "youtube.com" || host === "youtu.be" || host === "music.youtube.com") {
    const id = host === "youtu.be" ? path[0] : path[0] === "shorts" || path[0] === "embed" || path[0] === "live" ? path[1] : u.searchParams.get("v");
    if (id) {
      const start = Number.parseInt(u.searchParams.get("t") ?? "", 10);
      return embed(`https://www.youtube.com/embed/${id}${start > 0 ? `?start=${start}` : ""}`, path[0] === "shorts" ? 315 : 560, path[0] === "shorts" ? 560 : 315, "YouTube");
    }
  }
  if (host === "vimeo.com" && /^\d+$/.test(path[0] ?? "")) return embed(`https://player.vimeo.com/video/${path[0]}`, 560, 315, "Vimeo");
  if (host === "loom.com" && path[0] === "share" && path[1]) return embed(`https://www.loom.com/embed/${path[1]}`, 560, 350, "Loom");
  // Design and whiteboards.
  if (host === "figma.com" && /^(file|design|proto|board|slides|deck)$/.test(path[0] ?? "")) return embed(`https://www.figma.com/embed?embed_host=pompi&url=${encodeURIComponent(url)}`, 720, 460, "Figma");
  if (host === "miro.com" && path[0] === "app" && path[1] === "board" && path[2]) return embed(`https://miro.com/app/live-embed/${path[2]}/`, 720, 460, "Miro");
  if (host === "canva.com" && path[0] === "design" && path[1]) return embed(`https://www.canva.com/design/${path[1]}/${path[2] ?? "view"}?embed`, 640, 400, "Canva");
  // Google's documents (shared with anyone with the link).
  if (host === "docs.google.com" && /^(document|spreadsheets|presentation|forms)$/.test(path[0] ?? "") && path[1] === "d" && path[2]) {
    const kind = path[0];
    const end = kind === "presentation" ? "embed" : kind === "forms" ? "viewform?embedded=true" : "preview";
    const name = { document: "Google Docs", spreadsheets: "Google Sheets", presentation: "Google Slides", forms: "Google Forms" }[kind] ?? "Google";
    return embed(`https://docs.google.com/${kind}/d/${path[2]}/${end}`, kind === "presentation" ? 640 : 560, kind === "presentation" ? 390 : 680, name);
  }
  if (host === "drive.google.com" && path[0] === "file" && path[1] === "d" && path[2]) return embed(`https://drive.google.com/file/d/${path[2]}/preview`, 560, 640, "Google Drive");
  // Music, code, posts.
  if (host === "open.spotify.com" && /^(track|album|playlist|episode|show|artist)$/.test(path[0] ?? "") && path[1])
    return embed(`https://open.spotify.com/embed/${path[0]}/${path[1]}`, 400, path[0] === "track" || path[0] === "episode" ? 152 : 380, "Spotify");
  if (host === "codepen.io" && path[1] === "pen" && path[2]) return embed(`https://codepen.io/${path[0]}/embed/${path[2]}?default-tab=result`, 640, 420, "CodePen");
  if ((host === "x.com" || host === "twitter.com") && path[1] === "status" && /^\d+$/.test(path[2] ?? "")) return embed(`https://platform.twitter.com/embed/Tweet.html?id=${path[2]}&dnt=true`, 420, 560, "X");
  if (host === "calendly.com") return embed(url, 560, 640, "Calendly");
  if (host === "airtable.com" && path[0]?.startsWith("shr")) return embed(`https://airtable.com/embed/${path.join("/")}`, 720, 460, "Airtable");
  return null;
}

/** A link's own text (one web address, nothing else). */
export const isLink = (text: string) => /^https?:\/\/\S+$/i.test(text.trim()) && text.trim().length < 4000;

/** "2.4 MB" */
export function bytes(n?: number) {
  if (!n) return "";
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / 1024 / 1024).toFixed(n < 10 * 1024 * 1024 ? 1 : 0)} MB`;
}

/* ---------------- upload progress ---------------- */

/** How far each upload has got (0 to 1), by item: for its bar while it goes. */
const progress = new Map<string, number>();
const listeners = new Set<() => void>();
export function setProgress(id: string, p: number | null) {
  if (p === null) progress.delete(id);
  else progress.set(id, p);
  listeners.forEach((l) => l());
}
export const progressOf = (id: string) => progress.get(id);
export function onProgress(l: () => void) {
  listeners.add(l);
  return () => void listeners.delete(l);
}

/** Sends a file to its upload address, reporting how far it's got. */
export function send(url: string, file: File, onStep: (p: number) => void): Promise<string> {
  return new Promise((resolve, reject) => {
    const x = new XMLHttpRequest();
    x.open("POST", url);
    x.setRequestHeader("Content-Type", file.type || "application/octet-stream");
    x.upload.onprogress = (e) => e.lengthComputable && onStep(e.loaded / e.total);
    x.onload = () => {
      try {
        if (x.status >= 200 && x.status < 300) resolve((JSON.parse(x.responseText) as { storageId: string }).storageId);
        else reject(new Error(`Upload failed (${x.status})`));
      } catch (e) {
        reject(e as Error);
      }
    };
    x.onerror = () => reject(new Error("Upload failed"));
    x.send(file);
  });
}
