import Image from "next/image";
import Link from "next/link";
import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from "react";
import { Separator, Slot, VisuallyHidden } from "radix-ui";
import { focusRing } from "./focus";
import googleG from "./google-g.png";
import { BackIcon } from "./icons";

const kinds = {
  main: "bg-action text-on-deep",
  second: "bg-accent text-on-deep",
  outline: "border-2 border-accent bg-surface text-link",
  "outline-on-dark": "border-2 border-outline-on-deep text-on-deep",
  danger: "bg-danger text-on-deep",
  "danger-outline": "border-2 border-danger bg-surface text-danger",
  "on-action": "bg-surface text-error",
  text: "text-link",
  "text-danger": "text-danger",
};

const sizes = {
  sm: "min-h-11 px-5 text-button-sm",
  md: "min-h-12 px-7 text-button-md",
  lg: "min-h-13 px-9 text-button-lg",
  xl: "min-h-15 px-11 text-button-xl",
  dialog: "min-h-13 px-3 text-button-md",
  text: "min-h-11 px-2.5 text-button-sm font-semibold",
  icon: "size-12",
};

const usualSize: Record<keyof typeof kinds, keyof typeof sizes> = {
  main: "lg", second: "sm", outline: "md", "outline-on-dark": "md", danger: "lg", "danger-outline": "md", "on-action": "lg", text: "text", "text-danger": "text",
};

export type ButtonProps = ComponentPropsWithoutRef<"button"> & {
  /** What the button is for. */
  kind?: "main" | "second" | "outline" | "outline-on-dark" | "danger" | "danger-outline" | "on-action" | "text" | "text-danger";
  /** Each kind has its usual size, so set this only for the exceptions. */
  size?: "sm" | "md" | "lg" | "xl" | "dialog" | "text" | "icon";
} & (
  | {
      /** Shows a spinner and turns the button off. */
      loading?: boolean;
      asChild?: false;
    }
  | {
      /** Puts the look on the child instead, for links: <Button asChild><a href="…">…</a></Button> */
      asChild: true;
      // A link can't be turned off.
      loading?: never;
      disabled?: never;
    }
);

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { kind = "main", size = usualSize[kind], loading = false, asChild = false, disabled, className = "", children, type = "button", ...props },
  ref,
) {
  const look = `relative inline-flex items-center justify-center rounded-full text-center enabled:cursor-pointer ${focusRing} ${kinds[kind]} ${sizes[size]} ${className}`;
  if (asChild) return <Slot.Root {...props} ref={ref} className={look}>{children}</Slot.Root>;
  return (
    <button {...props} ref={ref} type={type} disabled={disabled || loading} aria-busy={loading || undefined} className={look}>
      {loading ? (
        <>
          <span className="invisible" aria-hidden="true">{children}</span>
          <VisuallyHidden.Root>{children}</VisuallyHidden.Root>
          <span className="absolute inset-0 grid place-items-center">
            <span className="size-5 animate-spin rounded-full border-2 border-current border-t-transparent" />
          </span>
        </>
      ) : (
        children
      )}
    </button>
  );
});

export type GoogleButtonProps = {
  onClick: () => void;
  /** "Sign in with Google" or "Sign up with Google". */
  children: ReactNode;
};

export function GoogleButton({ onClick, children }: GoogleButtonProps) {
  return (
    <button type="button" onClick={onClick} className={`flex min-h-12 w-full cursor-pointer max-w-form items-center justify-center gap-3 rounded-full border border-google-line bg-surface px-3.5 font-google text-google-button text-google-text ${focusRing}`}>
      <Image src={googleG} alt="" className="size-5.5 shrink-0" />
      {children}
    </button>
  );
}

/** Such as "or use your email". */
export function OrDivider({ children }: { children: ReactNode }) {
  return (
    <div className="flex max-w-form items-center gap-3 text-[14px] leading-5 text-muted">
      <Separator.Root decorative className="h-px flex-1 bg-divider" />
      {children}
      <Separator.Root decorative className="h-px flex-1 bg-divider" />
    </div>
  );
}

export type BackLinkProps = {
  href: string;
  /** The place it goes to, such as "All decks". */
  children: ReactNode;
};

export function BackLink({ href, children }: BackLinkProps) {
  return (
    <Link href={href} className={`inline-flex min-h-11 items-center gap-2 rounded-sm font-semibold text-link ${focusRing}`}>
      <BackIcon />
      {children}
    </Link>
  );
}
