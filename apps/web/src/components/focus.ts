/** One focus ring everywhere: pink on light grounds, white inside anything marked data-ground="dark". */
export const focusRing =
  "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus-ring in-data-[ground=dark]:focus-visible:outline-on-deep";

/** Focuses what a new page starts with, as its ref, and shows the page from its top. */
export const focusFromTop = (element: HTMLElement | null) => {
  element?.focus({ preventScroll: true });
  if (element) scrollTo(0, 0);
};
