"""Builds the Gonzaga School of Business CSV data set for the schedule builder app.
Source: Gonzaga University Academic Catalog 2026-2027 (catalog.gonzaga.edu), pulled 2026-12-10.
"""
import csv, os, random

OUT = "/home/claude/gonzaga_business_data"
os.makedirs(OUT, exist_ok=True)
Z = "See Zagweb"

# ---------------------------------------------------------------- courses
# code, title, credits, prereqs, terms, attributes, restrictions, status, replaced_by, notes
C = [
 ("ACCT 260","Principles of Accounting I",3,"","F/S/SU","","Sophomore standing or above","active","",""),
 ("ACCT 261","Principles of Accounting II",3,"ACCT 260 (D)","F/S/SU","","Sophomore standing or above","active","",""),
 ("ACCT 263","Accounting Analysis",3,"","","","Not open to Accounting or Business Administration programs","active","","For non-business minors"),
 ("ACCT 311","Data Analysis for Accountants",3,Z,"","","","active","",""),
 ("ACCT 360","Intermediate Financial Accounting I",3,Z,"","","Accounting/Business Administration majors; not first-year","active","",""),
 ("ACCT 361","Intermediate Financial Accounting II",3,"ACCT 360 (C; may be concurrent)","","","Accounting/Business Administration majors","active","",""),
 ("ACCT 362","Accounting Information Systems",3,Z,"","","Accounting program","active","",""),
 ("ACCT 363","Cost Accounting",3,Z,"","","Junior standing; Accounting program","active","",""),
 ("ACCT 365","Federal Taxation I",3,"ACCT 260 (D)","","","","active","",""),
 ("ACCT 366","Federal Taxation II",3,"ACCT 365 (C)","","","Accounting majors","active","",""),
 ("ACCT 367","Financial Reporting and Analysis",3,"ACCT 260 (D) AND BFIN 320 (D)","","","Finance concentration","active","","Same course as BFIN 367; does not count toward the accounting major"),
 ("ACCT 377","Sustainability Reporting",3,"","","","Accounting, Business Administration or Sustainable Business programs","active","",""),
 ("ACCT 460","Advanced Financial Accounting",3,"ACCT 360 (D) AND ACCT 361 (D)","","","Junior standing; Accounting majors","active","",""),
 ("ACCT 464","Auditing",3,"ACCT 360 (D)","","","Accounting/Business Administration majors","active","",""),
 ("BENT 490","Creativity, Innovation, and Entrepreneurship",3,"","","","Junior standing","active","","Catalog lists 3-9 credits"),
 ("BENT 491","Creating New Ventures",3,Z,"","","Junior standing; Entrepreneurship program","active","",""),
 ("BENT 492","Technology Entrepreneurship",3,Z,"","","Junior standing; Entrepreneurship program","active","",""),
 ("BENT 493","Social Entrepreneurship",3,Z,"","","Junior standing","active","",""),
 ("BFIN 320","Principles of Finance",3,Z,"F/S","","Business programs","active","",""),
 ("BFIN 322","Intermediate Finance",3,"BFIN 320 (C)","","","Finance or Analytical Finance programs","active","",""),
 ("BFIN 324","Financial Modeling",3,"BFIN 320 (C)","","","","active","",""),
 ("BFIN 325","Financial Institutions",3,"BFIN 320 (C-)","On demand","","Business Administration majors","active","",""),
 ("BFIN 327","International Finance",3,"BFIN 320 (C-)","","BU-International","Accounting/Business Administration majors","active","",""),
 ("BFIN 367","Financial Reporting and Analysis",3,"ACCT 260 (D) AND BFIN 320 (D)","","","School of Business","active","","Same course as ACCT 367"),
 ("BFIN 422","Investment Analysis",3,"BFIN 322 (C)","","","","active","",""),
 ("BFIN 423","Financial Management Cases",3,"BFIN 322 (C)","","","Business Administration majors","active","",""),
 ("BFIN 424","Real Estate Principles",3,"BFIN 320 (C-)","On demand","","","active","",""),
 ("BFIN 426","Mergers and Acquisitions",3,"BFIN 320 (C-)","","","Business Administration majors","active","",""),
 ("BFIN 429A","Portfolio Management I",1,"BFIN 320 (C-)","S","","Junior standing; instructor permission","active","","Three-semester sequence starting spring of junior year"),
 ("BFIN 429B","Portfolio Management II",1,"BFIN 429A (C-)","F","","","active","",""),
 ("BFIN 429C","Portfolio Management III",1,"BFIN 429B (D)","S","","","active","",""),
 ("BMIS 235","Management Information Systems",3,Z,"F/S/SU","","Sophomore standing; business programs","active","",""),
 ("BMIS 245","Technical Foundations of Digital Marketing",3,"","F/S","","","active","",""),
 ("BMIS 301","Systems Analysis & Design with Programming",3,"BMIS 235 (C)","","","","active","","New course; replaces BMIS 331"),
 ("BMIS 302","Database Management & Analysis",3,"BMIS 235 (C)","","","","active","","New course; replaces BMIS 441"),
 ("BMIS 331","Problem Solving and Programming Techniques",3,"BMIS 235 (D)","","","","legacy","BMIS 301","No longer in the course list; keep so students can check it off"),
 ("BMIS 342","Data Analytics for Business",3,"BMIS 235 (D) AND BMIS 331 (D)","","","Business Administration, Business Analytics, MIS programs","active","","Catalog prereq still names BMIS 331 (now BMIS 301)"),
 ("BMIS 441","Data Base Management",3,"BMIS 235 (D)","","","","legacy","BMIS 302","No longer in the course list; keep so students can check it off"),
 ("BMIS 443","Techniques for Web and Mobile-based Business",3,"","F/S","","","active","",""),
 ("BMIS 444","Information System Analysis and Design",3,"BMIS 441 (D)","S","","","legacy","","No longer in the course list; old MIS requirement"),
 ("BMIS 445","Analytics Practicum",3,"BMIS 235 (D)","F","","","active","","Catalog says fall; MIS transition notes say it may move to spring"),
 ("BMIS 447","Applied AI in Business",3,"BMIS 301 (D) AND BMIS 302 (D)","","","","active","","New course"),
 ("BMIS 489","Special Topic Seminar",3,"","","","","active","","1-3 credits by arrangement"),
 ("BUSN 111","Business Computing",2,"","","","","active","",""),
 ("BUSN 230","Business Statistics",3,"BUSN 111 (D)","F/S","","Sophomore standing","active","",""),
 ("BUSN 283","Business Law",3,"","F/S","","Sophomore standing","active","",""),
 ("BUSN 430","Sustainable Business",3,"ECON 201 (D)","S","","Junior standing","active","",""),
 ("BUSN 470","Multidisciplinary Action Projects",3,"","","BU-Experiential (verify)","Junior standing","active","",""),
 ("BUSN 480","Senior Seminar Business Ethics",3,Z,"F/S","CIS; Social Justice","Senior standing; Accounting/Business Administration majors","active","","Also fulfills Core Integration Seminar and Social Justice"),
 ("BUSN 481","Strategic Management",3,Z,"F/S","","Senior standing; School of Business","active","",""),
 ("BUSN 491","Directed Study",3,"","SU","","Junior standing; permission","active","","0-3 credits"),
 ("BUSN 494","Small Business Consulting",3,Z,"","BU-Experiential","Senior standing; permission","active","",""),
 ("BUSN 497","Internship",3,"","F/S/SU","BU-Experiential","Junior standing; approval required","active","","0-3 credits"),
 ("ECON 200","Economic Analysis",3,"","","","Not open to School of Business students","active","","For non-business minors"),
 ("ECON 201","Microeconomics",3,"","F/S","","","active","",""),
 ("ECON 202","Macroeconomics",3,"ECON 201 (D)","F/S","","","active","",""),
 ("ECON 301","Intermediate Microeconomics",3,"ECON 201 (B-)","F","","","active","",""),
 ("ECON 302","Intermediate Macroeconomics",3,"ECON 202 (B-)","S","","","active","",""),
 ("ECON 311","Global Economic Issues",3,Z,"S","BU-International","","active","",""),
 ("ECON 320","Economics of Sports",3,"ECON 201 (D)","SU","","","active","",""),
 ("ECON 321","International Economics",3,"","On demand","BU-International","","active","",""),
 ("ECON 322","Work, Wages, and Inequality",3,"ECON 201 (D)","","","","active","",""),
 ("ECON 324","Economics of Environmental Protection",3,Z,"","","","active","",""),
 ("ECON 325","Public Finance",3,"ECON 201 (D)","","","","active","",""),
 ("ECON 330","Antitrust Policy and Regulation",3,"ECON 201 (D)","","","Sophomore standing","active","",""),
 ("ECON 333","Health Economics",3,Z,"","","","active","",""),
 ("ECON 334","Behavioral Economics",3,"ECON 201 (D)","SU","","","active","",""),
 ("ECON 351","Managerial Economics",3,Z,"S","","","active","",""),
 ("ECON 352","Money and Banking",3,"ECON 202 (D)","F","","","active","",""),
 ("ECON 355","Regression Analysis",3,Z,"","","","active","",""),
 ("ECON 401","Smith, Marx, Rerum, and Novarum",3,Z,"","","","active","",""),
 ("ECON 402","Currents in 20th Century Economics",3,"ECON 302 (D) OR ECON 352 (D)","","","","active","",""),
 ("ECON 404","Economic Integrations in European Communities",3,"","Florence","BU-International","Junior standing","active","","Florence campus only"),
 ("ECON 411","International Economics",3,"ECON 201 (D)","","","","active","",""),
 ("ECON 451","Econometrics",3,Z,"S","","","active","",""),
 ("ENSC 405","Engineering Project Management",3,"","","","","active","","Engineering course"),
 ("ENVS 101","Introduction to Environmental Studies",3,"","","","","active","",""),
 ("ENVS 321","Ecological Thought and Politics",3,"","","","","active","",""),
 ("ENVS 326","Environmental Sociology",3,"","","","","active","",""),
 ("ENVS 352","Environmental Law and Policy",3,"","","","","active","",""),
 ("ENVS 353","Environmental History",3,"","","","","active","",""),
 ("ENVS 358","Environmental Ethics",3,"","","","","active","",""),
 ("INMD 360","Media Law",3,"","","","","active","",""),
 ("MATH 114","Mathematical Analysis for Business",3,"","","","","active","",""),
 ("MATH 121","Introductory Statistics",3,"","","","","active","",""),
 ("MATH 157","Calculus and Analytic Geometry I",4,"","","","","active","",""),
 ("MATH 321","Statistics for Experimentalists",3,"","","","","active","",""),
 ("MGMT 350","Principles of Management",3,"","F/S","","Not first-year; business programs","active","",""),
 ("MGMT 355","International Management",3,"MGMT 350 (D)","","BU-International","","active","",""),
 ("MGMT 400","Recruitment and Selection",3,"MGMT 350 (D)","","","Junior standing; Business Administration","active","",""),
 ("MGMT 405","Compensation and Performance Appraisal",3,"MGMT 350 (D)","","","Business Administration majors","active","",""),
 ("MGMT 410","Training and Organizational Development",3,"MGMT 350 (D)","","","Business Administration majors","active","",""),
 ("MGMT 415","Employment Law and Labor Relations",3,"MGMT 350 (D)","","","Business Administration majors","active","",""),
 ("MKTG 310","Principles of Marketing",3,"","F/S","","Not first-year; business programs","active","",""),
 ("MKTG 315","Consumer Behavior",3,"MKTG 310","","","Marketing or Promotion programs","active","",""),
 ("MKTG 318","Social Media Marketing",3,"MKTG 310 (D)","","","Junior standing","active","",""),
 ("MKTG 319","Content Marketing",3,"MKTG 310 (D)","","","Junior standing","active","",""),
 ("MKTG 330","Marketing Research",3,"MKTG 310 (D)","","","Junior standing","active","",""),
 ("MKTG 342","Graphic Design",3,"","","","","active","",""),
 ("MKTG 402","Marketing Communications",3,"MKTG 315","","","","active","",""),
 ("MKTG 410","Digital Marketing & Analytics",3,"MKTG 310 (D)","","","Junior standing","active","",""),
 ("MKTG 411","Digital Advertising",3,"MKTG 310","","","Junior standing","active","",""),
 ("MKTG 415","New Product Development",3,"MKTG 310 (D)","On demand","","Junior standing","active","",""),
 ("MKTG 416","Retail Management",3,"MKTG 310 (D)","On demand","","Junior standing","active","",""),
 ("MKTG 417","International Marketing",3,"MKTG 310 (D)","","BU-International","","active","",""),
 ("MKTG 418","Prof Sales & Storytelling",3,"MKTG 310","","","","active","","All upper-division MKTG courses require MKTG 310"),
 ("MKTG 419","Marketing Strategies",3,"MKTG 310 (D) AND MKTG 315 (D) AND MKTG 330 (D)","","","Marketing program","active","","Capstone"),
 ("MKTG 420","Data Visualization",3,"MKTG 310","","","","active","",""),
 ("MKTG 421","Advanced Marketing Analytics",3,"MKTG 310","","","","active","",""),
 ("MKTG 489","Special Topic Seminar",3,"MKTG 310 (D)","","","","active","","1-3 credits"),
 ("MKTG 490","Promotion Project",3,"","","","Junior standing; permission","active","","1-3 credits"),
 ("OPER 340","Operations Management",3,Z,"F/S","","Not first-year; business programs","active","",""),
 ("OPER 345","Service Operations",3,"OPER 340 (D)","S","","Junior standing","active","",""),
 ("OPER 346","Project Management",3,"OPER 340 (D)","S","","Junior standing","active","",""),
 ("OPER 347","Lean Thinking",3,"OPER 340 (D)","F","","Junior standing","active","",""),
 ("OPER 348","Quality Management and International Standards",3,"OPER 340 (D)","F","","Junior standing","active","",""),
 ("OPER 440","Global Operations and Supply Chain Management",3,"OPER 340 (D)","F/S","BU-International","Junior standing","active","",""),
 ("POLS 303","Constitutional Law, Civil Liberty, and Rights",3,"","","","","active","",""),
 ("POLS 321","Politics and Public Administration",3,"","","","","active","",""),
 ("POLS 323","Constitutional Law: Institutional Powers",3,"","","","","active","",""),
 ("POLS 325","Selected Topics: American Politics",3,"","","","","active","",""),
 ("POLS 331","Modern Political Thought",3,"","","","","active","",""),
 ("POLS 357","Italian Political System",3,"","","","","active","",""),
 ("POLS 359","Global South Development",3,"","","","","active","",""),
 ("POLS 372","Middle East Politics",3,"","","","","active","",""),
]
BUS_SUBJ = {"ACCT","BENT","BFIN","BMIS","BUSN","ECON","MGMT","MKTG","OPER"}
with open(f"{OUT}/courses.csv","w",newline="") as f:
    w = csv.writer(f)
    w.writerow(["course_code","subject","number","title","credits","prerequisites","terms_offered",
                "attributes","restrictions","status","replaced_by","business_school","notes"])
    for c in C:
        subj, num = c[0].split(" ")
        w.writerow([c[0],subj,num,c[1],c[2],c[3],c[4],c[5],c[6],c[7],c[8],
                    "yes" if subj in BUS_SUBJ else "no",c[9]])
