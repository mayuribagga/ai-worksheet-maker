"use client";

import Link from "next/link";
import { startTransition, useActionState, useEffect, useRef, useState, type FormEvent } from "react";
import { EditableWorksheet } from "@/components/editor/EditableWorksheet";
import { CheckIcon, SparkleWandIcon, SubjectIcon } from "@/components/Icons";
import { PrintableWorksheet } from "@/components/PrintableWorksheet";
import { DeckView } from "@/components/slides/DeckView";
import { PrintableDeck } from "@/components/slides/PrintableDeck";
import { Sparkle } from "@/components/Sparkle";
import { Switch } from "@/components/Switch";
import { WorksheetActions } from "@/components/WorksheetActions";
import {
  courseFor,
  findTopic,
  grades,
  isBilingualSubject,
  subjectsForGrade,
  topicsFor,
  type Language,
  type SubjectId,
  type Topic,
} from "@/data/curriculum";
import { generateHref } from "@/data/links";
import { kindsFor, resourceKinds, type ResourceKind } from "@/data/resource-kinds";
import { subjectStyles } from "@/lib/subjects";
import { PREMIUM_PRICE_LABEL } from "@/lib/billing/plan";
import { DAILY_LIMIT } from "@/lib/limits";
import type { Worksheet } from "@/lib/worksheet";
import { generateWorksheet, type GenerateState } from "./actions";
import { choicesFrom, defaultChoices, type FormChoices } from "./choices";

const initialState: GenerateState = {};

// remaining is null for Premium.
export type Usage = { remaining: number | null | undefined; premium: boolean };

const STORAGE_KEY = "generator-choices";

function rememberedChoices(): FormChoices | undefined {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
    if (!saved || typeof saved !== "object") return undefined;
    // Validate like URL params, in case topics changed since they were saved.
    const choices = choicesFrom({
      grade: String(saved.grade ?? ""),
      subject: String(saved.subject ?? ""),
      topic: String(saved.topicId ?? ""),
      kind: String(saved.kind ?? ""),
      focus: String(saved.focus ?? ""),
      lang: String(saved.language ?? ""),
    });
    return choices.grade ? choices : undefined;
  } catch {
    return undefined;
  }
}

