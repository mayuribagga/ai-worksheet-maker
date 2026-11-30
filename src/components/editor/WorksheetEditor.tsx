"use client";

import { useId, useState } from "react";
import { drawVisual } from "@/components/worksheet/visual-geometry";
import { splitBlanks, type NoteBlock, type Question, type Section, type Stimulus, type Visual, type Worksheet } from "@/lib/worksheet";
import { blankNote, blankQuestion, blankSection, questionTypes } from "@/lib/worksheet-edit";
import { IconButton, ItemControls, ListField, NumberField, TextField, TextFieldBare, move, replaceAt } from "./fields";

// Edits every part of a worksheet: the title and instructions, study notes,
// sections, readings and tables, and each question with its answer. Parts
// can be deleted, reordered and added. The parent keeps the draft and saves it.
export function WorksheetEditor({
  value,
  onChange,
  lang,
}: {
  value: Worksheet;
  onChange: (worksheet: Worksheet) => void;
  lang: "en" | "fr";
}) {
  const set = (patch: Partial<Worksheet>) => onChange({ ...value, ...patch });
  const notes = value.notes ?? [];

  return (
    <div lang={lang} className="flex flex-col gap-6">
      <section aria-labelledby="edit-heading" className="card flex flex-col gap-4 p-5 sm:p-6">
        <h2 id="edit-heading" lang="en" className="font-display text-lg font-bold text-ink">
          Title and instructions
        </h2>
        <TextField label="Worksheet title" value={value.title} onChange={(title) => set({ title })} />
        <TextField
          label="Instructions to students"
          value={value.instructions}
          onChange={(instructions) => set({ instructions })}
          multiline
        />
      </section>

      {notes.length > 0 && (
        <section aria-labelledby="edit-notes" className="flex flex-col gap-4">
          <h2 id="edit-notes" lang="en" className="font-display text-lg font-bold text-ink">
            Study notes
          </h2>
          {notes.map((note, i) => (
            <NoteEditor
              key={i}
              note={note}
              index={i}
              count={notes.length}
              onChange={(n) => set({ notes: replaceAt(notes, i, n) })}
              onMove={(to) => set({ notes: move(notes, i, to) })}
              onDelete={() => set({ notes: notes.filter((_, j) => j !== i) })}
            />
          ))}
        </section>
      )}
      {notes.length < 6 && (
        <button type="button" lang="en" onClick={() => set({ notes: [...notes, blankNote()] })} className="btn-secondary self-start">
          + Add a study note
        </button>
      )}

      {value.sections.map((section, i) => (
        <SectionEditor
          key={i}
          section={section}
          index={i}
          count={value.sections.length}
          onChange={(s) => set({ sections: replaceAt(value.sections, i, s) })}
          onMove={(to) => set({ sections: move(value.sections, i, to) })}
          onDelete={() => set({ sections: value.sections.filter((_, j) => j !== i) })}
        />
      ))}
      {value.sections.length < 5 && (
        <button
          type="button"
          lang="en"
          onClick={() => set({ sections: [...value.sections, blankSection()] })}
          className="btn-secondary self-start"
        >
          + Add a section
        </button>
      )}
    </div>
  );
}