CODES = {c[0] for c in C}

# ---------------------------------------------------------------- programs
CAT = "https://catalog.gonzaga.edu/undergraduate/business-administration/"
P = [
 # id, name, type, parent, credits, available_to, second_only, url, verify, notes
 ("BBA_CORE","Bachelor of Business Administration (common curriculum)","degree_core","",  "62-66","BBA students","no",CAT,"ok","Every BBA student takes this plus one major. University Core is separate and not included here."),
 ("MAJ_ACCT","Accounting","major","BBA_CORE","21","BBA students","no","https://catalog.gonzaga.edu/programs/accounting-bba/","ok",""),
 ("MAJ_BUAD","Business Administration","major","BBA_CORE","18-21","BBA students","no",CAT,"ok","Needs one concentration plus Broadening / International / Experiential courses (see rules.csv)."),
 ("CON_BUAN","Business Analytics","concentration","MAJ_BUAD","15","Business Administration majors","no",CAT+"business-analytics/","VERIFY","Catalog web page would not load its requirements table. Built from the catalog PDF and updated to the new BMIS 301/302 numbers. Check with your advisor or Zagweb degree audit."),
 ("CON_ECON","Economics","concentration","MAJ_BUAD","15","Business Administration majors","no",CAT+"economics/","ok","Catalog recommends ECON 351 and ECON 352."),
 ("CON_ENTR","Entrepreneurship and Innovation","concentration","MAJ_BUAD","12","Business Administration majors","no",CAT+"entrepreneurship-innovation","ok","Catalog page shows total 22-30 because BENT 490 is listed 3-9 credits; normal path is 12 credits."),
 ("CON_FINC","Finance","concentration","MAJ_BUAD","15","Business Administration majors","no",CAT+"finance/","ok",""),
 ("CON_HRM","Human Resource Management","concentration","MAJ_BUAD","12","Business Administration majors","no",CAT+"human-resource-management/","ok",""),
 ("CON_MKTG","Marketing","concentration","MAJ_BUAD","15","Business Administration majors","no",CAT+"marketing","ok",""),
 ("CON_MIS","Management Information Systems","concentration","MAJ_BUAD","12","Business Administration majors","no",CAT+"management-information-systems/","ok","New structure (BMIS 301/302/447)."),
 ("CON_OSCM","Operations and Supply Chain Management","concentration","MAJ_BUAD","12","Business Administration majors","no",CAT+"operations-supply-chain-management/","VERIFY","Catalog web page would not load its table; built from the catalog PDF. The elective list there names BMIS 441, now BMIS 302."),
 ("CON_INTB","International Business","concentration","MAJ_BUAD","15","Business Administration majors","yes",CAT+"international-business/","ok","Second concentration only (or with the Accounting major). No double counting."),
 ("CON_LPP","Law and Public Policy","concentration","MAJ_BUAD","12","Business Administration majors","no",CAT+"law-public-policy/","ok",""),
 ("MIN_DMKT","Digital Marketing","minor","","24","All students","no",CAT+"business-minors/","ok",""),
 ("MIN_ECON","Economics","minor","","18","All students","no",CAT+"business-minors/","ok",""),
 ("MIN_SUST","Sustainable Business","minor","","25","All students","no",CAT+"business-minors/","VERIFY","Table total is 25; overview page says 26. No upper-division double counting with business majors."),
 ("MIN_AFIN","Analytical Finance","minor","","27","Non-business students only","no",CAT+"business-minors/","ok",""),
 ("MIN_ENTR","Entrepreneurship and Innovation","minor","","18","Non-business students only","no",CAT+"business-minors/","ok",""),
 ("MIN_GBUS","General Business","minor","","20-32","Non-business students only","no",CAT+"business-minors/","VERIFY","Overview says 24 credits; table says 20-32 depending on options."),
 ("MIN_HRM","Human Resource Management","minor","","18","Non-business students only","no",CAT+"business-minors/","ok",""),
 ("MIN_MIS","Management Information Systems","minor","","17","Non-business students only","no",CAT+"business-minors/","ok",""),
 ("MIN_PROM","Promotion","minor","","18","Non-business students only","no",CAT+"business-minors/","ok",""),
 ("MIN_ENGT","Business for Engineering Technologies","minor","","21","Non-business students (engineering)","no",CAT+"business-minors/","ok",""),
]
with open(f"{OUT}/programs.csv","w",newline="") as f:
    w = csv.writer(f)
    w.writerow(["program_id","name","program_type","parent_program_id","credits_required","available_to",
                "second_concentration_only","catalog_url","verify_status","notes"])
    w.writerows(P)

