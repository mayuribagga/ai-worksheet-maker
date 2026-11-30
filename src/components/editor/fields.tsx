"use client";

import { useId, type ReactNode } from "react";

// Small building blocks for the worksheet editor: labelled text fields,
// editable lists and the little buttons that move and delete things.

export function TextField({
  label,
  value,
  onChange,
  multiline = false,
  placeholder,
  hint,
  lang,
  className = "",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  multiline?: boolean;
  placeholder?: string;
  hint?: string;
  lang?: string;
  className?: string;
}) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const common = {
    id,
    value,
    placeholder,
    lang,
    "aria-describedby": hintId,
    onChange: (e: { target: { value: string } }) => onChange(e.target.value),
    className: "input px-3 py-2 text-sm",
  };
  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      <label htmlFor={id} lang="en" className="text-xs font-medium text-muted">
        {label}
      </label>
      {multiline ? (
        <textarea {...common} rows={2} className={`${common.className} min-h-16 resize-y [field-sizing:content]`} />
      ) : (
        <input {...common} type="text" />
      )}
      {hint && (
        <p id={hintId} lang="en" className="text-xs text-muted">
          {hint}
        </p>
      )}
    </div>
  );
}

export function NumberField({
  label,
  value,
  onChange,
  min,
  max,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
}) {
  const id = useId();
  return (
    <div className="flex items-center gap-2">
      <label htmlFor={id} lang="en" className="text-xs font-medium text-muted">
        {label}
      </label>
      <input
        id={id}
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        value={Number.isFinite(value) ? value : ""}
        onChange={(e) => onChange(Math.round(Number(e.target.value)))}
        className="input w-20 px-3 py-1.5 text-sm"
      />
    </div>
  );
}

// A list of short texts (choices, answers, points…) that can grow and shrink.
export function ListField({
  label,
  items,
  onChange,
  itemLabel,
  addLabel,
  min = 1,
  max = 12,
  lang,
  multiline = false,
  marker,
}: {
  label: string;
  items: string[];
  onChange: (items: string[]) => void;
  itemLabel: (index: number) => string;
  addLabel: string;
  min?: number;
  max?: number;
  lang?: string;
  multiline?: boolean;
  // Something shown before each item, like a radio button for the right choice.
  marker?: (index: number) => ReactNode;
}) {
  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend lang="en" className="mb-1 text-xs font-medium text-muted">{label}</legend>
      {items.map((item, i) => {
        const field = (
          <TextFieldBare
            label={itemLabel(i)}
            value={item}
            lang={lang}
            multiline={multiline}
            onChange={(v) => onChange(items.map((x, j) => (j === i ? v : x)))}
          />
        );
        return (
          <div key={i} className="flex items-start gap-2">
            {marker?.(i)}
            <div className="min-w-0 flex-1">{field}</div>
            <IconButton
              label={`Remove ${itemLabel(i).toLowerCase()}`}
              disabled={items.length <= min}
              onClick={() => onChange(items.filter((_, j) => j !== i))}
              icon="remove"
            />
          </div>
        );
      })}
      {items.length < max && (
        <button type="button" lang="en" onClick={() => onChange([...items, ""])} className="self-start rounded-full px-2 py-1 text-sm text-royal hover:bg-lilac/30">
          + {addLabel}
        </button>
      )}
    </fieldset>
  );
}

// A text field whose label is only for screen readers, for rows in a list.
export function TextFieldBare({
  label,
  value,
  onChange,
  lang,
  multiline = false,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  lang?: string;
  multiline?: boolean;
  placeholder?: string;
}) {
  const props = {
    "aria-label": label,
    value,
    lang,
    placeholder: placeholder ?? label,
    onChange: (e: { target: { value: string } }) => onChange(e.target.value),
    className: "input px-3 py-1.5 text-sm",
  };
  return multiline ? (
    <textarea {...props} rows={2} className={`${props.className} resize-y [field-sizing:content]`} />
  ) : (
    <input {...props} type="text" />
  );
}

const icons = {
  up: "M12 19V5M6 11l6-6 6 6",
  down: "M12 5v14M6 13l6 6 6-6",
  remove: "M6 6l12 12M18 6L6 18",
  delete: "M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13",
};

export function IconButton({
  label,
  onClick,
  icon,
  disabled = false,
}: {
  label: string;
  onClick: () => void;
  icon: keyof typeof icons;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-lilac/30 hover:text-ink disabled:pointer-events-none disabled:opacity-35"
    >
      <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d={icons[icon]} />
      </svg>
    </button>
  );
}

// Move up, move down and delete, for questions, sections and notes.
export function ItemControls({
  name,
  index,
  count,
  onMove,
  onDelete,
  canDelete = true,
}: {
  name: string;
  index: number;
  count: number;
  onMove: (to: number) => void;
  onDelete: () => void;
  canDelete?: boolean;
}) {
  return (
    <div className="flex shrink-0 items-center">
      <IconButton label={`Move ${name} up`} icon="up" disabled={index === 0} onClick={() => onMove(index - 1)} />
      <IconButton label={`Move ${name} down`} icon="down" disabled={index === count - 1} onClick={() => onMove(index + 1)} />
      <IconButton label={`Delete ${name}`} icon="delete" disabled={!canDelete} onClick={onDelete} />
    </div>
  );
}

export function move<T>(items: T[], from: number, to: number): T[] {
  if (to < 0 || to >= items.length) return items;
  const next = [...items];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

export function replaceAt<T>(items: T[], index: number, item: T): T[] {
  return items.map((x, i) => (i === index ? item : x));
}
