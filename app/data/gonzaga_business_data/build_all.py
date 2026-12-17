"""Merge the full Gonzaga catalog + all Spring 2027 sections with the hand-checked business data.
Run after build_data.py.  Inputs: catalog_all.json, raw_spring2027_all.txt (both pulled 2026-12-10)."""
import csv, json, re
D = "/home/claude/gonzaga_business_data"
BUS = {"ACCT","BENT","BFIN","BMIS","BUSN","ECON","MGMT","MKTG","OPER"}
clean = lambda s: (s or "").strip().rstrip(".").strip()

def level(code):
    m = re.search(r"\d+", code.split()[1]); n = int(m.group()) if m else 0
    if code.split()[0] == "LAW" or n >= 500: return "graduate"
    return "undergraduate"

def terms_from_desc(desc):
    tail = desc[-140:].lower()
    t = [x for x, k in (("F","fall"),("S","spring"),("SU","summer")) if re.search(rf"\b{k}\b", tail)]
    if "florence" in tail and "only" in tail: return "Florence"
    if "sufficient demand" in tail: return "On demand"
    return "/".join(t)

curated = {r["course_code"]: r for r in csv.DictReader(open(f"{D}/courses.csv"))}
cat = json.load(open("/home/claude/catalog_all.json"))

FIELDS = ["course_code","subject","number","title","credits","credits_min","credits_max","level","prerequisites",
          "corequisites","terms_offered","attributes","restrictions","status","replaced_by","business_school",
          "description","notes"]
out, equiv = {}, []
for o in cat:
    code = clean(o["code"]); subj, num = code.split(" ", 1)
    hrs = re.findall(r"\d+(?:\.\d+)?", o.get("hours_html",""))
    lo, hi = (hrs[0], hrs[-1]) if hrs else ("","")
    pre = o.get("banner_prereqs") or o.get("display_db_field_c","").replace("Prerequisites:","").strip()
    if "Refer to Zagweb" in pre: pre = "See Zagweb"
    desc = o.get("desc","")
    row = {"course_code":code,"subject":subj,"number":num,"title":clean(o.get("title")),
           "credits": lo if lo==hi else f"{lo}-{hi}","credits_min":lo,"credits_max":hi,"level":level(code),
           "prerequisites":pre,"corequisites":o.get("banner_coreq",""),"terms_offered":terms_from_desc(desc),
           "attributes":o.get("cat_code_attributes_draw",""),"restrictions":o.get("restr",""),
           "status":"active","replaced_by":"","business_school":"yes" if subj in BUS else "no",
           "description":desc,"notes":""}
    c = curated.get(code)
    if c:   # hand-checked business fields win where they add something
        for k in ("terms_offered","attributes","status","replaced_by","notes"):
            if c[k]: row[k] = c[k]
        if row["prerequisites"] in ("","See Zagweb") and c["prerequisites"] not in ("","See Zagweb"):
            row["prerequisites"] = c["prerequisites"]
    out[code] = row
    for e in re.findall(r"[A-Z]{2,5} \d{2,4}[A-Z]?", o.get("cat_draw_equivalence","")):
        equiv.append((e, code, "Catalog equivalent", "Listed as equivalent in the catalog"))

# curated legacy / missing courses (e.g. BMIS 331, 441, 444) that the current catalog no longer lists
for code, c in curated.items():
    if code not in out:
        out[code] = {**{k:"" for k in FIELDS}, **{k:c.get(k,"") for k in FIELDS if k in c},
                     "credits_min":c["credits"],"credits_max":c["credits"],"level":level(code)}

# sections
SEC = ["term","course_code","section","crn","title","credits","campus","schedule_type","days",
       "start_time","end_time","location","instructor","level","business_school"]
secs, added = [], {}
hm = lambda t: f"{t[:2]}:{t[2:]}" if t else ""
for line in open("/home/claude/raw_spring2027_all.txt", encoding="utf-8"):
    f = line.rstrip("\n").split("|")
    if len(f) != 13: continue
    code, sec, crn, title, cr, camp, styp, days, b, e, bld, rm, instr = f
    loc = "Online (asynchronous)" if bld == "Via Asynchronously" else f"{bld} {rm}".strip()
    secs.append([ "Spring 2027", code, sec, crn, title, cr, camp, styp, days, hm(b), hm(e), loc,
                  instr or "Staff", level(code), "yes" if code.split()[0] in BUS else "no"])
    if code not in out and code not in added:
        added[code] = 1
        s, n = code.split(" ", 1)
        out[code] = {**{k:"" for k in FIELDS}, "course_code":code,"subject":s,"number":n,"title":title,
                     "credits":cr,"credits_min":cr,"credits_max":cr,"level":level(code),"status":"active",
                     "business_school":"yes" if s in BUS else "no",
                     "notes":"In the Spring 2027 class search but not in the 2026-2027 catalog"}

with open(f"{D}/courses.csv","w",newline="",encoding="utf-8") as fh:
    w = csv.DictWriter(fh, fieldnames=FIELDS); w.writeheader()
    for k in sorted(out): w.writerow(out[k])
with open(f"{D}/sections_spring2027.csv","w",newline="",encoding="utf-8") as fh:
    w = csv.writer(fh); w.writerow(SEC); w.writerows(secs)

# equivalents: curated first, then catalog (skip duplicates / self)
cur_eq = list(csv.reader(open(f"{D}/course_equivalents.csv")))[1:]
seen = {(a,b) for a,b,*_ in cur_eq}
rows = cur_eq + [r for r in equiv if r[0]!=r[1] and (r[0],r[1]) not in seen and not seen.add((r[0],r[1]))]
with open(f"{D}/course_equivalents.csv","w",newline="") as fh:
    w = csv.writer(fh); w.writerow(["old_or_alt_code","counts_as","source","notes"]); w.writerows(rows)

# ---- checks
req = list(csv.DictReader(open(f"{D}/requirements.csv")))
bad = []
for r in req:
    if r["match_type"] in ("COURSE","COURSE_SET"):
        for p in r["option"].split(" + "):
            if p not in out: bad.append((r["program_id"], p))
print("catalog courses", len(cat), "| courses.csv", len(out), "| added from sections", len(added))
print("sections rows", len(secs), "| CRNs", len({s[3] for s in secs}), "| subjects", len({s[1].split()[0] for s in secs}))
print("equivalents", len(rows))
print("requirement options missing from courses.csv:", bad or "none")
print("sections whose course is missing:", [s[1] for s in secs if s[1] not in out] or "none")
