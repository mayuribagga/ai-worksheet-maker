"use client";

import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { saveWorksheetEdits } from "@/app/worksheets/actions";
import { PrintableWorksheet } from "@/components/PrintableWorksheet";
import { sheetLanguage } from "@/components/worksheet/labels";
import { WorksheetActions } from "@/components/WorksheetActions";
import { WorksheetView } from "@/components/WorksheetView";
import type { Worksheet, WorksheetMeta } from "@/lib/worksheet";
import { findEditProblem, tidyWorksheet } from "@/lib/worksheet-edit";
import { WorksheetEditor } from "./WorksheetEditor";

// A worksheet that can be edited before it's downloaded or printed. Saved
// changes go to the database, so the PDF download (made on the server from
// the saved worksheet) and the print view both show them.
export function EditableWorksheet({
  worksheet: initial,
  meta,
  worksheetId,
  titleAs = "h2",
  start,
  extraActions,
  onSaved,
  printable = true,
}: {
  worksheet: Worksheet;
  meta: WorksheetMeta;
  // The saved worksheet's id; without one, edits only change this page.
  worksheetId?: string;
  titleAs?: "h1" | "h2";
  // Shown at the left of the toolbar (a back link, or "Saved to…").
  start?: ReactNode;
  // More buttons beside Download and Print, like Delete.
  extraActions?: ReactNode;
  onSaved?: (worksheet: Worksheet) => void;
  // Whether to include the print copy here (false when the page prints its own).
  printable?: boolean;
}) {
  const [worksheet, setWorksheet] = useState(initial);
  const [draft, setDraft] = useState<Worksheet | null>(null);
  const [message, setMessage] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [saving, startSaving] = useTransition();
  const editorTop = useRef<HTMLDivElement>(null);
  const messageRef = useRef<HTMLDivElement>(null);
  const lang = sheetLanguage(meta.subject);
  const Title = titleAs;
  const editing = draft !== null;
  const dirty = editing && JSON.stringify(draft) !== JSON.stringify(worksheet);

  // Warn before leaving the page with unsaved changes.
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  // Shows a message and scrolls to it, since Save can be pressed from the
  // bottom of a long worksheet.
  function showMessage(next: { tone: "error" | "success"; text: string }) {
    setMessage(next);
    requestAnimationFrame(() => messageRef.current?.scrollIntoView({ block: "center", behavior: "smooth" }));
  }

  function startEditing() {
    setDraft(structuredClone(worksheet));
    setMessage(null);
    requestAnimationFrame(() => editorTop.current?.focus());
  }

  function cancel() {
    if (dirty && !window.confirm("Discard your changes?")) return;
    setDraft(null);
    setMessage(null);
  }

  function save() {
    if (!draft) return;
    const tidied = tidyWorksheet(draft);
    const problem = findEditProblem(tidied);
    if (problem) {
      showMessage({ tone: "error", text: problem });
      return;
    }
    if (!worksheetId) {
      // Not saved to the account (saving failed earlier): keep the changes
      // on this page, for printing.
      setWorksheet(tidied);
      setDraft(null);
      setMessage({ tone: "success", text: "Changes applied. Print to use them." });
      onSaved?.(tidied);
      return;
    }
    startSaving(async () => {
      const result = await saveWorksheetEdits(worksheetId, tidied);
      if ("error" in result) {
        showMessage({ tone: "error", text: result.error });
        return;
      }
      setWorksheet(result.worksheet);
      setDraft(null);
      setMessage({ tone: "success", text: "Changes saved. Your PDF download includes them." });
      onSaved?.(result.worksheet);
    });
  }

  return (
    <>
      <div className="flex flex-col gap-6 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {start ?? <span />}
          {editing ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm text-muted">{dirty ? "Unsaved changes" : "No changes yet"}</span>
              <button type="button" onClick={cancel} disabled={saving} className="btn-secondary text-sm">
                Cancel
              </button>
              <button type="button" onClick={save} disabled={saving || !dirty} className="btn-primary text-sm">
                {saving ? "Saving…" : "Save changes"}
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              {extraActions}
              <button type="button" onClick={startEditing} className="btn-secondary text-sm">
                <PencilIcon />
                Edit
              </button>
              <WorksheetActions worksheetId={worksheetId} />
            </div>
          )}
        </div>

        <div ref={messageRef} aria-live="polite" className="scroll-mt-24 empty:hidden">
          {message && (
            <p role={message.tone === "error" ? "alert" : undefined} className={`alert ${message.tone === "error" ? "alert-error" : "alert-success"}`}>
              {message.text}
            </p>
          )}
        </div>

        {draft ? (
          <div ref={editorTop} tabIndex={-1} role="region" aria-label="Edit worksheet" className="flex scroll-mt-28 flex-col gap-6 outline-none">
            <Title className="font-display text-3xl font-black tracking-tight text-balance text-ink">Edit worksheet</Title>
            <p className="-mt-3 text-sm text-muted">
              Change any text, answers or marks, reorder or delete questions and sections, or add your own. Save to update the
              PDF and print versions.
            </p>
            <WorksheetEditor value={draft} onChange={setDraft} lang={lang} />
            <div className="flex flex-wrap items-center justify-end gap-2 border-t-2 border-line pt-4">
              <button type="button" onClick={cancel} disabled={saving} className="btn-secondary text-sm">
                Cancel
              </button>
              <button type="button" onClick={save} disabled={saving || !dirty} className="btn-primary text-sm">
                {saving ? "Saving…" : "Save changes"}
              </button>
            </div>
          </div>
        ) : (
          <WorksheetView worksheet={worksheet} meta={meta} titleAs={titleAs} />
        )}
      </div>

      {/* The printable version, shown only when printing. */}
      {printable && (
        <div className="hidden print:block">
          <PrintableWorksheet worksheet={worksheet} meta={meta} />
        </div>
      )}
    </>
  );
}

function PencilIcon() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4" />
    </svg>
  );
}