function NoteEditor({
  note,
  index,
  count,
  onChange,
  onMove,
  onDelete,
}: {
  note: NoteBlock;
  index: number;
  count: number;
  onChange: (note: NoteBlock) => void;
  onMove: (to: number) => void;
  onDelete: () => void;
}) {
  const set = (patch: Partial<NoteBlock>) => onChange({ ...note, ...patch });
  const terms = note.keyTerms ?? [];
  return (
    <fieldset className="card flex flex-col gap-3 p-5">
      <div className="flex items-start justify-between gap-2">
        <legend lang="en" className="float-left font-display font-bold text-royal">
          Note {index + 1}
        </legend>
        <ItemControls name={`note ${index + 1}`} index={index} count={count} onMove={onMove} onDelete={onDelete} />
      </div>
      <TextField label="Heading" value={note.heading} onChange={(heading) => set({ heading })} />
      <ListField
        label="Points"
        items={note.points}
        onChange={(points) => set({ points })}
        itemLabel={(i) => `Point ${i + 1}`}
        addLabel="Add a point"
        max={6}
        multiline
      />
      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-1 text-xs font-medium text-muted">Key terms</legend>
        {terms.map((t, i) => (
          <div key={i} className="flex items-start gap-2">
            <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-[1fr_2fr]">
              <TextFieldBare label={`Term ${i + 1}`} value={t.term} onChange={(term) => set({ keyTerms: replaceAt(terms, i, { ...t, term }) })} />
              <TextFieldBare
                label={`Definition ${i + 1}`}
                value={t.definition}
                onChange={(definition) => set({ keyTerms: replaceAt(terms, i, { ...t, definition }) })}
              />
            </div>
            <IconButton label={`Remove term ${i + 1}`} icon="remove" onClick={() => set({ keyTerms: terms.filter((_, j) => j !== i) })} />
          </div>
        ))}
        {terms.length < 6 && (
          <button
            type="button"
            onClick={() => set({ keyTerms: [...terms, { term: "", definition: "" }] })}
            className="self-start rounded-full px-2 py-1 text-sm text-royal hover:bg-lilac/30"
          >
            + Add a key term
          </button>
        )}
      </fieldset>
      <TextField
        label="Worked example (optional)"
        value={note.example ?? ""}
        onChange={(example) => set({ example: example || undefined })}
        multiline
      />
    </fieldset>
  );
}