# ---------------------------------------------------------------- requirements
# rule types: ALL = take every option; CHOOSE_N = choose_count options; CHOOSE_CREDITS = reach credits_required;
#             TEXT = rule the app can show but not auto-check.
# match types: COURSE; COURSE_SET (all of "A + B"); RANGE ("ECON 320-340"); UPPER_DIV_SUBJECT ("ECON 300+");
#              ATTRIBUTE (Zagweb attribute); TEXT (no course code in catalog)
R = []
def add(prog, gid, label, rule, opts, n="", cr="", note=""):
    for o in opts:
        if isinstance(o, tuple): code, mt, on = o
        else:
            code, on = o, ""
            mt = "COURSE_SET" if "+" in code else "COURSE"
        R.append([prog, gid, label, rule, n, cr, code, mt, on or note])

# BBA common curriculum
add("BBA_CORE","math","Math","CHOOSE_N",["MATH 114","MATH 157","MATH 148"],1)
add("BBA_CORE","lower","Lower-division business core","ALL",["BUSN 111","ACCT 260","ACCT 261","ECON 201","ECON 202","BMIS 235"],
    note="Six lower-division core courses need a 2.00 GPA and C- or better")
add("BBA_CORE","stats","Statistics","CHOOSE_N",["BUSN 230","MATH 321"],1)
add("BBA_CORE","upper","Upper-division business core","ALL",["BUSN 283","BFIN 320","MGMT 350","MKTG 310","OPER 340"])
add("BBA_CORE","capstone","Senior capstone","ALL",["BUSN 480","BUSN 481"],note="Senior standing")

