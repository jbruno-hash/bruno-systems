"use client";
// Left sidebar on the results screen (spec "Results screen"): four buttons, each showing its
// current value. Each one opens a small pop-up for quick edits (Tasks 34–38).
import { creditText, totalCredits } from "@/lib/nextTerm";
import { progressFor } from "@/lib/requirements";
import type { AppData } from "@/state/appData";

export type PopupKind = "courses" | "credits" | "requirements" | "preferences";

/** What each button shows, from the saved data. */
export function sidebarValues(data: AppData): Record<PopupKind, string> {
  const { plan, limits } = data;
  const count = plan.pickedCourseCodes.length;
  const progress = progressFor(data.profile, data.taken);
  const hard = limits.filter((l) => l.kind === "hard").length;
  return {
    courses: `${count} course${count === 1 ? "" : "s"}`,
    credits: creditText(totalCredits(plan.pickedCourseCodes, plan.studyingInFlorence), plan.creditTarget),
    requirements: `${progress.left} left over ${progress.terms} term${progress.terms === 1 ? "" : "s"}`,
    preferences: `${hard} never · ${limits.length - hard} prefer`,
  };
}

export const POPUP_TITLES: Record<PopupKind, string> = {
  courses: "Course picker",
  credits: "Credit total",
  requirements: "Requirements left",
  preferences: "Preferences",
};

const ICONS: Record<PopupKind, string> = { courses: "📚", credits: "🎯", requirements: "✅", preferences: "🕘" };

export default function Sidebar({ data, onOpen }: { data: AppData; onOpen: (kind: PopupKind) => void }) {
  const values = sidebarValues(data);
  return (
    <nav aria-label="Quick edits" className="grid grid-cols-2 gap-2 lg:grid-cols-1">
      {(Object.keys(POPUP_TITLES) as PopupKind[]).map((kind) => (
        <button
          key={kind}
          onClick={() => onOpen(kind)}
          className="flex flex-col items-start rounded-xl border border-line bg-surface px-3 py-2.5 text-left hover:border-accent hover:bg-accent-soft"
        >
          <span className="text-xs font-semibold text-muted">
            <span aria-hidden="true">{ICONS[kind]} </span>
            {POPUP_TITLES[kind]}
          </span>
          <span className="text-sm font-bold" data-testid={`sidebar-${kind}`}>
            {values[kind]}
          </span>
        </button>
      ))}
    </nav>
  );
}