function SectionEditor({
  section,
  index,
  count,
  onChange,
  onMove,
  onDelete,
}: {
  section: Section;
  index: number;
  count: number;
  onChange: (section: Section) => void;
  onMove: (to: number) => void;
  onDelete: () => void;
}) {
  const set = (patch: Partial<Section>) => onChange({ ...section, ...patch });
  const [newType, setNewType] = useState<Question["type"]>("short-answer");
  const selectId = useId();
  const headingId = useId();
  const name = `section ${index + 1}`;

  return (
    <section aria-labelledby={headingId} className="card flex flex-col gap-4 overflow-hidden p-0">
      <div className="flex items-center justify-between gap-2 border-b-2 border-line bg-paper px-5 py-2.5">
        <h2 id={headingId} lang="en" className="font-display text-lg font-bold text-ink">
          Section {index + 1}
        </h2>
        <ItemControls name={name} index={index} count={count} onMove={onMove} onDelete={onDelete} canDelete={count > 1} />
      </div>
      <div className="flex flex-col gap-4 px-5 pb-5 sm:px-6">
        <TextField label="Section title" value={section.title} onChange={(title) => set({ title })} />
        <TextField label="Instructions" value={section.instructions} onChange={(instructions) => set({ instructions })} multiline />

        {section.stimulus ? (
          <StimulusEditor stimulus={section.stimulus} onChange={(stimulus) => set({ stimulus })} />
        ) : (
          <div lang="en" className="flex flex-wrap items-center gap-2 text-sm">
            <span className="text-xs text-muted">Add to this section:</span>
            {(
              [
                ["a reading", { kind: "passage", title: "", paragraphs: [""] }],
                ["a word bank", { kind: "word-bank", words: ["", "", ""] }],
                ["a rule box", { kind: "rule", title: "", points: [""] }],
                ["a table", { kind: "table", title: "", columns: ["", ""], rows: [["", ""], ["", ""]] }],
              ] as [string, Stimulus][]
            ).map(([label, stimulus]) => (
              <button key={label} type="button" onClick={() => set({ stimulus })} className="rounded-full border-2 border-line px-3 py-1 text-royal hover:border-lilac">
                + {label}
              </button>
            ))}
          </div>
        )}

        <ol className="flex flex-col gap-4">
          {section.questions.map((q, i) => (
            <li key={i}>
              <QuestionEditor
                question={q}
                number={i + 1}
                onChange={(question) => set({ questions: replaceAt(section.questions, i, question) })}
                controls={
                  <ItemControls
                    name={`question ${i + 1}`}
                    index={i}
                    count={section.questions.length}
                    onMove={(to) => set({ questions: move(section.questions, i, to) })}
                    onDelete={() => set({ questions: section.questions.filter((_, j) => j !== i) })}
                    canDelete={section.questions.length > 1}
                  />
                }
              />
            </li>
          ))}
        </ol>

        {section.questions.length < 12 && (
          <div lang="en" className="flex flex-wrap items-end gap-2 rounded-2xl border-2 border-dashed border-lilac p-3">
            <div className="flex flex-col gap-1">
              <label htmlFor={selectId} className="text-xs font-medium text-muted">
                New question type
              </label>
              <select
                id={selectId}
                value={newType}
                onChange={(e) => setNewType(e.target.value as Question["type"])}
                className="input cursor-pointer px-3 py-1.5 text-sm"
              >
                {questionTypes.map((t) => (
                  <option key={t.type} value={t.type}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
            <button type="button" onClick={() => set({ questions: [...section.questions, blankQuestion(newType)] })} className="btn-secondary">
              + Add question
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

function StimulusEditor({ stimulus, onChange }: { stimulus: Stimulus; onChange: (stimulus: Stimulus | undefined) => void }) {
  const names: Record<Stimulus["kind"], string> = {
    passage: "Reading",
    table: "Table",
    rule: "Rule box",
    "word-bank": "Word bank",
    visual: "Drawing",
  };
  return (
    <fieldset className="flex flex-col gap-3 rounded-2xl border-2 border-line bg-paper/60 p-4">
      <div className="flex items-center justify-between gap-2">
        <legend lang="en" className="float-left text-sm font-bold text-royal">
          {names[stimulus.kind]}
        </legend>
        <IconButton label={`Delete the ${names[stimulus.kind].toLowerCase()}`} icon="delete" onClick={() => onChange(undefined)} />
      </div>
      {stimulus.kind === "passage" && (
        <>
          <TextField label="Reading title" value={stimulus.title} onChange={(title) => onChange({ ...stimulus, title })} />
          <ListField
            label="Paragraphs"
            items={stimulus.paragraphs}
            onChange={(paragraphs) => onChange({ ...stimulus, paragraphs })}
            itemLabel={(i) => `Paragraph ${i + 1}`}
            addLabel="Add a paragraph"
            max={10}
            multiline
          />
        </>
      )}
      {stimulus.kind === "rule" && (
        <>
          <TextField label="Rule box title" value={stimulus.title} onChange={(title) => onChange({ ...stimulus, title })} />
          <ListField
            label="Points"
            items={stimulus.points}
            onChange={(points) => onChange({ ...stimulus, points })}
            itemLabel={(i) => `Point ${i + 1}`}
            addLabel="Add a point"
            max={8}
          />
        </>
      )}
      {stimulus.kind === "word-bank" && (
        <ListField
          label="Words"
          items={stimulus.words}
          onChange={(words) => onChange({ ...stimulus, words })}
          itemLabel={(i) => `Word ${i + 1}`}
          addLabel="Add a word"
          min={3}
          max={16}
        />
      )}
      {stimulus.kind === "table" && <TableEditor table={stimulus} onChange={onChange} />}
      {stimulus.kind === "visual" && <VisualNote visual={stimulus.visual} />}
    </fieldset>
  );
}

function TableEditor({
  table,
  onChange,
}: {
  table: Extract<Stimulus, { kind: "table" }>;
  onChange: (table: Extract<Stimulus, { kind: "table" }>) => void;
}) {
  const { columns, rows } = table;
  const addColumn = () => onChange({ ...table, columns: [...columns, ""], rows: rows.map((r) => [...r, ""]) });
  const removeColumn = (c: number) =>
    onChange({ ...table, columns: columns.filter((_, i) => i !== c), rows: rows.map((r) => r.filter((_, i) => i !== c)) });
  return (
    <div className="flex flex-col gap-3">
      <TextField label="What the table shows" value={table.title} onChange={(title) => onChange({ ...table, title })} />
      <div className="overflow-x-auto">
        <table className="w-full border-separate border-spacing-1">
          <thead>
            <tr>
              {columns.map((c, i) => (
                <th key={i} scope="col" className="min-w-28 align-top font-normal">
                  <div className="flex items-center gap-1">
                    <TextFieldBare label={`Column ${i + 1} heading`} value={c} onChange={(v) => onChange({ ...table, columns: replaceAt(columns, i, v) })} />
                    <IconButton label={`Remove column ${i + 1}`} icon="remove" disabled={columns.length <= 2} onClick={() => removeColumn(i)} />
                  </div>
                </th>
              ))}
              <td />
            </tr>
          </thead>
          <tbody>
            {rows.map((row, r) => (
              <tr key={r}>
                {row.map((cell, c) => (
                  <td key={c}>
                    <TextFieldBare
                      label={`Row ${r + 1}, column ${c + 1}`}
                      value={cell}
                      onChange={(v) => onChange({ ...table, rows: replaceAt(rows, r, replaceAt(row, c, v)) })}
                    />
                  </td>
                ))}
                <td>
                  <IconButton
                    label={`Remove row ${r + 1}`}
                    icon="remove"
                    disabled={rows.length <= 2}
                    onClick={() => onChange({ ...table, rows: rows.filter((_, i) => i !== r) })}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div lang="en" className="flex flex-wrap gap-2">
        {rows.length < 12 && (
          <button
            type="button"
            onClick={() => onChange({ ...table, rows: [...rows, columns.map(() => "")] })}
            className="rounded-full px-2 py-1 text-sm text-royal hover:bg-lilac/30"
          >
            + Add a row
          </button>
        )}
        {columns.length < 6 && (
          <button type="button" onClick={addColumn} className="rounded-full px-2 py-1 text-sm text-royal hover:bg-lilac/30">
            + Add a column
          </button>
        )}
      </div>
    </div>
  );
}

// Drawings are made from numbers by the generator, so here they can only be
// kept or removed.
function VisualNote({ visual, onRemove }: { visual: Visual; onRemove?: () => void }) {
  return (
    <div lang="en" className="flex items-center justify-between gap-2 rounded-xl bg-lilac/20 px-3 py-2 text-sm">
      <span className="min-w-0">
        <span className="font-medium text-royal">Drawing: </span>
        <span className="text-text">{visualSummary(visual)}</span>
      </span>
      {onRemove && (
        <button type="button" onClick={onRemove} className="shrink-0 rounded-full px-2 py-1 text-royal hover:bg-lilac/40">
          Remove drawing
        </button>
      )}
    </div>
  );
}

function visualSummary(visual: Visual): string {
  if (visual.kind === "pictures") return visual.groups.map((g) => `${g.count} ${g.picture.replace(/-/g, " ")}`).join(visual.operator === "-" ? " take away " : " and ");
  if (visual.kind === "picture-cards") return `picture cards (${visual.cards.map((c) => c.label || c.picture.replace(/-/g, " ")).join(", ")})`;
  return drawVisual(visual).description;
}

function QuestionEditor({
  question,
  number,
  onChange,
  controls,
}: {
  question: Question;
  number: number;
  onChange: (question: Question) => void;
  controls: React.ReactNode;
}) {
  const typeName = questionTypes.find((t) => t.type === question.type)?.name ?? question.type;
  const radioName = useId();

  function body() {
    switch (question.type) {
      case "multiple-choice": {
        const q = question;
        return (
          <>
            <TextField label="Question" value={q.prompt} onChange={(prompt) => onChange({ ...q, prompt })} multiline />
            <ListField
              label="Choices (select the correct one)"
              items={q.choices}
              min={3}
              max={4}
              itemLabel={(i) => `Choice ${"ABCD"[i]}`}
              addLabel="Add a choice"
              onChange={(choices) => onChange({ ...q, choices, answerIndex: Math.min(q.answerIndex, choices.length - 1) })}
              marker={(i) => (
                <input
                  type="radio"
                  name={radioName}
                  checked={q.answerIndex === i}
                  onChange={() => onChange({ ...q, answerIndex: i })}
                  aria-label={`Choice ${"ABCD"[i]} is correct`}
                  className="mt-2.5 h-4 w-4 accent-royal"
                />
              )}
            />
            <TextField label="Explanation (answer key)" value={q.explanation} onChange={(explanation) => onChange({ ...q, explanation })} multiline />
          </>
        );
      }
      case "true-false": {
        const q = question;
        return (
          <>
            <TextField label="Statement" value={q.statement} onChange={(statement) => onChange({ ...q, statement })} multiline />
            <fieldset lang="en" className="flex items-center gap-4 text-sm">
              <legend className="float-left mr-2 text-xs font-medium text-muted">Answer</legend>
              {[true, false].map((v) => (
                <label key={String(v)} className="flex items-center gap-1.5">
                  <input type="radio" name={radioName} checked={q.answer === v} onChange={() => onChange({ ...q, answer: v })} className="h-4 w-4 accent-royal" />
                  {v ? "True" : "False"}
                </label>
              ))}
            </fieldset>
            <TextField label="Explanation (answer key)" value={q.explanation} onChange={(explanation) => onChange({ ...q, explanation })} multiline />
          </>
        );
      }
      case "fill-in-the-blank": {
        const q = question;
        const blanks = splitBlanks(q.prompt).length - 1;
        return (
          <>
            <TextField
              label="Sentence"
              value={q.prompt}
              onChange={(prompt) => onChange({ ...q, prompt })}
              multiline
              hint={`Type ___ (three underscores) for each blank. This sentence has ${blanks} blank${blanks === 1 ? "" : "s"}.`}
            />
            <ListField
              label="Answers, one per blank (answer key)"
              items={q.answers}
              onChange={(answers) => onChange({ ...q, answers })}
              itemLabel={(i) => `Answer ${i + 1}`}
              addLabel="Add an answer"
              max={4}
            />
          </>
        );
      }
      case "matching": {
        const q = question;
        return (
          <>
            <TextField label="Instructions" value={q.prompt} onChange={(prompt) => onChange({ ...q, prompt })} />
            <fieldset className="flex flex-col gap-1.5">
              <legend className="mb-1 text-xs font-medium text-muted">Pairs (students see the matches shuffled)</legend>
              {q.pairs.map((p, i) => (
                <div key={i} className="flex items-start gap-2">
                  <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-2">
                    <TextFieldBare
                      label={`Term ${i + 1}${p.picture ? " (with a picture)" : ""}`}
                      value={p.term}
                      onChange={(term) => onChange({ ...q, pairs: replaceAt(q.pairs, i, { ...p, term }) })}
                    />
                    <TextFieldBare label={`Match ${i + 1}`} value={p.match} onChange={(match) => onChange({ ...q, pairs: replaceAt(q.pairs, i, { ...p, match }) })} />
                  </div>
                  <IconButton
                    label={`Remove pair ${i + 1}`}
                    icon="remove"
                    disabled={q.pairs.length <= 3}
                    onClick={() => onChange({ ...q, pairs: q.pairs.filter((_, j) => j !== i) })}
                  />
                </div>
              ))}
              {q.pairs.length < 8 && (
                <button
                  type="button"
                  onClick={() => onChange({ ...q, pairs: [...q.pairs, { term: "", match: "" }] })}
                  className="self-start rounded-full px-2 py-1 text-sm text-royal hover:bg-lilac/30"
                >
                  + Add a pair
                </button>
              )}
            </fieldset>
          </>
        );
      }
      case "short-answer":
      case "long-answer": {
        const q = question;
        return (
          <>
            <TextField label="Question" value={q.prompt} onChange={(prompt) => onChange({ ...q, prompt })} multiline />
            <TextField label="Model answer (answer key)" value={q.answer} onChange={(answer) => onChange({ ...q, answer })} multiline />
            <NumberField
              label="Answer lines"
              value={q.lines}
              min={q.type === "long-answer" ? 5 : 1}
              max={q.type === "long-answer" ? 14 : 6}
              onChange={(lines) => onChange({ ...q, lines } as Question)}
            />
          </>
        );
      }
      case "show-your-work": {
        const q = question;
        return (
          <>
            <TextField label="Problem" value={q.prompt} onChange={(prompt) => onChange({ ...q, prompt })} multiline />
            <ListField
              label="Solution steps (answer key)"
              items={q.solution}
              onChange={(solution) => onChange({ ...q, solution })}
              itemLabel={(i) => `Step ${i + 1}`}
              addLabel="Add a step"
              max={8}
            />
            <TextField label="Final answer" value={q.answer} onChange={(answer) => onChange({ ...q, answer })} />
          </>
        );
      }
    }
  }

  return (
    <fieldset className="flex flex-col gap-3 rounded-2xl border-2 border-line p-4">
      <div className="flex items-start justify-between gap-2">
        <legend lang="en" className="float-left flex flex-wrap items-center gap-2 pt-1.5">
          <span className="font-display font-bold text-ink">Question {number}</span>
          <span className="rounded-full bg-lilac/35 px-2 py-0.5 text-xs text-royal">{typeName}</span>
        </legend>
        {controls}
      </div>
      {body()}
      {question.visual && <VisualNote visual={question.visual} onRemove={() => onChange({ ...question, visual: undefined })} />}
      <div lang="en">
        <NumberField label="Marks" value={question.marks} min={1} max={10} onChange={(marks) => onChange({ ...question, marks })} />
      </div>
    </fieldset>
  );
}