# Accounting major
add("MAJ_ACCT","req","Required","ALL",["ACCT 311","ACCT 360","ACCT 361","ACCT 363","ACCT 365","ACCT 464"])
add("MAJ_ACCT","elec","Accounting elective","CHOOSE_N",["ACCT 362","ACCT 366","ACCT 460"],1)

# Business Administration major
add("MAJ_BUAD","conc","Concentration","TEXT",[("Choose one concentration (CON_*)","TEXT","")])
add("MAJ_BUAD","broad","Broadening course","TEXT",[("3-credit upper-division business course outside your concentration(s)","TEXT","Single-concentration students only")])
add("MAJ_BUAD","intl_exp","International or Experiential course","CHOOSE_N",
    [("BU-International","ATTRIBUTE",""),("BU-Experiential","ATTRIBUTE","Internship (BUSN 497) also counts")],1)

# Concentrations
add("CON_BUAN","req","Required","ALL",["BMIS 301","BMIS 302","BMIS 342","ECON 355","BMIS 445"],
    note="Verify: catalog PDF lists BMIS 331/441 (now 301/302); transition notes say BMIS 445 may become optional")
add("CON_ECON","macro","Macro","CHOOSE_N",["ECON 302","ECON 352"],1)
add("CON_ECON","micro","Micro","CHOOSE_N",["ECON 301","ECON 351"],1)
add("CON_ECON","reg","Regression","ALL",["ECON 355"])
add("CON_ECON","applied","Applied micro","CHOOSE_N",[("ECON 320-340","RANGE","")],1)
add("CON_ECON","elec","ECON elective","CHOOSE_N",[("ECON 300+","UPPER_DIV_SUBJECT","")],1)
add("CON_ENTR","req","Required","ALL",["BENT 490","BENT 491"])
add("CON_ENTR","track","Track","CHOOSE_N",["BENT 492","BENT 493"],1)
add("CON_ENTR","exp","Experiential","CHOOSE_N",["BUSN 470","BUSN 491","BUSN 494","BMIS 443"],1)
add("CON_FINC","req","Required","ALL",["BFIN 322","BFIN 367","BFIN 422","BFIN 423"],note="BFIN 367 = ACCT 367")
add("CON_FINC","elec","Finance elective","CHOOSE_CREDITS",
    ["BFIN 324","BFIN 325","BFIN 327","BFIN 424","BFIN 426","BFIN 429A","BFIN 429B","BFIN 429C"],cr=3,
    note="BFIN 429A/B/C are 1 credit each")
