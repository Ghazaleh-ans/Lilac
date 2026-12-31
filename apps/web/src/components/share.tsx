import { useState, type ReactNode } from "react";
import { useTexts } from "../texts/use-texts";
import { Button } from "./button";
import { FacebookIcon, InstagramIcon, LinkedInIcon, XIcon } from "./icons";

export type ShareLevelProps = {
  level: number;
  streak: number;
  /** Lilac's own address. */
  link: string;
};

/** Plain links and the device's own share menu, so nothing reaches a network before a button is pressed. */
export function ShareLevel({ level, streak, link }: ShareLevelProps) {
  const t = useTexts();
  const [note, setNote] = useState<"copied" | "notCopied" | "screenshot">();
  // A moment after the last message is gone, so a screen reader says the same one again.
  const say = (next: typeof note) => void setTimeout(() => setNote(next), 100);
  const text = t.share.text(level, streak);
  const url = encodeURIComponent(link);
  async function shareOnInstagram() {
    setNote(undefined);
    if (!navigator.share) return say("screenshot");
    await navigator.share({ text, url: link }).catch((error: Error) => {
      if (error.name !== "AbortError") say("screenshot"); // AbortError: the person closed the menu.
    });
  }
  async function copy() {
    setNote(undefined);
    try {
      await navigator.clipboard.writeText(link); // Over plain http there is no clipboard, which throws too.
      say("copied");
    } catch {
      say("notCopied");
    }
  }
  const network = (name: string, href: string, icon: ReactNode) => (
    <Button asChild kind="outline" size="icon" aria-label={t.share.on(name)}><a href={href} target="_blank" rel="noopener">{icon}</a></Button>
  );
  return (
    <section aria-labelledby="share-title" className="flex flex-col gap-3">
      <h2 id="share-title" className="font-bold">{t.share.title}</h2>
      <div className="flex flex-wrap gap-3">
        {network("LinkedIn", `https://www.linkedin.com/sharing/share-offsite/?url=${url}`, <LinkedInIcon />)}
        <Button kind="outline" size="icon" aria-label={t.share.on("Instagram")} onClick={shareOnInstagram}><InstagramIcon /></Button>
        {network("Facebook", `https://www.facebook.com/sharer/sharer.php?u=${url}`, <FacebookIcon />)}
        {network("X", `https://x.com/intent/tweet?text=${encodeURIComponent(text)}&url=${url}`, <XIcon />)}
      </div>
      <Button kind="text" className="-ms-2.5 self-start underline" onClick={copy}>{t.share.copyLink}</Button>
      <p role="status" className="min-h-6 font-semibold">{note && t.share[note]}</p>
    </section>
  );
}
