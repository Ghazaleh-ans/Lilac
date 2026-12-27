"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { AlertDialog, Dialog } from "radix-ui";
import { Button } from "./button";
import { DeckColorPicker, TextField, deckColor, type DeckColor } from "./forms";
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
  /** The safe button, such as "Keep deck". */
  keep: string;
  /** The button that does it, such as "Delete deck". */
  confirm: string;
  onConfirm: () => void;
  loading?: boolean;
};

export function ConfirmDialog({ trigger, title, children, keep, confirm, onConfirm, loading, onOpenAutoFocus, ...props }: ConfirmDialogProps) {
  return (
    <AlertDialog.Root {...props}>
      {trigger && <AlertDialog.Trigger asChild>{trigger}</AlertDialog.Trigger>}
      <AlertDialog.Portal>
        <AlertDialog.Overlay className={scrim}>
          <AlertDialog.Content onOpenAutoFocus={onOpenAutoFocus} className={`${sheet} max-w-[440px] gap-3.5 p-7`}>
            <AlertDialog.Title className="font-display text-title-section text-balance wrap-anywhere">{title}</AlertDialog.Title>
            <AlertDialog.Description className="text-pretty">{children}</AlertDialog.Description>
            <div className="mt-2.5 flex flex-wrap gap-2.5">
              <AlertDialog.Cancel asChild><Button kind="outline" size="dialog" className="flex-[1_1_150px]">{keep}</Button></AlertDialog.Cancel>
              <Button kind="danger" size="dialog" className="flex-[1_1_150px]" loading={loading} onClick={onConfirm}>{confirm}</Button>
            </div>
          </AlertDialog.Content>
        </AlertDialog.Overlay>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}

type CreatedDeck = { name: string; color: DeckColor; href: string };

function Created({ name, color, href, focusLink = false }: CreatedDeck & { focusLink?: boolean }) {
  const link = useRef<HTMLAnchorElement>(null);
  useEffect(() => { if (focusLink) link.current?.focus(); }, [focusLink]);
  return (
    <div className="flex flex-col gap-5 text-center">
      <div className={`rounded-xl p-5 ${deckColor[color]}`}><LilacCluster counts={[0, 0, 0, 0]} seed={9} className="h-[180px] w-full" /></div>
      <div role="status">
        <Dialog.Title className="mb-2 font-display text-title-dialog">Deck created</Dialog.Title>
        <Dialog.Description className="text-balance wrap-anywhere">“{name}” is on your home page. It&apos;s empty for now, so open it when you want to add cards.</Dialog.Description>
      </div>
      <div className="flex flex-wrap gap-2.5">
        <Dialog.Close asChild><Button kind="outline" size="dialog" className="flex-[1_1_130px]">Done</Button></Dialog.Close>
        <Button asChild size="dialog" className="flex-[1_1_130px]"><Link ref={link} href={href}>Open deck</Link></Button>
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

export function NewDeckDialog({ trigger, onCreate, onOpenChange, onOpenAutoFocus, ...props }: NewDeckDialogProps) {
  const [name, setName] = useState("");
  const [color, setColor] = useState<DeckColor>("purple");
  const [error, setError] = useState("");
  const [creating, setCreating] = useState(false);
  const [made, setMade] = useState<CreatedDeck | null>(null);
  // Changes when the dialog opens or closes, so a slow answer can't change a later form.
  const opening = useRef(0);

  async function create(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) return setError("Give your deck a name first.");
    const mine = opening.current;
    const deck = { name: name.trim(), color };
    setCreating(true);
    try {
      const href = await onCreate(deck.name, deck.color);
      if (mine === opening.current) setMade({ ...deck, href });
    } catch {
      if (mine === opening.current) setError("Your deck wasn't created. Try again.");
    } finally {
      if (mine === opening.current) setCreating(false);
    }
  }

  function change(open: boolean) {
    opening.current++;
    setName(""); setColor("purple"); setError(""); setCreating(false); setMade(null);
    onOpenChange?.(open);
  }

  return (
    <Dialog.Root {...props} onOpenChange={change}>
      {trigger && <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>}
      <Dialog.Portal>
        <Dialog.Overlay className={scrim}>
          <Dialog.Content onOpenAutoFocus={onOpenAutoFocus} {...(made ? {} : { "aria-describedby": undefined })} className={`${sheet} max-w-dialog p-6 wide:p-8`}>
            {made ? (
              <Created {...made} focusLink />
            ) : (
              <form onSubmit={create} noValidate className="flex flex-col gap-5">
                <Dialog.Title className="font-display text-title-dialog">New deck</Dialog.Title>
                <TextField label="Deck name" large maxLength={60} placeholder="French verbs" value={name} error={error} onChange={(e) => { setName(e.target.value); setError(""); }} />
                <DeckColorPicker value={color} onValueChange={setColor} />
                <div className="mt-1 flex flex-wrap gap-2.5">
                  <Dialog.Close asChild><Button kind="outline" size="dialog" className="flex-[1_1_130px]">Cancel</Button></Dialog.Close>
                  <Button type="submit" size="dialog" className="flex-[1_1_130px]" loading={creating}>Create deck</Button>
                </div>
              </form>
            )}
          </Dialog.Content>
        </Dialog.Overlay>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