add("CON_HRM","req","Required","ALL",["MGMT 400","MGMT 405","MGMT 410","MGMT 415"])
add("CON_MKTG","req","Required","ALL",["MKTG 315","MKTG 330","MKTG 402","MKTG 419"])
add("CON_MKTG","elec","Marketing elective","CHOOSE_N",
    [("MKTG 400+","UPPER_DIV_SUBJECT","Any 400-level MKTG elective"),"ECON 355",
     ("Sport Sponsorship and Promotions","TEXT","No matching course in the 2026-2027 catalog"),
     "PRLS 310",
     "PSYC 310",
     "PSYC 335"],1)
add("CON_MIS","req","Required","ALL",["BMIS 301","BMIS 302"],
    note="Students also doing Business Analytics replace BMIS 302 with BMIS 443; only BMIS 301 counts for both")
add("CON_MIS","g1","Group 1","CHOOSE_N",["BMIS 443","BMIS 445"],1)
add("CON_MIS","g2","Group 2","CHOOSE_N",["BMIS 447","BMIS 489",
    ("BFIN 324","COURSE","Finance concentration substitute"),("MKTG 421","COURSE","Marketing concentration substitute"),
    ("ACCT 311","COURSE","Accounting major substitute")],1)
add("CON_OSCM","core","Operations electives","CHOOSE_N",["OPER 345","OPER 346","OPER 347","OPER 348"],2)
add("CON_OSCM","elec","Additional elective","CHOOSE_N",["MKTG 415","BFIN 327","BMIS 302","OPER 345","OPER 346","OPER 347","OPER 348"],1,
    note="Must be a different course from the two above. Catalog PDF names BMIS 441 (now BMIS 302); verify")
