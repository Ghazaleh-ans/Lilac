"use client";

import Link from "next/link";
import { useEffect, useId, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { DropdownMenu } from "radix-ui";
import { isolate } from "../texts/languages";
import { useTexts } from "../texts/use-texts";
import { bloom } from "./bloom";
import { Button } from "./button";
import { focusRing } from "./focus";
import { TextField } from "./forms";
import { PlainFlower, flower, petals } from "./flowers";
import { LevelBar } from "./progress";

/** Also for letters outside the Latin alphabet. */
const initial = (name: string) => Array.from(name)[0]?.toUpperCase();

export type AppHeaderProps = {
  level: number;
  xp: number;
  needed: number;
  /** The account menu. */
  children: ReactNode;
};

export function AppHeader({ level, xp, needed, children }: AppHeaderProps) {
  return (
    <header className="flex flex-wrap items-center gap-x-3.5 text-ink wide:gap-x-6">
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <PlainFlower />
        <span className="font-display text-logo">Lilac</span>
      </div>
      <LevelBar level={level} xp={xp} needed={needed} />
      {children}
    </header>
  );
}

const menuItem = "flex min-h-11 cursor-pointer items-center rounded-md px-3.5 font-semibold outline-none data-[highlighted]:bg-haze";

export type AccountMenuProps = {
  name: string;
  profileHref: string;
  onLogOut: () => void;
  loggingOut?: boolean;
};

export function AccountMenu({ name, profileHref, onLogOut, loggingOut }: AccountMenuProps) {
  const t = useTexts();
  return (
    <DropdownMenu.Root>
      {/* Not turned off while logging out, so it keeps the focus if that fails. */}
      <DropdownMenu.Trigger aria-label={t.home.accountMenu(name)} aria-busy={loggingOut || undefined} className={`grid size-11 shrink-0 cursor-pointer place-items-center rounded-full bg-accent font-display text-[19px] font-extrabold text-on-deep aria-busy:animate-pulse ${focusRing}`}>
        {initial(name)}
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="end" sideOffset={8} className="z-20 w-50 rounded-lg border border-lavender bg-surface p-1.5 text-ink">
          <DropdownMenu.Label dir="auto" className="w-fit max-w-full truncate px-3.5 pt-2 pb-1.5 text-[14px] text-muted">{name}</DropdownMenu.Label>
          <DropdownMenu.Item asChild className={menuItem}><Link href={profileHref}>{t.home.profile}</Link></DropdownMenu.Item>
          <DropdownMenu.Item disabled={loggingOut} onSelect={onLogOut} className={`${menuItem} text-error`}>{t.home.logOut}</DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

const colors = ["fill-stage-hard", "fill-stage-tricky", "fill-stage-good", "fill-stage-easy"];

export type ProfileCardProps = {
  name: string;
  email: string;
  /** Saves the name. */
  onSave: (name: string) => Promise<void>;
  /** Below "Edit name", such as the languages. */
  children?: ReactNode;
};

export function ProfileCard({ name, email, onSave, children }: ProfileCardProps) {
  const t = useTexts();
  const [draft, setDraft] = useState<string | null>(null);
  const [note, setNote] = useState<"noName" | "longName" | "nameSaved" | "notWorked">();
  const [saving, setSaving] = useState(false);
  // After an edit, "Edit name" gets the focus back.
  const [edited, setEdited] = useState(false);
  const stop = () => { setDraft(null); setNote(undefined); };
  async function save(event: FormEvent) {
    event.preventDefault();
    const next = (draft ?? "").trim();
    if (!next) return setNote("noName");
    if (next.length > 40) return setNote("longName"); // A name from Google can be longer.
    setNote(undefined);
    setSaving(true);
    const saved = await onSave(next).then(() => true, () => false);
    setSaving(false);
    if (!saved) return setNote("notWorked");
    setDraft(null);
    setNote("nameSaved");
  }
  return (
    <section aria-label={t.profile.details} data-ground="dark" className="flex w-full flex-col items-center justify-center gap-5 rounded-3xl bg-deep px-5 pt-7 pb-4 text-center text-on-deep wide:max-w-[380px] wide:px-8 wide:pt-10 wide:pb-6">
      <svg viewBox="-19 -19 38 38" aria-hidden="true" className="size-37 wide:size-50">
        {petals.map((d, i) => <path key={d} d={d} className={colors[i]} />)}
        <circle r="5.5" className="fill-eye" />
        <text y="2.3" textAnchor="middle" className="fill-ink font-display text-[6.5px] font-extrabold">{initial(name)}</text>
      </svg>
      {draft === null ? (
        <>
          <div className="w-full">
            <h1 dir="auto" className="font-display text-title-name rtl:leading-tight text-balance wrap-anywhere">{name}</h1>
            <p className="wrap-anywhere text-on-deep-muted">{email}</p>
          </div>
          <Button kind="outline-on-dark" autoFocus={edited} onClick={() => { setDraft(name); setNote(undefined); setEdited(true); }}>{t.profile.editName}</Button>
          {children}
        </>
      ) : (
        <form onSubmit={save} onKeyDown={(e) => e.key === "Escape" && !e.nativeEvent.isComposing && !saving && stop()} className="flex w-full max-w-80 flex-col gap-3.5 text-start">
          <TextField label={t.name} large autoFocus autoComplete="name" maxLength={40} value={draft} readOnly={saving} onChange={(e) => { setDraft(e.target.value); setNote(undefined); }} />
          <div className="grid grid-cols-2 gap-2.5">
            <Button type="submit" size="md" loading={saving}>{t.save}</Button>
            <Button kind="outline-on-dark" disabled={saving} onClick={stop}>{t.cancel}</Button>
          </div>
        </form>
      )}
      <p role="status" className="min-h-6 font-semibold text-on-deep-muted">{note && { ...t.profile, notWorked: t.accountErrors.notWorked }[note]}</p>
    </section>
  );
}

export type BloomProps = {
  deck: string;
  /** The message, such as "Look what you grew today". */
  title: string;
  /** The line under it. */
  children?: React.ReactNode;
  onResults: () => void;
  /** Its height. It fills the screen unless you say otherwise. */
  className?: string;
};

export function Bloom({ deck, title, children, onResults, className = "min-h-dvh" }: BloomProps) {
  const t = useTexts();
  const page = useRef<HTMLElement>(null);
  const text = useRef<HTMLDivElement>(null);
  const message = useId();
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

  const florets = useMemo(() => bloom(box), [box]);

  return (
    <section ref={page} className={`relative flex items-center justify-center overflow-hidden bg-blush px-6 py-8 text-center text-ink wide:p-12 ${className}`}>
      <svg width={box.w} height={box.h} aria-hidden="true" className="pointer-events-none absolute start-0 top-0">
        {florets.map((f, i) => (
          <g key={i} transform={f.move}>
            <g className="origin-center animate-open [transform-box:fill-box] motion-reduce:animate-none" style={{ animationDelay: `${f.wait}ms` }}>
              <path d={flower} className={f.color} />
              <circle r="2.8" className="fill-eye" />
            </g>
          </g>
        ))}
      </svg>
      <div ref={text} id={message} className="relative flex max-w-[600px] flex-col items-center gap-4.5 wide:gap-6">
        <p className="text-[17px] font-semibold text-balance wrap-anywhere">{t.study.deckFinished(isolate(deck))}</p>
        <h1 className="font-display text-[50px] leading-none rtl:leading-tight font-extrabold tracking-[-0.03em] text-balance wide:text-[80px]">{title}</h1>
        {children && <p className="max-w-[460px] text-[18px] leading-[1.45] text-balance wide:text-[20px]">{children}</p>}
        {/* It has the focus, so it also reads the message to screen readers. */}
        <Button size="xl" autoFocus aria-describedby={message} onClick={onResults}>{t.study.seeResults}</Button>
      </div>
    </section>
  );
}
