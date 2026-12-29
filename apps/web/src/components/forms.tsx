"use client";

import { useId, type ComponentProps, type ReactNode } from "react";
import { Checkbox as RadixCheckbox, Label, RadioGroup, Select, Tabs, ToggleGroup } from "radix-ui";
import type { Texts } from "../texts";
import { languageNames, languages, type Language } from "../texts/languages";
import { useTexts } from "../texts/use-texts";
import { fewerWords, moreWords, readWords } from "./daily-words";
import { focusRing } from "./focus";
import { CheckIcon, ChevronDownIcon, GlobeIcon, UploadIcon } from "./icons";
import { stages, type Stage, type StageCounts } from "./florets";

const box = `w-full rounded-md border border-field-line bg-surface px-4 text-field-text ${focusRing}`;

export type TextFieldProps = Omit<ComponentProps<"input">, "size"> & {
  label: string;
  /** What to do about it, such as "Give your deck a name first." */
  error?: string;
  /** Taller, with bigger text, for writing cards and naming decks. */
  large?: boolean;
};

export function TextField({ label, error, large = false, id, className = "", ...props }: TextFieldProps) {
  const made = useId();
  const field = id ?? made;
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <Label.Root htmlFor={field} className="text-label">{label}</Label.Root>
      <input
        {...props}
        id={field}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${field}-error` : undefined}
        className={`${box} font-medium placeholder:text-muted placeholder:opacity-100 ${large ? "h-13 text-[18px]" : "h-12"}`}
      />
      {error && <p id={`${field}-error`} role="alert" className="text-small font-semibold text-error">{error}</p>}
    </div>
  );
}

/** What to fix in a deck's name, or undefined when it's fine. */
export function deckNameError(name: string, t: Texts) {
  if (!name.trim()) return t.deck.noName;
  // Whole characters, as the database counts them. An emoji has a .length of 2 or more.
  if ([...name.trim()].length > 60) return t.deck.longName;
}

/** What went wrong with the whole form. A problem with one field goes in that field's error. */
export function FormError({ children }: { children?: ReactNode }) {
  return children && <p role="alert" className="text-small font-semibold text-error">{children}</p>;
}

export type NoticeProps = {
  children: ReactNode;
  /** A button for it, such as "Send the link again". */
  action?: ReactNode;
};

/** News that isn't an error, such as "We sent a new link". */
export function Notice({ children, action }: NoticeProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 rounded-md bg-haze px-4 py-3 text-small">
      <p role="status" className="wrap-anywhere">{children}</p>
      {action}
    </div>
  );
}

export type SelectFieldProps = {
  label: string;
  /** lang is for a label in another language than the page. */
  options: { value: string; label: string; lang?: string }[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  placeholder?: string;
  name?: string;
};

/** The open list. Its className sets the width. */
function SelectList({ options, className, align }: { options: SelectFieldProps["options"]; className: string; align?: "end" }) {
  return (
    <Select.Portal>
      <Select.Content position="popper" align={align} sideOffset={4} className={`z-20 max-h-(--radix-select-content-available-height) overflow-hidden rounded-lg border border-lavender bg-surface p-1 text-ink ${className}`}>
        <Select.Viewport>
          {options.map((o) => (
            <Select.Item key={o.value} value={o.value} lang={o.lang} className="flex min-h-11 cursor-pointer items-center justify-between gap-2.5 rounded-md px-3 outline-none data-[highlighted]:bg-haze data-[state=checked]:font-semibold">
              <Select.ItemText>{o.label}</Select.ItemText>
              <Select.ItemIndicator className="text-accent"><CheckIcon size={18} /></Select.ItemIndicator>
            </Select.Item>
          ))}
        </Select.Viewport>
      </Select.Content>
    </Select.Portal>
  );
}

export function SelectField({ label, options, placeholder, ...props }: SelectFieldProps) {
  const t = useTexts();
  const id = useId();
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <Label.Root htmlFor={id} className="text-label">{label}</Label.Root>
      <Select.Root {...props}>
        <Select.Trigger id={id} className={`${box} flex h-12 cursor-pointer items-center justify-between gap-2.5 text-left font-medium`}>
          <span className="truncate"><Select.Value placeholder={placeholder ?? t.chooseOne} /></span>
          <Select.Icon className="text-ink"><ChevronDownIcon size={18} /></Select.Icon>
        </Select.Trigger>
        <SelectList options={options} className="w-(--radix-select-trigger-width)" />
      </Select.Root>
    </div>
  );
}

export type LanguageMenuProps = {
  value: Language;
  onValueChange: (language: Language) => void;
  /** "dark" is for a dark page, such as Study. */
  look?: "light" | "dark";
};

const languageOptions = languages.map((language) => ({ value: language, label: languageNames[language], lang: language }));

/** A globe and the language, or only "DE" on a phone. */
export function LanguageMenu({ value, onValueChange, look = "light" }: LanguageMenuProps) {
  const t = useTexts();
  return (
    <Select.Root value={value} onValueChange={onValueChange}>
      <Select.Trigger aria-label={t.language} className={`flex h-11 cursor-pointer items-center gap-2 rounded-full border pr-4 pl-3.5 text-small font-semibold ${look === "dark" ? "border-outline-on-deep bg-deep-raised text-on-deep" : "border-field-line bg-surface text-ink"} ${focusRing}`}>
        <GlobeIcon size={18} width={2} className={look === "dark" ? undefined : "text-link"} />
        <span lang={value} className="max-wide:hidden">{languageNames[value]}</span>
        <span className="uppercase wide:hidden">{value.slice(0, 2)}</span>
      </Select.Trigger>
      <SelectList options={languageOptions} align="end" className="min-w-40" />
    </Select.Root>
  );
}

export type CheckboxProps = {
  /** Something the person wants, such as "Keep me logged in". */
  children: ReactNode;
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  name?: string;
};

export function Checkbox({ children, onCheckedChange, ...props }: CheckboxProps) {
  const id = useId();
  return (
    <div className="flex items-center">
      <RadixCheckbox.Root {...props} id={id} onCheckedChange={(c) => onCheckedChange?.(c === true)} className={`grid size-5 shrink-0 cursor-pointer place-items-center rounded-xs border border-field-line bg-surface data-[state=checked]:border-accent data-[state=checked]:bg-accent ${focusRing}`}>
        <RadixCheckbox.Indicator className="text-on-deep"><CheckIcon size={16} width={3} /></RadixCheckbox.Indicator>
      </RadixCheckbox.Root>
      <Label.Root htmlFor={id} className="flex min-h-11 cursor-pointer items-center pl-2.5 text-small font-semibold">{children}</Label.Root>
    </div>
  );
}

export type GoalPickerProps = {
  goals?: number[];
  value?: number;
  defaultValue?: number;
  onValueChange?: (goal: number) => void;
};

export function GoalPicker({ goals = [10, 20, 40], value, defaultValue = 20, onValueChange }: GoalPickerProps) {
  const t = useTexts();
  const id = useId();
  return (
    <div>
      <p id={id} className="mb-2 text-label">{t.profile.goal}</p>
      <RadioGroup.Root aria-labelledby={id} name="goal" value={value?.toString()} defaultValue={String(defaultValue)} onValueChange={(v) => onValueChange?.(Number(v))} className="grid grid-cols-3 gap-2">
        {goals.map((goal) => (
          <RadioGroup.Item key={goal} value={String(goal)} className={`group flex min-h-16 cursor-pointer items-center gap-2 rounded-md border-2 border-choice-line bg-surface px-3 py-2.5 text-left text-[14px] leading-[1.2] data-[state=checked]:border-accent data-[state=checked]:bg-haze ${focusRing}`}>
            <span className="grid size-4.5 shrink-0 place-items-center rounded-full border border-field-line bg-surface group-data-[state=checked]:border-accent">
              <RadioGroup.Indicator className="size-2.5 rounded-full bg-accent" />
            </span>
            <span><strong className="block text-[18px]">{goal}</strong>{t.profile.goalCards}</span>
          </RadioGroup.Item>
        ))}
      </RadioGroup.Root>
    </div>
  );
}

export type DeckColor = "purple" | "berry" | "plum" | "indigo" | "cherry" | "violet";
export const deckColor: Record<DeckColor, string> = {
  purple: "bg-deck-purple", berry: "bg-deck-berry", plum: "bg-deck-plum", indigo: "bg-deck-indigo", cherry: "bg-deck-cherry", violet: "bg-deck-violet",
};
const colors = Object.keys(deckColor) as DeckColor[];

export type DeckColorPickerProps = {
  value?: DeckColor;
  defaultValue?: DeckColor;
  onValueChange?: (color: DeckColor) => void;
};

export function DeckColorPicker({ value, defaultValue = "purple", onValueChange }: DeckColorPickerProps) {
  const t = useTexts();
  const id = useId();
  return (
    <div>
      <p id={id} className="mb-2 text-label">{t.deck.color}</p>
      <RadioGroup.Root aria-labelledby={id} name="color" value={value} defaultValue={defaultValue} onValueChange={(v) => onValueChange?.(v as DeckColor)} className="grid grid-cols-[repeat(auto-fit,minmax(120px,1fr))] gap-2">
        {colors.map((color) => (
          <RadioGroup.Item key={color} value={color} className={`flex min-h-13 cursor-pointer items-center gap-2 rounded-swatch border-2 border-divider bg-surface px-2.5 py-1.5 text-label data-[state=checked]:border-accent data-[state=checked]:bg-haze ${focusRing}`}>
            <span className={`grid size-7 shrink-0 place-items-center rounded-full text-on-deep ${deckColor[color]}`}>
              <RadioGroup.Indicator><CheckIcon size={16} width={3} /></RadioGroup.Indicator>
            </span>
            {t.deck.colors[color]}
          </RadioGroup.Item>
        ))}
      </RadioGroup.Root>
    </div>
  );
}

export type DailyWordsStepperProps = {
  /** From 1 to 200, or what was typed instead. 0 is an empty field. */
  value: number;
  /** Also gets a number a deck can't have. Check it with dailyWordsError. */
  onValueChange: (words: number) => void;
  error?: string;
  /** What the number means today. */
  children?: ReactNode;
};

const stepButton = `h-14 cursor-pointer rounded-lg bg-lavender text-[26px] leading-none font-bold text-ink ${focusRing}`;

export function DailyWordsStepper({ value, onValueChange, error, children }: DailyWordsStepperProps) {
  const t = useTexts();
  const id = useId();
  return (
    <div role="group" aria-labelledby={id} className="flex flex-col gap-1.5">
      <Label.Root id={id} htmlFor={`${id}-field`} className="text-label">{t.editDeck.wordsADay}</Label.Root>
      <div className="grid grid-cols-[56px_minmax(0,1fr)_56px] gap-2">
        <button type="button" aria-label={t.editDeck.fewer} className={stepButton} onClick={() => onValueChange(fewerWords(value))}>−</button>
        <input
          id={`${id}-field`}
          inputMode="numeric"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          value={value || ""}
          onChange={(e) => onValueChange(readWords(e.target.value))}
          className={`h-14 w-full rounded-lg border border-field-line bg-surface text-center font-display text-[28px] font-extrabold text-ink ${focusRing}`}
        />
        <button type="button" aria-label={t.editDeck.more} className={stepButton} onClick={() => onValueChange(moreWords(value))}>+</button>
      </div>
      {error && <p id={`${id}-error`} role="alert" className="text-small font-semibold text-error">{error}</p>}
      {children && <p role="status" className="text-small text-pretty text-muted">{children}</p>}
    </div>
  );
}

export type SegmentedControlProps = {
  /** What is being chosen, for screen readers. */
  label: string;
  /** Two or three. Each has the part of the page it shows. */
  options: { value: string; label: string; content: ReactNode }[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
};

export function SegmentedControl({ label, options, defaultValue = options[0].value, ...props }: SegmentedControlProps) {
  return (
    <Tabs.Root {...props} defaultValue={defaultValue}>
      <Tabs.List aria-label={label} className="grid w-full max-w-form auto-cols-fr grid-flow-col gap-1 rounded-full bg-lavender p-1">
        {options.map((o) => (
          <Tabs.Trigger key={o.value} value={o.value} className={`min-h-11 cursor-pointer rounded-full text-button-md text-ink data-[state=active]:bg-surface ${focusRing}`}>{o.label}</Tabs.Trigger>
        ))}
      </Tabs.List>
      {options.map((o) => (
        <Tabs.Content key={o.value} value={o.value} forceMount className={`pt-6 data-[state=inactive]:hidden ${focusRing}`}>{o.content}</Tabs.Content>
      ))}
    </Tabs.Root>
  );
}

export type StageFilterProps = {
  /** How many cards are Hard, Tricky, Good and Easy. */
  counts: StageCounts;
  value: Stage | "all";
  onValueChange: (stage: Stage | "all") => void;
};

export function StageFilter({ counts, value, onValueChange }: StageFilterProps) {
  const t = useTexts();
  const all = counts.reduce((a, b) => a + b, 0);
  const items: [Stage | "all", string, number][] = [["all", t.editDeck.all, all], ...stages.map((s, i): [Stage, string, number] => [s, t.stages[s], counts[i]])];
  return (
    <ToggleGroup.Root type="single" aria-label={t.editDeck.showStage} value={value} onValueChange={(v) => v && onValueChange(v as Stage | "all")} className="flex flex-wrap gap-2">
      {items.map(([stage, name, n]) => (
        <ToggleGroup.Item key={stage} value={stage} className={`min-h-11 cursor-pointer rounded-full border-[1.5px] border-choice-line bg-surface px-4 text-small font-semibold text-ink data-[state=on]:border-accent data-[state=on]:bg-accent data-[state=on]:text-on-deep ${focusRing}`}>
          {name} {t.num(n)}
        </ToggleGroup.Item>
      ))}
    </ToggleGroup.Root>
  );
}

export type CsvDropZoneProps = { onFile: (file: File) => void; autoFocus?: boolean };

export function CsvDropZone({ onFile, autoFocus }: CsvDropZoneProps) {
  const t = useTexts();
  return (
    <div className="relative flex min-h-[280px] flex-col items-center justify-center gap-2 rounded-3xl border-2 border-dashed border-accent bg-mist px-6 py-8 text-center text-ink has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-3 has-[:focus-visible]:outline-focus-ring">
      <UploadIcon size={48} width={1.75} className="text-accent" />
      <p className="font-display text-title-section">{t.csv.drop}</p>
      <p>{t.csv.dropText}</p>
      <input type="file" autoFocus={autoFocus} accept=".csv,.tsv,.txt,text/csv" aria-label={t.csv.choose} className="absolute inset-0 size-full cursor-pointer opacity-0" onChange={(e) => { const file = e.target.files?.[0]; if (file) onFile(file); e.target.value = ""; }} />
    </div>
  );
}
