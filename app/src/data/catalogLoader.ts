// Reads programs.csv, requirements.csv, courses.csv, course_equivalents.csv and rules.csv into
// the app's types. The sections file has its own loader (sectionsLoader.ts).
// Each function takes the file's text, so tests can pass in small sample files.
import type {
  Course,
  Equivalent,
  MatchType,
  Program,
  ProgramRule,
  ProgramType,
  RequirementGroup,
  RuleType,
} from "@/lib/types";
import { parseCsv } from "./csv";

export const CATALOG_FILES = {
  programs: "programs.csv",
  requirements: "requirements.csv",
  courses: "courses.csv",
  equivalents: "course_equivalents.csv",
  rules: "rules.csv",
} as const;

const PROGRAM_TYPES: ProgramType[] = ["degree_core", "major", "concentration", "minor"];
const RULE_TYPES: RuleType[] = ["ALL", "CHOOSE_N", "CHOOSE_CREDITS", "TEXT"];
const MATCH_TYPES: MatchType[] = ["COURSE", "COURSE_SET", "RANGE", "UPPER_DIV_SUBJECT", "ATTRIBUTE", "TEXT"];

/** Throws one error listing every problem in a file, so they can all be fixed at once. */
function fail(file: string, problems: string[]): void {
  if (problems.length > 0) throw new Error(`${file} has problems:\n- ${problems.slice(0, 20).join("\n- ")}`);
}

export function parseCourses(text: string): Course[] {
  const rows = parseCsv(text, CATALOG_FILES.courses, [
    "course_code",
    "subject",
    "number",
    "title",
    "credits",
    "credits_min",
    "credits_max",
    "level",
    "prerequisites",
    "status",
  ]);
  return rows.map((r) => ({
    code: r.course_code,
    subject: r.subject,
    number: r.number,
    title: r.title,
    creditsText: r.credits,
    creditsMin: Number(r.credits_min) || 0,
    creditsMax: Number(r.credits_max) || 0,
    level: r.level === "graduate" ? "graduate" : "undergraduate",
    prerequisites: r.prerequisites,
    corequisites: r.corequisites ?? "",
    termsOffered: r.terms_offered ?? "",
    attributes: (r.attributes ?? "")
      .split(/[;,]/)
      .map((a) => a.trim())
      .filter(Boolean),
    status: r.status === "legacy" ? "legacy" : "active",
    replacedBy: r.replaced_by ?? "",
    businessSchool: r.business_school === "yes",
    notes: r.notes ?? "",
  }));
}

export function parseEquivalents(text: string): Equivalent[] {
  return parseCsv(text, CATALOG_FILES.equivalents, ["old_or_alt_code", "counts_as"]).map((r) => ({
    code: r.old_or_alt_code,
    countsAs: r.counts_as,
    source: r.source ?? "",
    note: r.notes ?? "",
  }));
}

export function parsePrograms(text: string): Program[] {
  const rows = parseCsv(text, CATALOG_FILES.programs, ["program_id", "name", "program_type", "verify_status"]);
  const problems: string[] = [];
  const programs = rows.map((r) => {
    if (!PROGRAM_TYPES.includes(r.program_type as ProgramType)) {
      problems.push(`${r.program_id}: unknown program_type "${r.program_type}"`);
    }
    return {
      id: r.program_id,
      name: r.name,
      type: r.program_type as ProgramType,
      parentId: r.parent_program_id ?? "",
      creditsRequired: r.credits_required ?? "",
      availableTo: r.available_to ?? "",
      secondConcentrationOnly: r.second_concentration_only === "yes",
      catalogUrl: r.catalog_url ?? "",
      verify: r.verify_status === "VERIFY",
      notes: r.notes ?? "",
    };
  });
  fail(CATALOG_FILES.programs, problems);
  return programs;
}

/** "3" -> {3, 3}; "0-6" -> {0, 6}; blank -> null. */
function creditRange(text: string): { min: number; max: number } | null {
  const match = /^(\d+)(?:-(\d+))?$/.exec(text);
  if (!match) return null;
  return { min: Number(match[1]), max: Number(match[2] ?? match[1]) };
}

/** The course codes an option names: one for COURSE, each part of "ENVS 103 + ENVS 103L" for COURSE_SET. */
export function optionCodes(text: string, matchType: MatchType): string[] {
  if (matchType === "COURSE") return [text];
  if (matchType === "COURSE_SET") return text.split("+").map((c) => c.trim());
  return [];
}

/** Puts rows with the same program_id + group_id together, keeping the file's order. */
export function parseRequirements(text: string): RequirementGroup[] {
  const rows = parseCsv(text, CATALOG_FILES.requirements, [
    "program_id",
    "group_id",
    "group_label",
    "rule_type",
    "choose_count",
    "credits_required",
    "option",
    "match_type",
  ]);
  const problems: string[] = [];
  const groups = new Map<string, RequirementGroup>();

  rows.forEach((r, i) => {
    const line = i + 2;
    const rule = r.rule_type as RuleType;
    const matchType = r.match_type as MatchType;
    if (!RULE_TYPES.includes(rule)) problems.push(`line ${line}: unknown rule_type "${r.rule_type}"`);
    if (!MATCH_TYPES.includes(matchType)) problems.push(`line ${line}: unknown match_type "${r.match_type}"`);
    if (rule === "CHOOSE_N" && !(Number(r.choose_count) > 0)) problems.push(`line ${line}: CHOOSE_N needs a choose_count`);
    if (rule === "CHOOSE_CREDITS" && !creditRange(r.credits_required)) {
      problems.push(`line ${line}: CHOOSE_CREDITS needs credits_required like "3" or "0-6"`);
    }

    const key = `${r.program_id}/${r.group_id}`;
    let group = groups.get(key);
    if (!group) {
      group = {
        programId: r.program_id,
        groupId: r.group_id,
        label: r.group_label,
        rule,
        chooseCount: r.choose_count ? Number(r.choose_count) : null,
        credits: creditRange(r.credits_required),
        options: [],
      };
      groups.set(key, group);
    }
    group.options.push({ text: r.option, matchType, codes: optionCodes(r.option, matchType), note: r.notes ?? "" });
  });

  fail(CATALOG_FILES.requirements, problems);
  return [...groups.values()];
}

export function parseRules(text: string): ProgramRule[] {
  return parseCsv(text, CATALOG_FILES.rules, ["rule_id", "applies_to", "rule", "type"]).map((r) => ({
    id: r.rule_id,
    appliesTo: r.applies_to,
    text: r.rule,
    type: r.type === "check" ? "check" : "info",
  }));
}
