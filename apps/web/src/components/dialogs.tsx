"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { AlertDialog, Dialog } from "radix-ui";
import { isolate } from "../texts/languages";
import { useTexts } from "../texts/use-texts";
import { Button } from "./button";
import { DeckColorPicker, TextField, deckColor, deckNameError, type DeckColor } from "./forms";
import { focusRing } from "./focus";
import { LilacCluster } from "./flowers";

const scrim = "fixed inset-0 z-10 grid place-items-center overflow-y-auto bg-overlay p-5";
const sheet = "flex w-full flex-col rounded-3xl bg-surface text-ink outline-none";

type OpenProps = {
  /** The button that opens it. Focus goes back there when it closes. */
  trigger?: ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  onOpenAutoFocus?: (event: Event) => void;
};

export type ConfirmDialogProps = OpenProps & {
  /** The question, naming what goes. */
  title: string;
  /** Exactly what will happen. */
  children: ReactNode;
  /** What the person has to fill in first, such as their password. */
  field?: ReactNode;
  /** The safe button, such as "Keep deck". */
  keep: string;
  /** The button that does it, such as "Delete deck". */
  confirm: string;
  onConfirm: () => void;
  loading?: boolean;
};

export function ConfirmDialog({ trigger, title, children, field, keep, confirm, onConfirm, loading, onOpenAutoFocus, ...props }: ConfirmDialogProps) {
  return (
    <AlertDialog.Root {...props}>
      {trigger && <AlertDialog.Trigger asChild>{trigger}</AlertDialog.Trigger>}
      <AlertDialog.Portal>
        <AlertDialog.Overlay className={scrim}>
          <AlertDialog.Content onOpenAutoFocus={onOpenAutoFocus} className={`${sheet} max-w-[440px] gap-3.5 p-7`}>
            <AlertDialog.Title className="font-display text-title-section text-balance wrap-anywhere">{title}</AlertDialog.Title>
            <AlertDialog.Description className="text-pretty">{children}</AlertDialog.Description>
            {/* React also sends the event to a form around the trigger, such as the one in Edit deck. */}
            <form noValidate onSubmit={(e) => { e.preventDefault(); e.stopPropagation(); onConfirm(); }} className="flex flex-col gap-3.5">
              {field}
              <div className="mt-2.5 flex flex-wrap gap-2.5">
                <AlertDialog.Cancel asChild><Button kind="outline" size="dialog" className="flex-[1_1_150px]">{keep}</Button></AlertDialog.Cancel>
                <Button type="submit" kind="danger" size="dialog" className="flex-[1_1_150px]" loading={loading}>{confirm}</Button>
              </div>
            </form>
          </AlertDialog.Content>
        </AlertDialog.Overlay>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}

type CreatedDeck = { name: string; color: DeckColor; href: string };

function Created({ name, color, href, focusLink = false }: CreatedDeck & { focusLink?: boolean }) {
  const t = useTexts();
  const link = useRef<HTMLAnchorElement>(null);
  useEffect(() => { if (focusLink) link.current?.focus(); }, [focusLink]);
  return (
    <div className="flex flex-col gap-5 text-center">
      <div className={`rounded-xl p-5 ${deckColor[color]}`}><LilacCluster counts={[0, 0, 0, 0]} seed={9} className="h-[180px] w-full" /></div>
      <div role="status">
        <Dialog.Title className="mb-2 font-display text-title-dialog">{t.deck.created}</Dialog.Title>
        <Dialog.Description className="text-balance wrap-anywhere">{t.deck.createdText(isolate(name))}</Dialog.Description>
      </div>
      <div className="flex flex-wrap gap-2.5">
        <Dialog.Close asChild><Button kind="outline" size="dialog" className="flex-[1_1_130px]">{t.done}</Button></Dialog.Close>
        <Button asChild size="dialog" className="flex-[1_1_130px]"><Link ref={link} href={href}>{t.deck.open}</Link></Button>
      </div>
    </div>
  );
}

export type DeckCreatedProps = OpenProps & CreatedDeck;

export function DeckCreated({ trigger, name, color, href, onOpenAutoFocus, ...props }: DeckCreatedProps) {
  return (
    <Dialog.Root {...props}>
      {trigger && <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>}
      <Dialog.Portal>
        <Dialog.Overlay className={scrim}>
          <Dialog.Content onOpenAutoFocus={onOpenAutoFocus} className={`${sheet} max-w-dialog p-6 wide:p-8`}><Created name={name} color={color} href={href} /></Dialog.Content>
        </Dialog.Overlay>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export type NewDeckDialogProps = OpenProps & {
  /** Makes the deck and gives back its address. The button loads until it's done. */
  onCreate: (name: string, color: DeckColor) => Promise<string>;
};

export function NewDeckDialog({ trigger, onCreate, onOpenAutoFocus, ...props }: NewDeckDialogProps) {
  return (
    <Dialog.Root {...props}>
      {trigger && <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>}
      <Dialog.Portal>
        <Dialog.Overlay className={scrim}>
          <NewDeckContent onCreate={onCreate} onOpenAutoFocus={onOpenAutoFocus} />
        </Dialog.Overlay>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

// Its own component, so each opening starts empty and a slow answer can't change a later one.
function NewDeckContent({ onCreate, onOpenAutoFocus }: Pick<NewDeckDialogProps, "onCreate" | "onOpenAutoFocus">) {
  const t = useTexts();
  const [name, setName] = useState("");
  const [color, setColor] = useState<DeckColor>("purple");
  const [error, setError] = useState("");
  const [creating, setCreating] = useState(false);
  const [made, setMade] = useState<CreatedDeck | null>(null);

  async function create(event: FormEvent) {
    event.preventDefault();
    const wrong = deckNameError(name, t);
    if (wrong) return setError(wrong);
    const deck = { name: name.trim(), color };
    setCreating(true);
    try {
      setMade({ ...deck, href: await onCreate(deck.name, deck.color) });
    } catch {
      // The deck can be saved even when the answer gets lost, and trying again would make a second one.
      setError(t.deck.unsure);
    } finally {
      setCreating(false);
    }
  }

  return (
    <Dialog.Content onOpenAutoFocus={onOpenAutoFocus} {...(made ? {} : { "aria-describedby": undefined })} className={`${sheet} max-w-dialog p-6 wide:p-8`}>
      {made ? (
        <Created {...made} focusLink />
      ) : (
        <form onSubmit={create} noValidate className="flex flex-col gap-5">
          <Dialog.Title className="font-display text-title-dialog">{t.deck.new}</Dialog.Title>
          <TextField label={t.deck.name} large placeholder={t.deck.nameExample} value={name} error={error} onChange={(e) => { setName(e.target.value); setError(""); }} />
          <DeckColorPicker value={color} onValueChange={setColor} />
          <div className="mt-1 flex flex-wrap gap-2.5">
            <Dialog.Close asChild><Button kind="outline" size="dialog" className="flex-[1_1_130px]">{t.cancel}</Button></Dialog.Close>
            <Button type="submit" size="dialog" className="flex-[1_1_130px]" loading={creating}>{t.deck.create}</Button>
          </div>
        </form>
      )}
    </Dialog.Content>
  );
}

export type StartStudyingProps = {
  /** All decks. It uses only the ones with cards ready today. */
  decks: { id: string; name: string; color: DeckColor; ready: number }[];
  /** Says "Keep studying", for the end of a session. */
  again?: boolean;
};

/** Starts the only ready deck's session straight away, and asks which one when there are more. Without any it shows nothing. */
export function StartStudying({ decks, again }: StartStudyingProps) {
  const t = useTexts();
  const ready = decks.filter((deck) => deck.ready).map((deck) => ({ ...deck, href: `/decks/${deck.id}/study` }));
  const look = again ? { size: "lg", className: "flex-[1_1_180px]" } as const : { size: "xl", className: "max-wide:w-full" } as const;
  const label = again ? t.levelUp.keepStudying : t.home.startStudying;
  // The deck can be the one whose session just ended. A <Link> to the same address would keep that session.
  const Start = again ? "a" : Link;
  if (!ready.length) return null;
  if (ready.length === 1) return <Button asChild {...look}><Start href={ready[0].href}>{label}</Start></Button>;
  return (
    <Dialog.Root>
      <Dialog.Trigger asChild><Button {...look}>{label}</Button></Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className={scrim}>
          {/* Radix skips links and would focus Cancel, so this focuses the first deck. */}
          <Dialog.Content aria-describedby={undefined} onOpenAutoFocus={(e) => { e.preventDefault(); (e.currentTarget as HTMLElement).querySelector("a")?.focus(); }} className={`${sheet} max-w-dialog gap-5 p-6 wide:p-8`}>
            <Dialog.Title className="font-display text-title-dialog">{t.home.chooseDeck}</Dialog.Title>
            <ul className="flex flex-col gap-2.5">
              {ready.map((deck) => (
                <li key={deck.id}>
                  <Start href={deck.href} className={`flex min-h-15 items-center justify-between gap-4 rounded-lg px-5 py-3 text-on-deep ${deckColor[deck.color]} ${focusRing}`}>
                    <span className="min-w-0 font-display text-title-card wrap-anywhere"><bdi>{deck.name}</bdi></span>{" "}
                    <span className="shrink-0 text-small text-on-deep-muted">{t.home.readyInDeck(deck.ready)}</span>
                  </Start>
                </li>
              ))}
            </ul>
            <Dialog.Close asChild><Button kind="outline" size="dialog">{t.cancel}</Button></Dialog.Close>
          </Dialog.Content>
        </Dialog.Overlay>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
