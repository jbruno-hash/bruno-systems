"use client";
// The sidebar pop-ups (S3-13). Each one edits a draft copy of the saved data, reusing a setup
// step's form. Save checks the draft, writes it, and closes; Cancel throws the draft away.
import { type ReactNode, useState } from "react";
import ChecklistStep from "@/components/wizard/ChecklistStep";
import LimitsStep from "@/components/wizard/LimitsStep";
import ManualCourses from "@/components/wizard/ManualCourses";
import NextTermStep, { CreditTarget } from "@/components/wizard/NextTermStep";
import { checkNextTermStep } from "@/components/wizard/nextTermChecks";
import { type CheckResult, type ProblemAction, problemsFrom } from "@/components/wizard/steps";
import { setPicked } from "@/lib/nextTerm";
import { unsupportedPrograms } from "@/lib/setupChecks";
import type { AppData } from "@/state/appData";
import { getData, updateData } from "@/state/store";
import Popup from "./Popup";
import { POPUP_TITLES, type PopupKind } from "./Sidebar";

/** The parts of the saved data the pop-ups work with. Profile is read-only here. */
export type Draft = Pick<AppData, "plan" | "taken" | "limits" | "manualCourses" | "profile">;
export type ChangeDraft = (change: Partial<Draft> | ((d: Draft) => Partial<Draft>)) => void;

/** What one pop-up shows, and what stops it from saving. */
interface Editor {
  body: (draft: Draft, change: ChangeDraft) => ReactNode;
  check?: (draft: Draft, accepted: string[], change: ChangeDraft) => CheckResult;
}

const EDITORS: Record<PopupKind, Editor> = {
  // Step 4's form and checks (S3-1 to S3-5). "Remove it" takes the course out of the draft only.
  courses: {
    body: (d, change) => (
      <NextTermStep profile={d.profile} taken={d.taken} manualCourses={d.manualCourses} plan={d.plan} onChange={(plan) => change({ plan })} />
    ),
    check: (d, accepted, change) =>
      checkNextTermStep(d, accepted, (code) => change((old) => ({ plan: setPicked(old.plan, code, false) }))),
  },
  // The credit target and running total, with step 4's credit checks (S3-2, S3-3).
  credits: {
    body: (d, change) => (
      <>
        <CreditTarget plan={d.plan} onChange={(plan) => change({ plan })} />
        <p className="mt-3 text-sm text-muted">
          Picked: {d.plan.pickedCourseCodes.length > 0 ? d.plan.pickedCourseCodes.join(", ") : "nothing yet"}
        </p>
      </>
    ),
    check: (d, accepted) => checkNextTermStep(d, accepted),
  },
  // Step 3's checklist with its live "left over N terms" count (S1-2). On the unsupported-program
  // path it shows the add-by-hand box instead, and an added course is picked for next term, as in step 3.
  requirements: {
    body: (d, change) => {
      const unsupported = unsupportedPrograms(d.profile);
      return (
        <ChecklistStep profile={d.profile} taken={d.taken} onChange={(taken) => change({ taken })}>
          {unsupported.length > 0 && (
            <ManualCourses
              programs={unsupported}
              courses={d.manualCourses}
              onAdd={(code) =>
                change((old) => ({
                  manualCourses: [...old.manualCourses, code],
                  plan: { ...old.plan, pickedCourseCodes: [...old.plan.pickedCourseCodes.filter((c) => c !== code), code] },
                }))
              }
              onRemove={(code) =>
                change((old) => ({
                  manualCourses: old.manualCourses.filter((c) => c !== code),
                  plan: { ...old.plan, pickedCourseCodes: old.plan.pickedCourseCodes.filter((c) => c !== code) },
                }))
              }
            />
          )}
        </ChecklistStep>
      );
    },
  },
  // Step 5's Never and Prefer lists and form (S2-1 to S2-3).
  preferences: {
    body: (d, change) => <LimitsStep limits={d.limits} onChange={(limits) => change({ limits })} addedWord="Added" />,
  },
};

interface Props {
  kind: PopupKind;
  onClose: () => void;
  /** Called after Save writes the draft, so the results screen rebuilds. */
  onSaved: () => void;
}

export default function QuickEdit({ kind, onClose, onSaved }: Props) {
  // The draft starts as a copy of the saved data when the pop-up opens.
  const [draft, setDraft] = useState<Draft>(() => {
    const { plan, taken, limits, manualCourses, profile } = getData();
    return structuredClone({ plan, taken, limits, manualCourses, profile });
  });
  const [triedSave, setTriedSave] = useState(false);
  const [accepted, setAccepted] = useState<string[]>([]);
  const change: ChangeDraft = (c) => setDraft((old) => ({ ...old, ...(typeof c === "function" ? c(old) : c) }));
  const editor = EDITORS[kind];
  const problemsFor = (ids: string[]) => problemsFrom(editor.check?.(draft, ids, change));

  function save(ids = accepted) {
    if (problemsFor(ids).length > 0) {
      setTriedSave(true);
      return;
    }
    updateData({ plan: draft.plan, taken: draft.taken, limits: draft.limits, manualCourses: draft.manualCourses });
    onSaved();
    onClose();
  }

  function runAction(action: ProblemAction) {
    if (action.kind === "accept") {
      const ids = [...accepted, action.id];
      setAccepted(ids);
      save(ids); // e.g. "Keep these courses": save unless something else is wrong
    } else if (action.kind === "dismiss") {
      setTriedSave(false);
    } else {
      action.run();
    }
  }

  return (
    <Popup
      title={POPUP_TITLES[kind]}
      onSave={() => save()}
      onCancel={onClose}
      problems={triedSave ? problemsFor(accepted) : []}
      onAction={runAction}
    >
      {editor.body(draft, change)}
    </Popup>
  );
}
