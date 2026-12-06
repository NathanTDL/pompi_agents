import { Lock } from "lucide-react";

/** Example sites, drawn small: what a team on a board can make for you. */
const SITES = [
  { kind: "Café", url: "kaffa-house.vercel.app", Site: Cafe },
  { kind: "Salon", url: "lumen-hair.vercel.app", Site: Salon },
  { kind: "Shop", url: "ama-ceramics.vercel.app", Site: Shop },
  { kind: "Photographer", url: "yared-photo.vercel.app", Site: Photo },
  { kind: "Gym", url: "peak-club.vercel.app", Site: Gym },
  { kind: "Consultant", url: "selam-advisory.vercel.app", Site: Advisor },
];

export function Showcase() {
  return (
    <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {SITES.map(({ kind, url, Site }) => (
        <figure key={url} className="group">
          <div className="overflow-hidden rounded-2xl bg-white shadow-[0_24px_50px_-30px_rgba(22,21,26,0.55)] ring-1 ring-black/[0.07] transition-transform duration-300 group-hover:-translate-y-1">
            <div className="flex items-center gap-1.5 border-b border-black/[0.06] bg-[#FAFAFC] px-3 py-2">
              <span className="size-2 rounded-full bg-[#FF5F57]" />
              <span className="size-2 rounded-full bg-[#FEBC2E]" />
              <span className="size-2 rounded-full bg-[#28C840]" />
              <span className="ml-2 flex flex-1 items-center gap-1 truncate rounded-md bg-white px-2 py-0.5 text-[11px] text-muted ring-1 ring-black/[0.05]">
                <Lock className="size-2.5" /> {url}
              </span>
            </div>
            <div className="h-[230px] overflow-hidden">
              <Site />
            </div>
          </div>
          <figcaption className="mt-3 px-1 text-[14px] font-semibold">{kind}</figcaption>
        </figure>
      ))}
    </div>
  );
}

const bar = "h-1.5 rounded-full";

function Cafe() {
  return (
    <div className="h-full bg-[#F4E9DA]">
      <div className="h-[130px] bg-gradient-to-br from-[#6B4129] via-[#3B2416] to-[#20130B] px-5 pt-5">
        <p className="font-serif text-[24px] leading-none font-bold text-[#F4E9DA]">Kaffa House</p>
        <p className="mt-1.5 text-[11px] text-[#F4E9DA]/70">Roasted here. Poured with ceremony.</p>
        <span className="mt-3 inline-block rounded-full bg-[#C8813A] px-3 py-1 text-[10px] font-semibold text-white">See the menu</span>
      </div>
      <div className="flex gap-2 px-5 py-3">
        {["#C8813A", "#7A8B5C", "#E2C9A6"].map((c) => (
          <div key={c} className="h-12 flex-1 rounded-md" style={{ background: c }} />
        ))}
      </div>
      <p className="px-5 text-[10.5px] font-semibold text-[#3B2416]">Open daily 7am–9pm · Bole Road</p>
    </div>
  );
}

function Salon() {
  return (
    <div className="grid h-full grid-cols-[1.1fr_1fr] bg-[#FBEFEF]">
      <div className="flex flex-col justify-center px-5">
        <p className="text-[10px] font-semibold tracking-[0.2em] text-[#B5657A] uppercase">Lumen</p>
        <p className="mt-2 font-serif text-[22px] leading-[1.05] text-[#3A2530] italic">Hair that feels like you.</p>
        <span className="mt-4 w-fit rounded-full bg-[#3A2530] px-3 py-1.5 text-[10px] font-semibold text-white">Book a chair</span>
        <div className="mt-4 space-y-1.5">
          <div className={`${bar} w-4/5 bg-[#3A2530]/15`} />
          <div className={`${bar} w-3/5 bg-[#3A2530]/10`} />
        </div>
      </div>
      <div className="m-3 rounded-[60px_60px_12px_12px] bg-gradient-to-b from-[#E9B8C2] to-[#C98A99]" />
    </div>
  );
}

