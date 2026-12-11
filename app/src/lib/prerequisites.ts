// Do a course's prerequisites look met? Reads the course codes out of the catalog's text, e.g.
// "(ACCT 260 with a minimum grade of D or HONS 260 with a minimum grade of D) and BFIN 320 ...",
// and checks them against the courses taken. Grades, class standing and other conditions are
// ignored, so the answer is "looks met", not a promise. "See Zagweb" means the catalog doesn't
// list them: the answer is "unknown" and the student is warned, not blocked.
import { getCatalog } from "@/data/catalog";

export type PrereqState = "none" | "met" | "missing" | "unknown";

export interface PrereqCheck {
  state: PrereqState;
  /** For "missing": what's still needed, e.g. "ACCT 260 or HONS 260". */
  needs: string;
  /** The catalog's text, to show as a hint. */
  text: string;
}

type Node = { code: string; concurrent: boolean } | { op: "and" | "or"; items: Node[] };

const TOKEN = /\(|\)|\band\b|\bor\b|[A-Z]{2,4} \d{3,4}[A-Z]?\b|may be taken concurrently/g;

/** Turns the text into a tree of and/or over course codes. Null when it names no course codes. */
export function parsePrereqs(text: string): Node | null {
  const tokens = text.match(TOKEN) ?? [];
  let i = 0;

  // expr := term ("or" term)* ; term := factor ("and" factor)* ; factor := code | "(" expr ")"
  const factor = (): Node | null => {
    const token = tokens[i];
    if (token === "(") {
      i++;
      const inner = expr();
      if (tokens[i] === ")") i++;
      return inner;
    }
    if (token && /^[A-Z]/.test(token)) {
      i++;
      // The catalog writes "ACCT 360 (may be taken concurrently)", sometimes without the parentheses.
      let concurrent = false;
      if (tokens[i] === "may be taken concurrently") {
        concurrent = true;
        i++;
      } else if (tokens[i] === "(" && tokens[i + 1] === "may be taken concurrently" && tokens[i + 2] === ")") {
        concurrent = true;
        i += 3;
      }
      return { code: token, concurrent };
    }
    i++; // a stray word such as a lone "and"; skip it
    return null;
  };
  const list = (op: "and" | "or", next: () => Node | null): Node | null => {
    const items: Node[] = [];
    const first = next();
    if (first) items.push(first);
    while (tokens[i] === op) {
      i++;
      const item = next();
      if (item) items.push(item);
    }
    if (items.length === 0) return null;
    return items.length === 1 ? items[0] : { op, items };
  };
  const term = () => list("and", factor);
  const expr = (): Node | null => list("or", term);

  let tree: Node | null = null;
  while (i < tokens.length && !tree) tree = expr();
  return tree;
}

/** True when the code, or a course that counts as it, is in `codes`. */
function hasCourse(codes: Set<string>, code: string): boolean {
  if (codes.has(code)) return true;
  return (getCatalog().equivalentsOf.get(code) ?? []).some((c) => codes.has(c));
}

function isMet(node: Node, taken: Set<string>, picked: Set<string>): boolean {
  if ("code" in node) return hasCourse(taken, node.code) || (node.concurrent && hasCourse(picked, node.code));
  return node.op === "and" ? node.items.every((n) => isMet(n, taken, picked)) : node.items.some((n) => isMet(n, taken, picked));
}

/** What's missing, in words: "BFIN 320", "ACCT 260 or HONS 260", "ECON 201 and ECON 202". */
function needsText(node: Node, taken: Set<string>, picked: Set<string>): string {
  if ("code" in node) return node.code;
  if (node.op === "or") return node.items.map((n) => needsText(n, taken, picked)).join(" or ");
  return node.items
    .filter((n) => !isMet(n, taken, picked))
    .map((n) => ("op" in n && n.op === "or" ? `(${needsText(n, taken, picked)})` : needsText(n, taken, picked)))
    .join(" and ");
}

/**
 * Checks one course's prerequisites against the courses taken. A prerequisite marked
 * "may be taken concurrently" also counts when it's picked for the same term.
 */
export function checkPrereqs(code: string, taken: string[], picked: string[] = []): PrereqCheck {
  const text = getCatalog().courseByCode.get(code)?.prerequisites ?? "";
  if (!text) return { state: "none", needs: "", text };
  if (/see zagweb/i.test(text)) return { state: "unknown", needs: "", text };
  const tree = parsePrereqs(text);
  if (!tree) return { state: "unknown", needs: "", text };
  const takenSet = new Set(taken);
  const pickedSet = new Set(picked);
  return isMet(tree, takenSet, pickedSet)
    ? { state: "met", needs: "", text }
    : { state: "missing", needs: needsText(tree, takenSet, pickedSet), text };
}