add("CON_OSCM","cap","Capstone","ALL",["OPER 440"])
add("CON_INTB","econ","International economics","CHOOSE_N",["ECON 311","ECON 321"],1,note="Economics concentration students take ECON 321")
add("CON_INTB","req","Required","ALL",["BFIN 327","MGMT 355","MKTG 417","OPER 440"])
add("CON_LPP","elec","Law and policy electives","CHOOSE_N",
    ["ACCT 365","ECON 320","ECON 322","ECON 324","ECON 325","ECON 330","ECON 333","ECON 352","ECON 401","ECON 402","ECON 404",
     "BFIN 426","MGMT 415","POLS 303","POLS 321","POLS 323","POLS 325","POLS 331","POLS 357","POLS 359","POLS 372"],4,
    note="No more than 6 credits from one department")

# Minors
add("MIN_DMKT","req","Required","ALL",["BMIS 245","BMIS 443","MKTG 310","MKTG 402","MKTG 410"])
add("MIN_DMKT","law","Media law or programming","CHOOSE_N",["INMD 360","BMIS 301"],1,note="Catalog lists BMIS 331 (now BMIS 301)")
add("MIN_DMKT","analytics","Analytics","CHOOSE_N",["MKTG 330","MKTG 420","MKTG 421"],1)
add("MIN_DMKT","channel","Digital channel","CHOOSE_N",["MKTG 318","MKTG 319","MKTG 411"],1)
add("MIN_ECON","req","Required","ALL",["ECON 201","ECON 202","ECON 302"])
add("MIN_ECON","two","Two of","CHOOSE_N",["ECON 301",("ECON 320-340","RANGE","")],2)
add("MIN_ECON","elec","ECON elective","CHOOSE_N",[("ECON 300+","UPPER_DIV_SUBJECT","")],1)
add("MIN_SUST","req","Required","ALL",["ENVS 101","ECON 201","ECON 202"])
add("MIN_SUST","lab","Lab science","CHOOSE_N",["ENVS 103 + ENVS 103L",
    "CHEM 123 + CHEM 123L","ENVS 104 + ENVS 104L"],1)