function Shop() {
  const items = [
    ["#C46A42", "Bowl", "$28"],
    ["#E3CDB0", "Vase", "$46"],
    ["#8C9A7A", "Mug", "$18"],
  ];
  return (
    <div className="h-full bg-[#FBF7F1] px-5 pt-4">
      <div className="flex items-center justify-between">
        <p className="text-[14px] font-bold tracking-[-0.02em] text-[#3D2A1E]">ama ceramics</p>
        <span className="rounded-full bg-[#3D2A1E] px-2.5 py-1 text-[9.5px] font-semibold text-white">Cart · 1</span>
      </div>
      <p className="mt-3 text-[20px] leading-tight font-bold tracking-[-0.03em] text-[#3D2A1E]">Made by hand, in small batches.</p>
      <div className="mt-3 grid grid-cols-3 gap-2.5">
        {items.map(([c, n, p]) => (
          <div key={n}>
            <div className="flex h-[78px] items-end justify-center rounded-lg bg-white ring-1 ring-black/[0.05]">
              <div className="mb-2 h-10 w-10 rounded-[40%_40%_45%_45%]" style={{ background: c }} />
            </div>
            <p className="mt-1 flex justify-between text-[10px] font-semibold text-[#3D2A1E]">
              {n} <span className="text-[#3D2A1E]/60">{p}</span>
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

function Photo() {
  return (
    <div className="h-full bg-[#111] p-3">
      <div className="flex items-center justify-between px-1">
        <p className="text-[11px] font-semibold tracking-[0.18em] text-white uppercase">Yared</p>
        <p className="text-[9.5px] text-white/50">Work · About · Contact</p>
      </div>
      <div className="mt-2.5 grid h-[180px] grid-cols-3 grid-rows-2 gap-1.5">
        <div className="col-span-2 row-span-2 rounded bg-gradient-to-br from-[#E8A35C] via-[#B0533C] to-[#3A1E2E]" />
        <div className="rounded bg-gradient-to-br from-[#5A7D9A] to-[#1F2E3D]" />
        <div className="rounded bg-gradient-to-br from-[#D9D2C3] to-[#8A8170]" />
      </div>
    </div>
  );
}

function Gym() {
  const rows = [
    ["Mon", "Strength", "6:30"],
    ["Wed", "Box", "18:00"],
    ["Sat", "Run club", "8:00"],
  ];
  return (
    <div className="h-full bg-[#0E0F0C] px-5 pt-5">
      <p className="text-[26px] leading-[0.95] font-black tracking-[-0.04em] text-white uppercase">
        Peak <span className="text-[#C6F432]">Club</span>
      </p>
      <p className="mt-1.5 text-[10.5px] text-white/55">First class free. No contracts.</p>
      <div className="mt-3.5 space-y-1.5">
        {rows.map(([d, c, t]) => (
          <div key={d} className="flex items-center rounded-md bg-white/[0.06] px-2.5 py-1.5 text-[10.5px] text-white">
            <span className="w-9 font-semibold text-[#C6F432]">{d}</span>
            <span className="flex-1">{c}</span>
            <span className="text-white/50">{t}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function Advisor() {
  return (
    <div className="h-full bg-white">
      <div className="flex items-center justify-between border-b border-black/[0.06] px-5 py-2.5">
        <p className="font-serif text-[13px] font-bold text-[#13294B]">Selam Advisory</p>
        <span className="rounded-md bg-[#13294B] px-2.5 py-1 text-[9.5px] font-semibold text-white">Book a call</span>
      </div>
      <div className="px-5 pt-4">
        <p className="font-serif text-[21px] leading-[1.1] text-[#13294B]">Clear numbers for growing businesses.</p>
        <div className="mt-4 grid grid-cols-3 gap-2">
          {["Tax", "Payroll", "Planning"].map((s) => (
            <div key={s} className="rounded-lg bg-[#EEF2F8] px-2 py-2.5">
              <div className="size-4 rounded bg-[#13294B]/80" />
              <p className="mt-2 text-[10px] font-semibold text-[#13294B]">{s}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
