// Reads the class-times file (sections_spring2027.csv) into Sections.
// Kept on its own so a newer sections file with the same columns can be dropped in:
// change SECTIONS_FILE (and SECTIONS_TERM if the term changes) and nothing else.
import { formatTime } from "@/lib/time";
import type { Meeting, Section } from "@/lib/types";
import { parseCsv } from "./csv";

/** The sections file inside data/gonzaga_business_data. */
export const SECTIONS_FILE = "sections_spring2027.csv";
/** The term the sections file is for. Every row's `term` column must match it. */
export const SECTIONS_TERM = "Spring 2027";

export const SECTION_COLUMNS = [
  "term",
  "course_code",
  "section",
  "crn",
  "title",
  "credits",
  "campus",
  "schedule_type",
  "days",
  "start_time",
  "end_time",
  "location",
  "instructor",
  "level",
];

/** "13:50" -> "1:50 PM". Returns null for a blank or badly written time. */
export function from24Hour(value: string): Meeting["startTime"] | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour > 23 || minute > 59) return null;
  return formatTime(hour * 60 + minute);
}

/**
 * One Section per CRN. Rows with the same CRN become one section with several meetings.
 * A row without days, start and end (online, internship, or only part filled in) adds no meeting,
 * so that section can never conflict with anything.
 */
export function parseSections(text: string): Section[] {
  const rows = parseCsv(text, SECTIONS_FILE, SECTION_COLUMNS);
  const byCrn = new Map<string, Section>();
  const problems: string[] = [];

  rows.forEach((row, i) => {
    const line = i + 2; // +1 for the header, +1 to count from 1
    if (row.term !== SECTIONS_TERM) problems.push(`line ${line}: term "${row.term}" isn't ${SECTIONS_TERM}`);
    if (!row.crn) problems.push(`line ${line}: no CRN`);

    let section = byCrn.get(row.crn);
    if (!section) {
      section = {
        courseCode: row.course_code,
        sectionId: row.section,
        crn: row.crn,
        title: row.title,
        credits: Number(row.credits) || 0,
        campus: row.campus,
        level: row.level === "graduate" ? "graduate" : "undergraduate",
        scheduleType: row.schedule_type,
        instructor: row.instructor,
        meetings: [],
      };
      byCrn.set(row.crn, section);
    } else if (section.courseCode !== row.course_code) {
      problems.push(`line ${line}: CRN ${row.crn} is used for both ${section.courseCode} and ${row.course_code}`);
    }

    const start = from24Hour(row.start_time);
    const end = from24Hour(row.end_time);
    if (row.days && start && end) {
      section.meetings.push({ days: row.days, startTime: start, endTime: end, location: row.location });
    }
    if (row.instructor && !section.instructor.split("; ").includes(row.instructor)) {
      section.instructor = section.instructor ? `${section.instructor}; ${row.instructor}` : row.instructor;
    }
  });

  if (problems.length > 0) {
    throw new Error(`${SECTIONS_FILE} has problems:\n- ${problems.slice(0, 20).join("\n- ")}`);
  }
  return [...byCrn.values()];
}