add("MIN_SUST","three","Three of four","CHOOSE_N",["ACCT 377","BENT 493","BUSN 430","ECON 324"],3)
add("MIN_SUST","env","Environmental elective","CHOOSE_N",["ENVS 321","ENVS 326","ENVS 352","ENVS 353","ENVS 358",
    "ENVS 381","PHIL 459","MGMT 350","MKTG 310","OPER 340"],1)
add("MIN_AFIN","req","Required","ALL",["ACCT 260","ACCT 261","ECON 201","ECON 202","BFIN 320","BFIN 322","BFIN 422"])
add("MIN_AFIN","math","Math","CHOOSE_N",["MATH 114","MATH 157"],1)
add("MIN_AFIN","stats","Statistics","CHOOSE_N",["BUSN 230","MATH 321"],1)
add("MIN_ENTR","acct","Accounting","CHOOSE_N",["ACCT 260","ACCT 263"],1)
add("MIN_ENTR","econ","Economics","CHOOSE_N",["ECON 200","ECON 201"],1)
add("MIN_ENTR","req","Required","ALL",["BENT 490","BENT 491"])
add("MIN_ENTR","track","Track","CHOOSE_N",["BENT 492","BENT 493"],1)
add("MIN_ENTR","exp","Experiential","CHOOSE_N",["BMIS 443","BUSN 470","BUSN 491","BUSN 494"],1)
add("MIN_GBUS","comp","Computing","ALL",["BUSN 111"])
add("MIN_GBUS","acct","Accounting","CHOOSE_N",["ACCT 263","ACCT 260 + ACCT 261"],1)
add("MIN_GBUS","econ","Economics","CHOOSE_N",["ECON 200","ECON 201 + ECON 202"],1)
add("MIN_GBUS","stats","Statistics","CHOOSE_N",["BUSN 230","MATH 321"],1)
add("MIN_GBUS","upper","Upper division","ALL",["MKTG 310","BFIN 320","MGMT 350"])
add("MIN_GBUS","elec","Electives (0-6 credits)","CHOOSE_CREDITS",["BMIS 235","BUSN 283","OPER 340"],cr="0-6",
    note="Verify how many elective credits apply to you")
add("MIN_HRM","stats","Statistics","CHOOSE_N",["BUSN 230","MATH 121","MATH 321",
    "SOCI 202","PSYC 202"],1)
