"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Button } from "./button";
import { focusRing } from "./focus";
import { TextField } from "./forms";
import { PlainFlower, flower, petals } from "./flowers";
import { LevelBar } from "./progress";

const link = `inline-flex min-h-11 items-center rounded-sm font-semibold text-link underline ${focusRing}`;

export type AppHeaderProps = { name: string; level: number; xp: number; needed: number; profileHref: string; logoutHref: string };

export function AppHeader({ name, level, xp, needed, profileHref, logoutHref }: AppHeaderProps) {
  return (
    <header className="flex items-center gap-3.5 text-ink wide:gap-6">
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <PlainFlower />
        <span className="font-display text-logo">Lilac</span>
        <Link href={profileHref} aria-label={`Hi, ${name}, open your profile`} className={`${link} ml-1 min-w-0 wide:ml-3`}><span className="truncate">Hi, {name}</span></Link>
      </div>
      <LevelBar level={level} xp={xp} needed={needed} />
      {/* Not a Link: Next.js opens those early, which would log the person out. */}
      <a href={logoutHref} className={`${link} shrink-0 text-small`}>Log out</a>
    </header>
  );
}

const colors = ["fill-stage-hard", "fill-stage-tricky", "fill-stage-good", "fill-stage-easy"];

export type ProfileCardProps = { name: string; email: string; onSave: (name: string) => void };

export function ProfileCard({ name, email, onSave }: ProfileCardProps) {
  const [draft, setDraft] = useState<string | null>(null);
  const [note, setNote] = useState("");
  // After an edit, "Edit name" gets the focus back.
  const [edited, setEdited] = useState(false);
  const stop = () => { setDraft(null); setNote(""); };
  function save(event: FormEvent) {
    event.preventDefault();
    const next = (draft ?? "").trim();
    if (!next) return setNote("Enter a name first.");
    onSave(next);
    setDraft(null);
    setNote("Name saved");
  }
  return (
    <section aria-label="Your details" data-ground="dark" className="flex w-full flex-col items-center gap-5 rounded-3xl bg-deep px-5 pt-7 pb-4 text-center text-on-deep wide:max-w-[380px] wide:px-8 wide:pt-10 wide:pb-6">
      <svg viewBox="-19 -19 38 38" aria-hidden="true" className="size-37 wide:size-50">
        {petals.map((d, i) => <path key={d} d={d} className={colors[i]} />)}
        <circle r="5.5" className="fill-eye" />
        <text y="2.3" textAnchor="middle" className="fill-ink font-display text-[6.5px] font-extrabold">{Array.from(name)[0]?.toUpperCase()}</text>
      </svg>
      {draft === null ? (
        <>
          <div className="w-full">
            <h1 className="font-display text-title-name text-balance wrap-anywhere">{name}</h1>
            <p className="wrap-anywhere text-on-deep-muted">{email}</p>
          </div>
          <Button kind="outline-on-dark" autoFocus={edited} onClick={() => { setDraft(name); setNote(""); setEdited(true); }}>Edit name</Button>
        </>
      ) : (
        <form onSubmit={save} onKeyDown={(e) => e.key === "Escape" && stop()} className="flex w-full max-w-80 flex-col gap-3.5 text-left">
          <TextField label="Name" large autoFocus autoComplete="name" maxLength={40} value={draft} onChange={(e) => { setDraft(e.target.value); setNote(""); }} />
          <div className="grid grid-cols-2 gap-2.5">
            <Button type="submit" size="md">Save</Button>
            <Button kind="outline-on-dark" onClick={stop}>Cancel</Button>
          </div>
        </form>
      )}
      <p role="status" className="min-h-6 font-semibold text-on-deep-muted">{note}</p>
    </section>
  );
}

const outer = ["fill-accent", "fill-action", "fill-deck-berry", "fill-accent", "fill-stage-hard"];
const middle = ["fill-stage-good", "fill-stage-hard", "fill-accent", "fill-surface", "fill-action"];
const inner = ["fill-surface", "fill-stage-good", "fill-stage-tricky", "fill-stage-easy"];

