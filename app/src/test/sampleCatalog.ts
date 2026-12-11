// A small sample catalog for tests: the made-up Spring 2027 sections from specs/v1-spec.md, written
// in the same CSV format as the real files and read by the same loaders. Logic tests (scheduler,
// ranking, swaps, calendar, wizard screens) use it so they can check exact cases such as
// "BFIN 324's only section is at 7:30 AM" or "BFIN 426 isn't offered". src/test/setup.ts loads it
// before every test file. Tests about the real Gonzaga data load the real CSVs (realCatalog.ts).
import { type Catalog, buildCatalog } from "@/data/catalog";
import { parseCourses, parseEquivalents, parsePrograms, parseRequirements, parseRules } from "@/data/catalogLoader";
import { SECTIONS_TERM, parseSections } from "@/data/sectionsLoader";
import { assertValidCatalog } from "@/data/validateCatalog";

export const SAMPLE_COURSES_CSV = `course_code,subject,number,title,credits,credits_min,credits_max,level,prerequisites,corequisites,terms_offered,attributes,restrictions,status,replaced_by,business_school,description,notes
BFIN 322,BFIN,322,Intermediate Finance,3,3,3,undergraduate,,,,,,active,,yes,,
BFIN 367,BFIN,367,Financial Reporting and Analysis,3,3,3,undergraduate,,,,,,active,,yes,,
BFIN 422,BFIN,422,Investment Analysis,3,3,3,undergraduate,,,,,,active,,yes,,
BFIN 423,BFIN,423,Financial Management Cases,3,3,3,undergraduate,,,,,,active,,yes,,
BFIN 324,BFIN,324,Financial Modeling,3,3,3,undergraduate,,,,,,active,,yes,,
BFIN 426,BFIN,426,Mergers and Acquisitions,3,3,3,undergraduate,,,,,,active,,yes,,
BMIS 301,BMIS,301,Sys Analysis & Design w/Prog,3,3,3,undergraduate,,,,,,active,,yes,,
BMIS 302,BMIS,302,Database Management & Analysis,3,3,3,undergraduate,,,,,,active,,yes,,
BMIS 342,BMIS,342,Data Analytics for Business,3,3,3,undergraduate,,,,,,active,,yes,,
ECON 355,ECON,355,Regression Analysis,3,3,3,undergraduate,,,,,,active,,yes,,
BMIS 445,BMIS,445,Analytics Practicum 1,3,3,3,undergraduate,,,,,,active,,yes,,
OPER 340,OPER,340,Operations Management,3,3,3,undergraduate,,,,,,active,,yes,,
BUSN 481,BUSN,481,Strategic Management,3,3,3,undergraduate,,,,,,active,,yes,,
MATH 114,MATH,114,Business Calculus,3,3,3,undergraduate,,,,,,active,,yes,,
MATH 157,MATH,157,Calculus I,3,3,3,undergraduate,,,,,,active,,yes,,
BMIS 331,BMIS,331,Problem Solving and Programming Techniques,3,3,3,undergraduate,,,,,,legacy,BMIS 301,yes,,
MGMT 355,MGMT,355,International Management,3,3,3,undergraduate,,,,BU-International,,active,,yes,,`;

export const SAMPLE_PROGRAMS_CSV = `program_id,name,program_type,parent_program_id,credits_required,available_to,second_concentration_only,catalog_url,verify_status,notes
BBA_CORE,Bachelor of Business Administration (common curriculum),degree_core,,62-66,BBA students,no,,ok,
MAJ_ACCT,Accounting,major,BBA_CORE,21,BBA students,no,,ok,
MAJ_BUAD,Business Administration,major,BBA_CORE,18-21,BBA students,no,,ok,
CON_BUAN,Business Analytics,concentration,MAJ_BUAD,15,Business Administration majors,no,,VERIFY,Built from the PDF.
CON_FINC,Finance,concentration,MAJ_BUAD,15,Business Administration majors,no,,ok,
CON_INTB,International Business,concentration,MAJ_BUAD,15,Business Administration majors,yes,,ok,Second concentration only.
MIN_ECON,Economics,minor,,18,All students,no,,ok,
MIN_HRM,Human Resource Management,minor,,18,Non-business students only,no,,ok,`;

export const SAMPLE_REQUIREMENTS_CSV = `program_id,group_id,group_label,rule_type,choose_count,credits_required,option,match_type,notes
BBA_CORE,math,Math,CHOOSE_N,1,,MATH 114,COURSE,
BBA_CORE,math,Math,CHOOSE_N,1,,MATH 157,COURSE,
BBA_CORE,upper,Upper-division business core,ALL,,,OPER 340,COURSE,
BBA_CORE,upper,Upper-division business core,ALL,,,BUSN 481,COURSE,
MAJ_ACCT,req,Required,ALL,,,BFIN 367,COURSE,
MAJ_BUAD,broad,Broadening course,TEXT,,,3-credit upper-division business course outside your concentration(s),TEXT,Single-concentration students only
MAJ_BUAD,intl_exp,International or Experiential course,CHOOSE_N,1,,BU-International,ATTRIBUTE,
CON_FINC,req,Required,ALL,,,BFIN 322,COURSE,
CON_FINC,req,Required,ALL,,,BFIN 367,COURSE,
CON_FINC,req,Required,ALL,,,BFIN 422,COURSE,
CON_FINC,req,Required,ALL,,,BFIN 423,COURSE,
CON_FINC,elec,Finance elective,CHOOSE_CREDITS,,3,BFIN 324,COURSE,
CON_FINC,elec,Finance elective,CHOOSE_CREDITS,,3,BFIN 426,COURSE,
CON_BUAN,req,Required,ALL,,,BMIS 301,COURSE,
CON_BUAN,req,Required,ALL,,,BMIS 302,COURSE,
CON_BUAN,req,Required,ALL,,,BMIS 342,COURSE,
CON_BUAN,req,Required,ALL,,,ECON 355,COURSE,
CON_BUAN,req,Required,ALL,,,BMIS 445,COURSE,
CON_INTB,req,Required,ALL,,,MGMT 355,COURSE,
MIN_ECON,req,Required,ALL,,,ECON 355,COURSE,`;