export function GenerateForm({
  initial = defaultChoices,
  fromAddress = false,
  usage,
}: {
  initial?: FormChoices;
  // Choices from a library link win over remembered ones.
  fromAddress?: boolean;
  usage?: Usage;
}) {
  const [state, formAction, pending] = useActionState(generateWorksheet, initialState);
  // Edits to the generated sheet, so printing picks them up.
  const [edited, setEdited] = useState<{ from: GenerateState; worksheet: Worksheet } | null>(null);
  const worksheet = edited?.from === state ? edited.worksheet : state.worksheet;
  const remaining = state.remainingToday !== undefined ? state.remainingToday : usage?.remaining;
  const premium = usage?.premium ?? false;
  const atLimit = Boolean(state.limitReached) || remaining === 0;
  const [grade, setGrade] = useState(initial.grade);
  const [subject, setSubject] = useState<SubjectId>(initial.subject);
  const [topicId, setTopicId] = useState(initial.topicId);
  const [kind, setKind] = useState<ResourceKind>(initial.kind);
  const [focus, setFocus] = useState(initial.focus);
  const [language, setLanguage] = useState<Language>(initial.language);
  const [shareWithCommunity, setShareWithCommunity] = useState(true);
  const restored = useRef(false);

  useEffect(() => {
    if (!fromAddress) {
      const saved = rememberedChoices();
      if (saved) {
        // localStorage isn't available during SSR, so restore after mount to
        // avoid a hydration mismatch.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setGrade(saved.grade);
        setSubject(saved.subject);
        setTopicId(saved.topicId);
        setKind(saved.kind);
        setFocus(saved.focus);
        setLanguage(saved.language);
      }
    }
    restored.current = true;
  }, [fromAddress]);

  useEffect(() => {
    if (!restored.current) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ grade, subject, topicId, kind, focus, language }));
    } catch {
      // localStorage can throw (e.g. private browsing).
    }
  }, [grade, subject, topicId, kind, focus, language]);

  // Call the action ourselves: React 19 resets the form after an action, which
  // would clear every choice.
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(() => formAction(data));
  }

  function resetChoices() {
    setGrade(defaultChoices.grade);
    setSubject(defaultChoices.subject);
    setTopicId("");
    setKind(defaultChoices.kind);
    setFocus("");
    setLanguage("en");
    setShareWithCommunity(true);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {}
    window.history.replaceState(null, "", "/generate");
  }
  const changed =
    grade !== defaultChoices.grade || subject !== defaultChoices.subject || topicId !== "" || kind !== defaultChoices.kind || language !== "en";

  const subjects = subjectsForGrade(grade);
  const topics = topicsFor(grade, subject);
  const topic = findTopic(grade, subject, topicId);
  const kinds = kindsFor(subject);
  const note = courseFor(grade, subject)?.note;
  const kindName = resourceKinds[kind].name.toLowerCase();

  // Each choice resets the ones after it, because the options depend on it.
  function changeGrade(newGrade: number) {
    setGrade(newGrade);
    const available = subjectsForGrade(newGrade);
    if (!available.includes(subject)) changeSubject(available[0]);
    setTopicId("");
    setFocus("");
  }

  function changeSubject(newSubject: SubjectId) {
    setSubject(newSubject);
    setTopicId("");
    setFocus("");
    if (!kindsFor(newSubject).includes(kind)) setKind("worksheet");
  }

  // Mirror the choices in the URL so a refresh or a shared link keeps them.
  useEffect(() => {
    if (!topicId && !window.location.search) return;
    const url = topicId
      ? generateHref({ grade, subject, topicId, kind, focus: focus || undefined, language: isBilingualSubject(subject) ? language : undefined })
      : `/generate?${new URLSearchParams({ grade: String(grade), subject })}`;
    if (url !== window.location.pathname + window.location.search) {
      window.history.replaceState(null, "", url);
    }
  }, [grade, subject, topicId, kind, focus, language]);

  return (
    <>
      <div className="grid items-start gap-8 lg:grid-cols-[23rem_1fr] print:hidden">
        <form onSubmit={submit} className="card flex flex-col gap-6 p-5 sm:p-6 lg:sticky lg:top-24">
          {changed && (
            <div className="-mb-2 flex items-center justify-between gap-3 text-xs text-muted">
              <span>Your choices are saved for next time.</span>
              <button type="button" onClick={resetChoices} className="link shrink-0 text-sm">
                Reset choices
              </button>
            </div>
          )}
          <fieldset className="flex flex-col gap-2.5">
            <legend className="mb-2.5 font-display text-lg font-bold text-ink">Grade</legend>
            <div className="grid grid-cols-4 gap-2">
              {grades.map((g) => (
                <label key={g} className="choice py-2.5 font-display text-base">
                  <input
                    type="radio"
                    name="grade"
                    value={g}
                    checked={grade === g}
                    onChange={() => changeGrade(g)}
                    className="sr-only"
                  />
                  {g}
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="flex flex-col gap-2.5">
            <legend className="mb-2.5 font-display text-lg font-bold text-ink">Subject</legend>
            <div className="grid grid-cols-2 gap-2">
              {subjects.map((s) => (
                <label key={s} className="choice justify-start px-3 text-left">
                  <input
                    type="radio"
                    name="subject"
                    value={s}
                    checked={subject === s}
                    onChange={() => changeSubject(s)}
                    className="sr-only"
                  />
                  <SubjectIcon subject={s} className="h-5 w-5 shrink-0" />
                  <span className="leading-tight">{subjectStyles[s].short}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <label className="flex flex-col gap-2.5">
            <span className="flex items-baseline justify-between">
              <span className="font-display text-lg font-bold text-ink">Topic</span>
              <span className="text-xs text-muted">{topics.length} topics</span>
            </span>
            <select
              name="topic"
              value={topicId}
              onChange={(e) => {
                setTopicId(e.target.value);
                setFocus("");
              }}
              required
              className="input cursor-pointer"
            >
              <option value="" disabled>
                Choose a topic
              </option>
              {groupByStrand(topics).map(([strand, strandTopics]) => (
                <optgroup key={strand} label={strand}>
                  {strandTopics.map((topic) => (
                    <option key={topic.id} value={topic.id}>
                      {topic.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            {note && <span className="text-xs leading-snug text-muted">{note}</span>}
          </label>

          {topic && topic.subtopics.length > 0 && (
            <label className="flex flex-col gap-2.5">
              <span className="font-display text-lg font-bold text-ink">
                Focus <span className="font-sans text-sm font-normal text-muted">(optional)</span>
              </span>
              <select name="focus" value={focus} onChange={(e) => setFocus(e.target.value)} className="input cursor-pointer">
                <option value="">The whole topic</option>
                {topic.subtopics.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            </label>
          )}

          {isBilingualSubject(subject) && (
            <fieldset className="flex flex-col gap-2.5">
              <legend className="mb-2.5 font-display text-lg font-bold text-ink">Language</legend>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    ["en", "English"],
                    ["fr", "Français"],
                  ] as [Language, string][]
                ).map(([value, label]) => (
                  <label key={value} lang={value} className="choice px-3">
                    <input
                      type="radio"
                      name="language"
                      value={value}
                      checked={language === value}
                      onChange={() => setLanguage(value)}
                      className="sr-only"
                    />
                    {label}
                  </label>
                ))}
              </div>
              <p className="text-xs leading-snug text-muted">
                {language === "fr"
                  ? "Everything is written in French, with French subject vocabulary, for French Immersion classes."
                  : "Choose Français to make it for a French Immersion class."}
              </p>
            </fieldset>
          )}

          <fieldset className="flex flex-col gap-2.5">
            <legend className="mb-2.5 font-display text-lg font-bold text-ink">What to make</legend>
            <div className="grid grid-cols-2 gap-2">
              {kinds.map((k) => (
                <label key={k} className="choice justify-start px-3 text-left leading-tight">
                  <input
                    type="radio"
                    name="kind"
                    value={k}
                    checked={kind === k}
                    onChange={() => setKind(k)}
                    className="sr-only"
                  />
                  {resourceKinds[k].name}
                </label>
              ))}
            </div>
            <p className="text-xs leading-snug text-muted">
              {resourceKinds[kind].description} {kind === "slides" ? "Download it as PowerPoint." : "Answer key included."}
            </p>
          </fieldset>

          <div className="flex items-start gap-3 rounded-2xl border-2 border-line bg-white p-3.5">
            <input type="hidden" name="visibility" value={shareWithCommunity ? "community" : "private"} />
            <Switch
              checked={shareWithCommunity}
              onChange={setShareWithCommunity}
              aria-labelledby="share-label"
              aria-describedby="share-note"
            />
            <div className="min-w-0">
              <p id="share-label" className="text-sm font-medium text-ink">
                Share with the Premium community
              </p>
              <p id="share-note" className="text-xs leading-snug text-muted">
                {shareWithCommunity
                  ? "Premium members can view and download it in the community library. Your name and email aren't shown. Don't include students' names."
                  : "Only you can see it. You can share it later from My worksheets."}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-3 border-t-2 border-line pt-5">
            <button type="submit" disabled={pending || !topicId || atLimit} className="btn-primary w-full py-3 text-base">
              <SparkleWandIcon className="h-5 w-5" />
              {pending ? `Writing your ${kindName}…` : atLimit ? "Today's free limit reached" : `Make ${kindName}`}
            </button>
            {!topicId && !pending && !atLimit && (
              <p className="text-center text-xs text-muted">Choose a topic to continue.</p>
            )}
            {typeof remaining === "number" && <DailyMeter remaining={remaining} />}
            {remaining === null && premium && <PremiumMeter />}
          </div>
        </form>

        <section aria-label="Your worksheet" aria-busy={pending} className="flex min-w-0 flex-col gap-4">
            {/* Announce a summary instead of the whole worksheet. */}
            <p role="status" className="sr-only">
              {pending
                ? `Writing your ${kindName}. This usually takes 20 to 40 seconds.`
                : state.worksheet || state.deck
                  ? `Your ${kindName} is ready: ${(state.worksheet ?? state.deck)!.title}.`
                  : ""}
            </p>
          {pending ? (
            <GeneratingSheet />
          ) : (state.worksheet || state.deck) && state.meta ? (
            <>
              {remaining === 0 && <UpgradeBanner />}
              {/* New key per result resets the editor, answer key switch and slide position. */}
              {state.deck ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <SavedNote saved={Boolean(state.savedId)} shared={state.shared} what="lesson" />
                    <WorksheetActions worksheetId={state.savedId} slides />
                  </div>
                  <DeckView key={state.savedId ?? state.deck.title} deck={state.deck} meta={state.meta} />
                </>
              ) : (
                state.worksheet && (
                  <EditableWorksheet
                    key={state.savedId ?? state.worksheet.title}
                    worksheet={state.worksheet}
                    meta={state.meta}
                    worksheetId={state.savedId}
                    start={<SavedNote saved={Boolean(state.savedId)} shared={state.shared} what="worksheet" />}
                    onSaved={(w) => setEdited({ from: state, worksheet: w })}
                    printable={false}
                  />
                )
              )}
            </>
          ) : state.limitReached || (atLimit && !state.error) ? (
            <LimitReached />
          ) : (
            <>
              {state.error && (
                  <p role="alert" className="alert alert-error">
                    {state.error}
                  </p>
                )}
              <EmptyPreview />
            </>
          )}
        </section>
      </div>

      {state.meta && !pending && (state.worksheet || state.deck) && (
        <div className="hidden print:block">
          {state.deck ? (
            <PrintableDeck deck={state.deck} meta={state.meta} />
          ) : (
            worksheet && <PrintableWorksheet worksheet={worksheet} meta={state.meta} />
          )}
        </div>
      )}
    </>
  );
}

function groupByStrand(topics: Topic[]): [string, Topic[]][] {
  const groups = new Map<string, Topic[]>();
  for (const topic of topics) {
    groups.set(topic.strand, [...(groups.get(topic.strand) ?? []), topic]);
  }
  return [...groups];
}

function DailyMeter({ remaining }: { remaining: number }) {
  const left = Math.max(0, remaining);
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-3 text-xs text-muted">
        <span>{left === 1 ? "1 free resource left today" : `${left} free resources left today`}</span>
        <span aria-hidden className="flex gap-1">
          {Array.from({ length: DAILY_LIMIT }, (_, i) => (
            <span key={i} className={`h-1.5 w-1.5 rounded-full ${i < left ? "bg-violet" : "bg-line"}`} />
          ))}
        </span>
      </div>
      {left <= 3 && (
        <Link href="/premium" className="link self-start text-xs">
          Need more? Premium is unlimited
        </Link>
      )}
    </div>
  );
}

function SavedNote({ saved, shared, what }: { saved: boolean; shared?: boolean; what: string }) {
  return saved ? (
    <p className="flex flex-wrap items-center gap-2 text-sm text-ink">
      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-violet text-white">
        <CheckIcon className="h-3.5 w-3.5" />
      </span>
      <span>
        Saved to{" "}
        <Link href="/worksheets" className="link">
          My worksheets
        </Link>
        {shared && (
          <>
            {" "}
            and shared with the{" "}
            <Link href="/community" className="link">
              community
            </Link>
          </>
        )}
      </span>
    </p>
  ) : (
    <p className="alert alert-warning">This {what} couldn&apos;t be saved, but you can still use it below.</p>
  );
}

function PremiumMeter() {
  return (
    <p className="flex items-center justify-center gap-2 text-xs text-royal">
      <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-royal" />
      Premium: unlimited worksheets and lessons
    </p>
  );
}

function LimitReached() {
  return (
    <div role="status" className="flex min-h-[26rem] flex-col items-center justify-center gap-5 rounded-3xl border-2 border-lilac bg-paper p-8 text-center">
      <div aria-hidden className="flex gap-1.5">
        {Array.from({ length: DAILY_LIMIT }, (_, i) => (
          <span key={i} className="h-2.5 w-2.5 rounded-full bg-violet" />
        ))}
      </div>
      <div className="flex max-w-md flex-col gap-2">
        <h2 className="font-display text-2xl font-bold text-ink">You&apos;ve made {DAILY_LIMIT} resources today</h2>
        <p className="text-muted">
          That&apos;s today&apos;s free limit. It resets at midnight (Toronto time), or you can keep going now with
          Premium: unlimited worksheets, tests and slideshow lessons for {PREMIUM_PRICE_LABEL}.
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Link href="/premium" className="btn-primary">
          Upgrade to Premium
        </Link>
        <Link href="/worksheets" className="btn-secondary">
          My worksheets
        </Link>
      </div>
      <p className="text-xs text-muted">Cancel anytime. Everything you&apos;ve made stays yours either way.</p>
    </div>
  );
}

function UpgradeBanner() {
  return (
    <p className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-lilac bg-lilac/15 px-4 py-3 text-sm text-ink">
      <span>That was your last free resource today. Premium makes it unlimited for {PREMIUM_PRICE_LABEL}.</span>
      <Link href="/premium" className="btn-secondary text-sm">
        See Premium
      </Link>
    </p>
  );
}

function EmptyPreview() {
  return (
    <div className="dotted flex min-h-[26rem] flex-col items-center justify-center gap-5 rounded-3xl border-2 border-dashed border-lilac bg-paper p-8 text-center">
      <div aria-hidden className="relative h-32 w-28">
        <div className="absolute inset-0 rotate-[-7deg] rounded-xl bg-lilac/60" />
        <div className="absolute inset-0 rotate-[4deg] rounded-xl bg-blush/50" />
        <div className="absolute inset-0 flex flex-col gap-2 rounded-xl border-2 border-line bg-white p-3">
          <div className="h-2.5 w-3/4 rounded-full bg-violet/40" />
          <div className="h-1.5 w-full rounded-full bg-line" />
          <div className="mt-2 flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full border-2 border-lilac" />
            <span className="h-1.5 w-2/3 rounded-full bg-line" />
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full border-2 border-lilac" />
            <span className="h-1.5 w-1/2 rounded-full bg-line" />
          </div>
        </div>
        <Sparkle className="absolute -top-3 -right-4 h-7 w-7 text-orchid" />
      </div>
      <div className="flex max-w-xs flex-col gap-1">
        <p className="font-display text-xl font-bold text-balance text-ink">Your worksheet will appear here</p>
        <p className="text-sm text-muted">
          Pick a grade, subject and topic, then choose a worksheet, slideshow lesson, quiz, test,
          study notes or reading. Worksheets come with an answer key; lessons with speaker notes.
        </p>
      </div>
    </div>
  );
}

function GeneratingSheet() {
  return (
    <div className="flex flex-col gap-3">
      <p className="flex items-center gap-2 text-sm text-ink">
        <Sparkle className="h-4 w-4 animate-spin text-orchid [animation-duration:2.5s]" />
        Writing it now. This usually takes 20 to 40 seconds.
      </p>
      <div className="card flex flex-col gap-4 p-8 sm:px-10">
        <div className="skeleton h-7 w-2/3" />
        <div className="skeleton h-4 w-1/2" />
        {[0, 1, 2].map((i) => (
          <div key={i} className="mt-4 flex flex-col gap-3">
            <div className="skeleton h-4 w-5/6" />
            <div className="grid grid-cols-2 gap-3 pl-6">
              <div className="skeleton h-3.5 w-3/4" />
              <div className="skeleton h-3.5 w-2/3" />
              <div className="skeleton h-3.5 w-1/2" />
              <div className="skeleton h-3.5 w-3/5" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