add("MIN_HRM","req","Required","ALL",["MGMT 350","MGMT 400","MGMT 405","MGMT 410","MGMT 415"])
add("MIN_MIS","req","Required","ALL",["BUSN 111","BMIS 235","BMIS 301","BMIS 302"],note="BUSN 111 may be waived")
add("MIN_MIS","g1","Group 1","CHOOSE_N",["BMIS 443","BMIS 445"],1)
add("MIN_MIS","g2","Group 2","CHOOSE_N",["BMIS 447","BMIS 489"],1)
add("MIN_PROM","req","Required","ALL",["MKTG 310","MKTG 315","MKTG 402"])
add("MIN_PROM","elec","Electives","CHOOSE_CREDITS",["MKTG 318","MKTG 319","MKTG 342","MKTG 410","MKTG 411","MKTG 418","MKTG 490",
    "PRLS 310","PRLS 460"],cr=9)
add("MIN_ENGT","acct","Accounting","CHOOSE_N",["ACCT 260","ACCT 261","ACCT 263"],1)
add("MIN_ENGT","req","Required","ALL",["BFIN 320","BUSN 283","ECON 200","MATH 321"])
add("MIN_ENGT","elec","Electives","CHOOSE_N",["BENT 490","ECON 324","ENSC 405","MGMT 350","MKTG 310","OPER 340"],2)

with open(f"{OUT}/requirements.csv","w",newline="") as f:
    w = csv.writer(f)
    w.writerow(["program_id","group_id","group_label","rule_type","choose_count","credits_required","option","match_type","notes"])
    w.writerows(R)

# ---------------------------------------------------------------- equivalents
EQ = [("BMIS 331","BMIS 301","MIS curriculum change","Old course counts as the new one"),
      ("BMIS 441","BMIS 302","MIS curriculum change","Old course counts as the new one"),
      ("BFIN 367","ACCT 367","Catalog cross-listing","Same course")]
with open(f"{OUT}/course_equivalents.csv","w",newline="") as f:
    w = csv.writer(f); w.writerow(["old_or_alt_code","counts_as","source","notes"]); w.writerows(EQ)

# ---------------------------------------------------------------- rules
RULES = [
 ("R1","BBA_CORE","At least 50% of all business courses must be taken at Gonzaga.","info"),
 ("R2","BBA_CORE","Lower-division core (ACCT 260, ACCT 261, ECON 201, ECON 202, statistics, BMIS 235) needs a 2.00 GPA with no grade below C-.","info"),
 ("R3","BBA_CORE","Business requirements cannot be taken pass/fail, except internships.","info"),
 ("R4","MAJ_BUAD","Single concentration: take a Broadening course AND one International or Experiential course.","check"),
 ("R5","MAJ_BUAD","Two or more concentrations (or concentration + Accounting major): take one International or Experiential course only.","check"),
 ("R6","MAJ_BUAD","A course used for a concentration cannot also count as the Broadening, International, or Experiential course.","check"),
 ("R7","MAJ_BUAD","Only one course may double count between two concentrations (none for International Business).","check"),
 ("R8","CON_INTB","International Business is only available as a second concentration.","check"),
 ("R9","ALL_MINORS","No more than 6 credits of minor courses may double count with business majors/concentrations.","check"),
 ("R10","CON_MIS","With Business Analytics: BMIS 301 counts for both; replace BMIS 302 in MIS with BMIS 443.","check"),
 ("R11","CON_LPP","No more than 6 credits from one department.","check"),
 ("R12","MIN_SUST","Business, Accounting and Economics majors cannot double count upper-division courses with this minor.","check"),
]
with open(f"{OUT}/rules.csv","w",newline="") as f:
    w = csv.writer(f); w.writerow(["rule_id","applies_to","rule","type"]); w.writerows(RULES)

# ---------------------------------------------------------------- validation
problems = []
for r in R:
    if r[7] == "COURSE_SET":
        pass
pids = {p[0] for p in P}
for p in P:
    if p[3] and p[3] not in pids: problems.append(("bad parent", p[0], p[3]))
for r in R:
    if r[0] not in pids: problems.append(("bad program", r[0]))
print("courses", len(C), "programs", len(P), "requirement rows", len(R), "(course check happens in build_all.py)")
print("problems:", problems or "none")
