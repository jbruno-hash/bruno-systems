// Made-up Spring 2027 sections for testing, copied from "Sample sections for
// Spring 2027" in specs/v1-spec.md. Not Gonzaga's real schedule.
import type { Course, Section } from "@/lib/types";

/** The date this sample section data was last updated (NFR-3). Saved as section.data_as_of. */
export const SECTIONS_DATA_AS_OF = "2026-11-15";

export const COURSES: Course[] = [
  { code: "BFIN 322", title: "Intermediate Finance", credits: 3 },
  { code: "BFIN 367", title: "Financial Reporting and Analysis", credits: 3 },
  { code: "BFIN 422", title: "Investment Analysis", credits: 3 },
  { code: "BFIN 423", title: "Financial Management Cases", credits: 3 },
  { code: "BFIN 324", title: "Financial Modeling", credits: 3 },
  { code: "BFIN 426", title: "Mergers and Acquisitions", credits: 3 },
  { code: "BMIS 301", title: "Sys Analysis & Design w/Prog", credits: 3 },
  { code: "BMIS 302", title: "Database Management & Analysis", credits: 3 },
  { code: "BMIS 342", title: "Data Analytics for Business", credits: 3 },
  { code: "ECON 355", title: "Regression Analysis", credits: 3 },
  { code: "BMIS 445", title: "Analytics Practicum 1", credits: 3 },
  { code: "OPER 340", title: "Operations Management", credits: 3 },
  { code: "BUSN 481", title: "Strategic Management", credits: 3 },
];

export const SECTIONS: Section[] = [
  { courseCode: "BFIN 322", sectionId: "01", days: "MWF", startTime: "8:00 AM", endTime: "8:50 AM" },
  { courseCode: "BFIN 322", sectionId: "02", days: "MWF", startTime: "10:00 AM", endTime: "10:50 AM" },
  { courseCode: "BFIN 322", sectionId: "03", days: "TR", startTime: "1:15 PM", endTime: "2:30 PM" },

  { courseCode: "BFIN 367", sectionId: "01", days: "TR", startTime: "9:25 AM", endTime: "10:40 AM" },
  { courseCode: "BFIN 367", sectionId: "02", days: "MWF", startTime: "1:10 PM", endTime: "2:00 PM" },

  { courseCode: "BFIN 422", sectionId: "01", days: "MWF", startTime: "10:00 AM", endTime: "10:50 AM" },
  { courseCode: "BFIN 422", sectionId: "02", days: "TR", startTime: "4:30 PM", endTime: "5:45 PM" },

  { courseCode: "BFIN 423", sectionId: "01", days: "TR", startTime: "1:15 PM", endTime: "2:30 PM" },
  { courseCode: "BFIN 423", sectionId: "02", days: "MW", startTime: "5:45 PM", endTime: "7:00 PM" },

  // Only section; tests "Only section offered"
  { courseCode: "BFIN 324", sectionId: "01", days: "TR", startTime: "7:30 AM", endTime: "8:45 AM" },

  // BFIN 426 has no sections; tests "isn't offered next term"

  { courseCode: "BMIS 301", sectionId: "01", days: "MWF", startTime: "9:00 AM", endTime: "9:50 AM" },
  { courseCode: "BMIS 301", sectionId: "02", days: "TR", startTime: "2:40 PM", endTime: "3:55 PM" },

  { courseCode: "BMIS 302", sectionId: "01", days: "MWF", startTime: "11:00 AM", endTime: "11:50 AM" },
  { courseCode: "BMIS 302", sectionId: "02", days: "TR", startTime: "9:25 AM", endTime: "10:40 AM" },

  { courseCode: "BMIS 342", sectionId: "01", days: "MWF", startTime: "12:00 PM", endTime: "12:50 PM" },
  { courseCode: "BMIS 342", sectionId: "02", days: "TR", startTime: "4:30 PM", endTime: "5:45 PM" },

  { courseCode: "ECON 355", sectionId: "01", days: "MWF", startTime: "8:00 AM", endTime: "8:50 AM" },
  { courseCode: "ECON 355", sectionId: "02", days: "TR", startTime: "10:50 AM", endTime: "12:05 PM" },

  // Only section; tests missed preferences
  { courseCode: "BMIS 445", sectionId: "01", days: "W", startTime: "6:00 PM", endTime: "8:30 PM" },

  { courseCode: "OPER 340", sectionId: "01", days: "MWF", startTime: "2:10 PM", endTime: "3:00 PM" },

  { courseCode: "BUSN 481", sectionId: "01", days: "TR", startTime: "9:25 AM", endTime: "10:40 AM" },
  { courseCode: "BUSN 481", sectionId: "02", days: "MWF", startTime: "3:10 PM", endTime: "4:00 PM" },
];

/** Every Spring 2027 section of one course. Empty when the course isn't offered next term. */
export function sectionsFor(courseCode: string): Section[] {
  return SECTIONS.filter((s) => s.courseCode === courseCode);
}

/** The course's title and credits, or undefined when it isn't in the sample data. */
export function findCourse(courseCode: string): Course | undefined {
  return COURSES.find((c) => c.code === courseCode);
}

/** A short name for one section, e.g. "BMIS 445-01". */
export function sectionName(section: Section): string {
  return `${section.courseCode}-${section.sectionId}`;
}
