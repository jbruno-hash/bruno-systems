"use client";
// "Add another course": any course from the catalog (a University Core class, an elective, ...),
// added to next term's plan and scheduled with its real Spring 2027 sections.
import { courseLabel } from "@/data/catalog";
import CourseSearch from "./CourseSearch";

interface Props {
  courses: string[];
  taken: string[];
  onAdd: (code: string) => void;
  onRemove: (code: string) => void;
}

export default function ManualCourses({ courses, taken, onAdd, onRemove }: Props) {
  return (
    <section className="mt-6 rounded-xl border border-line p-4" aria-label="Add another course">
      <h2 className="font-bold">Add another course</h2>
      <p className="text-sm text-muted">
        Need a University Core class or an elective? Search every Gonzaga course. It&apos;s added to next term.
      </p>
      <CourseSearch label="Course code or title" added={courses} taken={taken} onAdd={onAdd} />
      {courses.length > 0 && (
        <ul className="mt-3 flex flex-col gap-1.5">
          {courses.map((code) => (
            <li key={code} className="flex items-center justify-between rounded-lg bg-page px-3 py-1.5 text-sm">
              <span>{courseLabel(code)}</span>
              <button onClick={() => onRemove(code)} aria-label={`Remove ${code}`} className="px-1 text-lg leading-none text-muted hover:text-bad">
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