export const SAMPLE_EQUIVALENTS_CSV = `old_or_alt_code,counts_as,source,notes
BMIS 331,BMIS 301,MIS curriculum change,Old course counts as the new one`;

export const SAMPLE_RULES_CSV = `rule_id,applies_to,rule,type
R1,BBA_CORE,At least 50% of all business courses must be taken at Gonzaga.,info
R7,MAJ_BUAD,Only one course may double count between two concentrations (none for International Business).,check`;

export const SAMPLE_SECTIONS_CSV = `term,course_code,section,crn,title,credits,campus,schedule_type,days,start_time,end_time,location,instructor,level,business_school
Spring 2027,BFIN 322,01,30001,Intermediate Finance,3,Main,Lecture,MWF,08:00,08:50,Jepson Center 101,Staff,undergraduate,yes
Spring 2027,BFIN 322,02,30002,Intermediate Finance,3,Main,Lecture,MWF,10:00,10:50,Jepson Center 101,Staff,undergraduate,yes
Spring 2027,BFIN 322,03,30003,Intermediate Finance,3,Main,Lecture,TR,13:15,14:30,Jepson Center 101,Staff,undergraduate,yes
Spring 2027,BFIN 367,01,30004,Financial Reporting and Analysis,3,Main,Lecture,TR,09:25,10:40,Jepson Center 101,Staff,undergraduate,yes
Spring 2027,BFIN 367,02,30005,Financial Reporting and Analysis,3,Main,Lecture,MWF,13:10,14:00,Jepson Center 101,Staff,undergraduate,yes
Spring 2027,BFIN 422,01,30006,Investment Analysis,3,Main,Lecture,MWF,10:00,10:50,Jepson Center 101,Staff,undergraduate,yes
Spring 2027,BFIN 422,02,30007,Investment Analysis,3,Main,Lecture,TR,16:30,17:45,Jepson Center 101,Staff,undergraduate,yes
Spring 2027,BFIN 423,01,30008,Financial Management Cases,3,Main,Lecture,TR,13:15,14:30,Jepson Center 101,Staff,undergraduate,yes
Spring 2027,BFIN 423,02,30009,Financial Management Cases,3,Main,Lecture,MW,17:45,19:00,Jepson Center 101,Staff,undergraduate,yes
Spring 2027,BFIN 324,01,30010,Financial Modeling,3,Main,Lecture,TR,07:30,08:45,Jepson Center 101,Staff,undergraduate,yes
Spring 2027,BMIS 301,01,30011,Sys Analysis & Design w/Prog,3,Main,Lecture,MWF,09:00,09:50,Jepson Center 101,Staff,undergraduate,yes
Spring 2027,BMIS 301,02,30012,Sys Analysis & Design w/Prog,3,Main,Lecture,TR,14:40,15:55,Jepson Center 101,Staff,undergraduate,yes
Spring 2027,BMIS 302,01,30013,Database Management & Analysis,3,Main,Lecture,MWF,11:00,11:50,Jepson Center 101,Staff,undergraduate,yes
Spring 2027,BMIS 302,02,30014,Database Management & Analysis,3,Main,Lecture,TR,09:25,10:40,Jepson Center 101,Staff,undergraduate,yes
Spring 2027,BMIS 342,01,30015,Data Analytics for Business,3,Main,Lecture,MWF,12:00,12:50,Jepson Center 101,Staff,undergraduate,yes
Spring 2027,BMIS 342,02,30016,Data Analytics for Business,3,Main,Lecture,TR,16:30,17:45,Jepson Center 101,Staff,undergraduate,yes
Spring 2027,ECON 355,01,30017,Regression Analysis,3,Main,Lecture,MWF,08:00,08:50,Jepson Center 101,Staff,undergraduate,yes
Spring 2027,ECON 355,02,30018,Regression Analysis,3,Main,Lecture,TR,10:50,12:05,Jepson Center 101,Staff,undergraduate,yes
Spring 2027,BMIS 445,01,30019,Analytics Practicum 1,3,Main,Lecture,W,18:00,20:30,Jepson Center 101,Staff,undergraduate,yes
Spring 2027,OPER 340,01,30020,Operations Management,3,Main,Lecture,MWF,14:10,15:00,Jepson Center 101,Staff,undergraduate,yes
Spring 2027,BUSN 481,01,30021,Strategic Management,3,Main,Lecture,TR,09:25,10:40,Jepson Center 101,Staff,undergraduate,yes
Spring 2027,BUSN 481,02,30022,Strategic Management,3,Main,Lecture,MWF,15:10,16:00,Jepson Center 101,Staff,undergraduate,yes`;

export function sampleCatalog(): Catalog {
  const data = {
    courses: parseCourses(SAMPLE_COURSES_CSV),
    programs: parsePrograms(SAMPLE_PROGRAMS_CSV),
    requirements: parseRequirements(SAMPLE_REQUIREMENTS_CSV),
    equivalents: parseEquivalents(SAMPLE_EQUIVALENTS_CSV),
    rules: parseRules(SAMPLE_RULES_CSV),
    sections: parseSections(SAMPLE_SECTIONS_CSV),
    sectionsTerm: SECTIONS_TERM,
  };
  assertValidCatalog(data);
  return buildCatalog(data);
}