export type BloomProps = {
  deck: string;
  /** The message, such as "Look what you grew today". */
  title: string;
  /** The line under it. */
  children?: React.ReactNode;
  resultsHref: string;
  /** Its height. It fills the screen unless you say otherwise. */
  className?: string;
};

export function Bloom({ deck, title, children, resultsHref, className = "min-h-dvh" }: BloomProps) {
  const page = useRef<HTMLElement>(null);
  const text = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0, t: 0 });
  useEffect(() => {
    if (!page.current || !text.current) return;
    const fit = () => setBox({ w: page.current!.clientWidth, h: page.current!.clientHeight, t: text.current!.offsetHeight });
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(page.current);
    watch.observe(text.current);
    return () => watch.disconnect();
  }, []);

  const florets = useMemo(() => {
    const { w, h, t } = box;
    if (!w) return [];
    const random = (n: number) => { const v = Math.sin((n + 1) * 91.7) * 43758.5; return v - Math.floor(v); };
    const phone = w < 760;
    const step = phone ? 34 : 42;
    const clearX = phone ? w / 2 + 70 : 410;
    const clearY = (t / 2) * 1.12 + 40;
    const out: { move: string; color: string; wait: number }[] = [];
    let k = 0;
    for (let y = -10, r = 0; y <= h + 20; y += step * 0.88, r++) {
      for (let x = r % 2 ? 0 : -step / 2; x <= w + step; x += step) {
        k++;
        const px = x + (random(k) - 0.5) * step * 0.5;
        const py = y + (random(k + 400) - 0.5) * step * 0.5;
        // How far outside the words this one is: 1 is their edge.
        const far = (Math.abs((px - w / 2) / clearX) ** 4 + Math.abs((py - h / 2) / clearY) ** 4) ** 0.25;
        if (far < 1) continue;
        const edge = Math.min(1, (far - 1) / 0.45);
        if (random(k + 800) > 0.3 + edge * 0.8) continue;
        const set = edge > 0.75 ? outer : edge > 0.3 ? middle : inner;
        const size = (0.5 + edge * 0.65 + random(k + 1200) * 0.3) * (phone ? 0.85 : 1);
        out.push({
          color: set[Math.floor(random(k + 1600) * set.length)],
          wait: Math.round((1 - edge) * 700 + random(k + 2000) * 250),
          move: `translate(${px.toFixed(1)} ${py.toFixed(1)}) rotate(${Math.round(random(k + 2400) * 90)}) scale(${size.toFixed(2)})`,
        });
      }
    }
    return out;
  }, [box]);

  return (
    <section ref={page} className={`relative flex items-center justify-center overflow-hidden bg-blush px-6 py-8 text-center text-ink wide:p-12 ${className}`}>
      <svg width={box.w} height={box.h} aria-hidden="true" className="pointer-events-none absolute top-0 left-0">
        {florets.map((f, i) => (
          <g key={i} transform={f.move}>
            <g className="origin-center animate-open [transform-box:fill-box] motion-reduce:animate-none" style={{ animationDelay: `${f.wait}ms` }}>
              <path d={flower} className={f.color} />
              <circle r="2.8" className="fill-eye" />
            </g>
          </g>
        ))}
      </svg>
      <div ref={text} className="relative flex max-w-[600px] flex-col items-center gap-4.5 wide:gap-6">
        <p className="text-[17px] font-semibold text-balance">{deck} is finished for today</p>
        <h1 className="font-display text-[50px] leading-none font-extrabold tracking-[-0.03em] text-balance wide:text-[80px]">{title}</h1>
        {children && <p className="max-w-[460px] text-[18px] leading-[1.45] text-balance wide:text-[20px]">{children}</p>}
        <Button asChild size="xl"><Link href={resultsHref}>See your results</Link></Button>
      </div>
    </section>
  );
}
