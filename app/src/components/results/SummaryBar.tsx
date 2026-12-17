// The line under the header on the results screen (like Mockup 3's top bar):
// courses, credits, and limits at a glance, with a link back to setup.
import Link from "next/link";
import { creditText, totalCredits } from "@/lib/nextTerm";
import type { NextTermPlan, TimeLimit } from "@/lib/types";

export default function SummaryBar({ plan, limits }: { plan: NextTermPlan; limits: TimeLimit[] }) {
  const count = plan.pickedCourseCodes.length;
  const parts = [
    `${count} course${count === 1 ? "" : "s"}`,
    creditText(totalCredits(plan.pickedCourseCodes, plan.studyingInFlorence), plan.creditTarget),
    ...limits.map((l) => `${l.kind === "hard" ? "Never" : "Prefer"}: ${l.label}`),
  ];
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-line bg-surface px-6 py-2 text-sm text-muted">
      <span data-testid="summary">{parts.join(" · ")}</span>
      <Link href="/setup" className="font-semibold text-accent hover:underline">
        Edit setup
      </Link>
    </div>
  );
}
