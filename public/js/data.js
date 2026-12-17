/*
 * My Israel Gap Year — program data
 * Research date: 2026-11-24. Cycle: programs starting fall 2027 (2027–28).
 *
 * Rule: only put facts here that came from a source. Anything a program does not
 * publish stays null, and the UI shows it as "Not published — check the portal".
 * Each program's `sources` lists where its facts came from.
 */
(function () {
  // ---------- Shared building blocks ----------
  const MASA_GRANT = {
    name: "Masa Israel grant",
    amount: "Varies by program length and need. Confirm 2027–28 amounts with Masa before budgeting.",
    deadline: "Register at masaisrael.org once you are accepted. Need-based scholarship documents can go in up to 10 days after the program starts.",
    url: "https://www.masaisrael.org/funding/apply-for-masa/",
  };
  const FEDERATION = {
    name: "Local Jewish Federation (Boston: CJP)",
    amount: "Varies. For comparison, Atlanta's Federation offers up to $10,000 toward an Israel gap year.",
    deadline: "Ask your Federation; many run spring deadlines.",
    url: null,
  };

  const VISA_MASA = {
    program:
      "Gives you the Masa participation letter (from the Masa portal). Most programs guide you through the A/2 student visa, or file the in-Israel 'change of status' with you after you arrive.",
    student:
      "Either apply for the A/2 at your Israeli consulate before you leave (Masa recommends this), or enter Israel and finish the change of status with your program. Have ready: passport photo, a copy of your birth certificate, and your participation/acceptance letter. If you enter without a visa you also need an ETA-IL before you fly.",
  };
  const VISA_UNIVERSITY = {
    program: "Issues an acceptance letter showing your study dates and any funding.",
    student:
      "You must have the A/2 student visa BEFORE you arrive. Apply at your Israeli consulate about two months ahead. Typical documents: the consulate's form, a 5×5 cm photo, a passport with long validity (TAU asks for 18 months), the acceptance letter, proof of funds, a birth certificate (apostilled if asked), copies of your parents' passports, proof of health insurance and housing, and notarized consent from both parents if you are under 18.",
  };
  const VISA_DUAL_CITIZEN_NOTE =
    "Child of an Israeli parent? You are probably an Israeli citizen even if you have never held an Israeli passport. You cannot get a student visa, you must enter Israel on an Israeli passport, and you must settle your military status with the consulate (from age 16 and 4 months). Contact the consulate months ahead and get the answer in writing.";

  const DOCS_STANDARD = [
    { name: "Final high school transcript", note: "Usually requested after acceptance or at graduation." },
    { name: "Medical / health form", note: "Program-provided; usually due over the summer." },
    { name: "Passport valid for the whole year", note: "Masa: valid at least 6 months after entry and throughout your stay. Aim for 6+ months past the program's end date.", isPassport: true },
    { name: "Copy of birth certificate", note: "Needed for the A/2 visa." },
    { name: "Passport-style photo", note: "For the visa and program ID." },
    { name: "Masa registration confirmation", note: "Needed to receive the Masa grant." },
  ];

  const PARTS_MASA = ["Program application", "Masa registration (masaisrael.org)", "Application fee"];

  const JOINT_YESHIVA = {
    deadlines: [
      { label: "Joint Yeshiva Application", date: null, type: "regular", note: "Last cycle's form listed Sunday, Jan 11 (2026). The 2027–28 date is not posted yet; confirm with each yeshiva's office." },
    ],
    rolling: false,
    portal: { url: null, label: "Joint Yeshiva Application", parts: ["Joint Yeshiva Application", "Yeshiva interview", "Masa registration (masaisrael.org)"] },
    essays: { verified: false, items: [], note: "Prompts are in the Joint Yeshiva Application and are not public." },
    interview: { required: null, format: null, note: "Most yeshivot interview after the joint application; confirm with the office." },
    recs: { count: null, from: null, note: "Typically a rebbe or Judaic studies teacher; confirm in the joint application." },
    fees: { application: null, deposit: null, depositDeadline: null, note: null },
    aid: { program: ["Yeshiva-specific financial aid; ask the office"], outside: [MASA_GRANT, FEDERATION] },
    visa: VISA_MASA,
    decision: { release: null, commit: null, note: null },
  };

  const JOINT_SEM = {
    deadlines: [
      { label: "Joint Seminary Application", date: "2026-12-06", type: "regular", note: "Published deadline for the 2027–28 cycle (Israel Central Station deadline list)." },
    ],
    rolling: false,
    portal: { url: null, label: "Joint Seminary Application", parts: ["Joint Seminary Application", "Seminary interview", "Masa registration (masaisrael.org)"] },
    essays: { verified: false, items: [], note: "Prompts are in the Joint Seminary Application and are not public." },
    interview: { required: null, format: null, note: "Seminaries usually interview after the joint deadline; confirm with each one." },
    recs: { count: null, from: null, note: "Usually a Judaic studies teacher; confirm in the joint application." },
    fees: { application: null, deposit: null, depositDeadline: null, note: null },
    aid: { program: ["Seminary-specific financial aid; ask the office"], outside: [MASA_GRANT, FEDERATION] },
    visa: VISA_MASA,
    decision: { release: null, commit: null, note: null },
  };

  function unknownApp(extra) {
    return Object.assign(
      {
        deadlines: [],
        rolling: null,
        portal: { url: null, label: "Program application", parts: PARTS_MASA.slice() },
        essays: { verified: false, items: [], note: "Prompts are not public. Copy them in once you open the application." },
        interview: { required: null, format: null, note: null },
        recs: { count: null, from: null, note: null },
        fees: { application: null, deposit: null, depositDeadline: null, note: null },
        aid: { program: [], outside: [MASA_GRANT, FEDERATION] },
        visa: VISA_MASA,
        decision: { release: null, commit: null, note: null },
      },
      extra || {}
    );
  }

  // ---------- Programs ----------
  const programs = [
    {
      id: "year-course",
      name: "Young Judaea Year Course",
      short: "YC",
      operator: "Young Judaea",
      orientation: "pluralistic",
      gender: "coed",
      cities: ["jerusalem", "tel-aviv", "kibbutz"],
      base: "Jerusalem + Tel Aviv (kibbutz track available)",
      length: "~8–9 months · semester option",
      semesterOption: true,
      endDate: "2028-06-01",
      costUSD: 32100,
      costText: "$32,100 early / $33,600 standard (after Masa) · semester $16,900",
      credit: true,
      israeliPeers: "some",
      focus: ["internships", "volunteering", "travel", "kibbutz", "culinary"],
      blurb:
        "The largest and longest-running Israel gap year. A semester each in Jerusalem and Tel Aviv. Tracks include internships, MDA, IDF experience, kibbutz, Pardes learning and culinary. A European heritage trip is included. Each year 18 Israeli teens join for a year before the IDF, fully part of the group.",
      website: "https://www.youngjudaea.org/programs/yearcourse/",
      app: {
        deadlines: [
          { label: "Early Action (apply + $5,000 deposit)", date: "2026-12-15", type: "priority", note: "Locks in $32,100 tuition." },
          { label: "Standard deadline", date: "2027-06-01", type: "regular", note: "Tuition rises to $33,600 from Dec 16." },
        ],
        rolling: false,
        portal: {
          url: "https://www.regpacks.com/register/young-judaea-year-course-2027",
          label: "Regpack: Year Course 2027",
          parts: ["Regpack application", "$100 application fee", "$5,000 deposit (early action)", "Masa registration (masaisrael.org)", "Young Judaea scholarship application"],
        },
        essays: { verified: false, items: [], note: "Prompts are inside the Regpack application and are not posted publicly. YJ says the application works best in Chrome or Firefox." },
        interview: { required: null, format: null, note: "Not stated publicly." },
        recs: { count: null, from: null, note: "Not stated publicly." },
        fees: {
          application: "$100 (non-refundable)",
          deposit: "$5,000",
          depositDeadline: "2026-12-15",
          note: "Payment plan: $5,000 Jan 1 → $11,000 total by Mar 1 → $18,000 by Jun 1 → balance Aug 1, 2027. Cancel before Jun 1, 2027 and you lose only the $100 fee.",
        },
        aid: {
          program: ["Young Judaea need-based scholarships (you must be registered first)"],
          outside: [MASA_GRANT, FEDERATION],
        },
        visa: VISA_MASA,
        decision: { release: null, commit: null, note: "Not published." },
      },
      sources: ["https://www.youngjudaea.org/tuition", "https://www.youngjudaea.org/apply"],
    },
    {
      id: "aardvark",
      name: "Aardvark Israel",
      short: "AV",
      operator: "Aardvark Israel",
      orientation: "pluralistic",
      gender: "coed",
      cities: ["jerusalem", "tel-aviv"],
      base: "Apartments in Jerusalem and Tel Aviv",
      length: "Full year or semester (Aug or Jan start)",
      semesterOption: true,
      endDate: "2028-06-01",
      costUSD: 26990,
      costText: "$26,990 year / $14,990 semester (2027–28) · meals and flights not included",
      credit: true,
      israeliPeers: "none",
      focus: ["internships", "volunteering", "tech", "culinary", "travel"],
      blurb:
        "Live independently in city apartments with weekly trips, ulpan and an internship or volunteer placement. Classic, Tech, Service and Culinary tracks. Optional add-ons ($1,999) include Marva, MDA and Sea Sports; trips abroad cost $2,650–2,950. College credit through JTS.",
      website: "https://aardvarkisrael.com/",
      app: {
        deadlines: [{ label: "Rolling admissions", date: null, type: "rolling", note: "Spots fill on a first-come basis. Apply early." }],
        rolling: true,
        portal: { url: "https://aardvarkisrael.com/", label: "Aardvark application", parts: ["Aardvark application", "Masa registration (masaisrael.org)", "Track & add-on selection"] },
        essays: { verified: false, items: [], note: "Prompts are not public." },
        interview: { required: null, format: null, note: "Aardvark runs admissions interviews; format not published." },
        recs: { count: null, from: null, note: null },
        fees: { application: null, deposit: null, depositDeadline: null, note: "Most participants get an automatic Masa grant, deducted from tuition. JTS credit is $1,000 per semester." },
        aid: { program: ["Aardvark scholarships (ask admissions)"], outside: [MASA_GRANT, FEDERATION] },
        visa: VISA_MASA,
        decision: { release: null, commit: null, note: null },
      },
      sources: ["https://aardvarkisrael.com/aardvark-israel/tuition/"],
    },
    {
      id: "nativ",
      name: "Nativ (USY × Aardvark)",
      short: "NV",
      operator: "USCJ / USY with Aardvark Israel",
      orientation: "conservative",
      gender: "coed",
      cities: ["jerusalem", "tel-aviv"],
      base: "Jerusalem (semester 1) → Tel Aviv (semester 2)",
      length: "Full academic year",
      semesterOption: false,
      endDate: "2028-06-01",
      costUSD: null,
      costText: "Not published (run with Aardvark, so likely similar)",
      credit: true,
      israeliPeers: "none",
      focus: ["leadership", "internships", "volunteering", "text-study"],
      blurb:
        "The Conservative/Masorti movement's gap year, relaunched in September 2026. Egalitarian Shomer Shabbat community in kosher apartments. Ulpan, courses accredited by a US university, volunteering or internships, leadership training and Masorti learning.",
      website: "https://www.nativ.org/",
      app: unknownApp({
        portal: { url: "https://www.nativ.org/", label: "Nativ / USY", parts: ["Nativ application", "Masa registration (masaisrael.org)"] },
        aid: { program: ["USCJ scholarship fund (raising $130,000 for the relaunched cohorts)"], outside: [MASA_GRANT, FEDERATION] },
      }),
      sources: ["https://uscj.org/usy-partners-with-aardvark-israel-for-a-gap-year-program-like-no-other/"],
    },
    {
      id: "kivunim",
      name: "Kivunim",
      short: "KV",
      operator: "Kivunim Institute",
      orientation: "pluralistic",
      gender: "coed",
      cities: ["jerusalem", "abroad"],
      base: "Jerusalem (Mishkenot Sha'ananim guesthouse)",
      length: "8 months",
      semesterOption: false,
      endDate: "2028-05-31",
      costUSD: null,
      costText: "Not published · all-inclusive (flights, meals, international travel)",
      credit: true,
      israeliPeers: "none",
      focus: ["academics", "travel"],
      blurb:
        "An academic year based in Jerusalem with about 8–10 weeks of travel to up to 12 countries, from Morocco to India. Courses in Arabic, Hebrew, Middle East studies and Jewish civilization, plus an art course with an artist-in-residence. Up to 30 credits through Hebrew College (Boston).",
      website: "https://www.kivunim.org/",
      app: {
        deadlines: [
          { label: "Early enrollment discount", date: "2026-12-31", type: "priority", note: "Enroll by this date for the discount." },
          { label: "Rolling admissions", date: null, type: "rolling", note: "Applications are processed year-round until full." },
        ],
        rolling: true,
        portal: { url: "https://www.kivunim.org/register-with-regpack", label: "Kivunim (Regpack)", parts: ["Online application", "Essays", "Financial aid request (optional)", "Masa registration (masaisrael.org)"] },
        essays: { verified: false, items: [], note: "Kivunim says essays should be 500 words or more. The prompts themselves are in the application." },
        interview: { required: null, format: null, note: null },
        recs: { count: null, from: null, note: null },
        fees: { application: null, deposit: null, depositDeadline: null, note: "Hebrew College transcript (optional, for credit): $1,700." },
        aid: {
          program: ["Kivunim need-based scholarships and interest-free loans: send a copy of your FAFSA plus a written request from your family"],
          outside: [MASA_GRANT, FEDERATION, { name: "Synagogue / JCC / Jewish education bureau funds", amount: "Varies", deadline: "Ask locally", url: null }],
        },
        visa: VISA_MASA,
        decision: { release: null, commit: null, note: null },
      },
      sources: ["https://www.kivunim.org/admissions", "https://www.kivunim.org/israel"],
    },
    {
      id: "hevruta",
      name: "Hevruta Gap-Year Program",
      short: "HV",
      operator: "Shalom Hartman Institute",
      orientation: "pluralistic",
      gender: "coed",
      cities: ["jerusalem"],
      base: "Apartments in south Jerusalem, near the Hartman campus",
      length: "September → early June",
      semesterOption: false,
      endDate: "2028-06-10",
      costUSD: 39000,
      costText: "$39,000 (Hartman site; Masa's 2025–26 table lists $32,500)",
      credit: false,
      israeliPeers: "integrated",
      focus: ["text-study", "academics", "volunteering", "internships", "leadership"],
      blurb:
        "North American students and Israeli pre-army students in one pluralistic community. Talmud at several levels, including a Yeshiva track. Seminars on Jewish thought and contemporary Israel, including the conflict and shared society. One afternoon of volunteering and one morning of internship each week. Kosher, with communal Shabbat.",
      website: "https://www.hartman.org.il/program/hevruta-gap-year-program/",
      app: {
        deadlines: [
          { label: "Early Action", date: "2026-12-30", type: "priority", note: "Non-binding. Apply by then to interview and get your admissions decision earlier." },
          { label: "Regular Decision", date: "2027-01-30", type: "regular", note: "Applications are also reviewed on a rolling basis." },
        ],
        rolling: false,
        portal: {
          url: "https://hartman.tfaforms.net/4721070",
          label: "Hevruta Application – Cohort 14, 2027–2028",
          parts: [
            "Personal & family information",
            "Educational & Jewish background",
            "Short answers (3)",
            "Personal viewpoint essays (3)",
            "Reference contact",
            "Photo",
            "60-second intro video",
            "$100 application fee",
            "Masa registration (masaisrael.org)",
          ],
        },
        essays: {
          verified: true,
          note: "Copied word for word from the 2027–28 application form.",
          items: [
            { prompt: "Please describe any relevant leadership positions you have held while in high school.", limit: "100 words max" },
            { prompt: "Please describe any relevant volunteer experiences you participated in during high school.", limit: "100 words max" },
            {
              prompt:
                "Hevruta is looking for students who are 1) deeply engaged in Jewish life, 2) who have questions about the Jewish world and are committed to exploring those questions and 3) who thrive in community and academic settings. Which of these 3 elements do you feel is currently your strongest and how does it appear in your life? Which of the 3 elements are you looking to further develop and why?",
              limit: "250 words max",
            },
            { prompt: "Describe your relationship with Israel: When has that relationship been most meaningful and when has it been most challenging?", limit: "500 words max" },
            { prompt: "Where do you see hope for the Jewish future? What part do you imagine yourself playing? Over the past few years, how has the Jewish community inspired you?", limit: "500 words max" },
            { prompt: "If accepted, what do you hope to gain from participating in Hevruta — and how do you see that manifesting in your life as a Jewish leader in college and beyond?", limit: "500 words max" },
            { prompt: "Introduction video: describe a day in your life. No professional equipment, minimal editing — just talk like yourself.", limit: "60 seconds max" },
          ],
        },
        interview: { required: true, format: "Format not stated. You are interviewed only after every part of the form is complete.", note: null },
        recs: {
          count: 1,
          from: "A high school teacher, rabbi, Jewish educator, camp director or someone else who knows you well (not family). You give their contact details and Hevruta contacts them.",
          note: null,
        },
        fees: { application: "$100 (non-refundable)", deposit: null, depositDeadline: null, note: null },
        aid: { program: ["Hevruta / Hartman financial aid (ask office.hevruta@shi.org.il)"], outside: [MASA_GRANT, FEDERATION] },
        visa: VISA_MASA,
        decision: { release: null, commit: null, note: "Rolling review; decision dates not published." },
      },
      sources: ["https://www.hartman.org.il/program/hevruta-gap-year-program/", "https://hartman.tfaforms.net/4721070"],
    },
    {
      id: "kol-ami",
      name: "Kol Ami Mechina",
      short: "KA",
      operator: "Kol Ami",
      orientation: "pluralistic",
      gender: "coed",
      cities: ["jerusalem", "north", "kibbutz"],
      base: "Jerusalem area and the north (Kiryat Anavim, Kibbutz Amir, Carmiel)",
      length: "6–12 months (semester option)",
      semesterOption: true,
      endDate: "2028-06-30",
      costUSD: 10000,
      costText: "From ~$10,000 (Go Overseas) · $13,000 (Masa 2025–26)",
      credit: false,
      israeliPeers: "integrated",
      focus: ["leadership", "army-prep", "outdoors", "volunteering"],
      blurb:
        "A pre-army mechina where at least half the group is Israeli, from religious, secular and in-between backgrounds. Jewish Peoplehood classes, pre-IDF fitness and Krav Maga, hiking Israel off the beaten path, and community volunteering. The lowest-cost serious option.",
      website: "https://www.kolami.org.il/",
      app: unknownApp({ portal: { url: "https://www.kolami.org.il/apply-now", label: "Kol Ami: Apply Now", parts: PARTS_MASA.slice() } }),
      sources: ["https://www.gooverseas.com/gap-year/israel/program/230632", "https://www.masaisrael.org/our-programs/gap-year-in-israel/"],
    },
    {
      id: "bnei-akiva-mechina",
      name: "Bnei Akiva Mechina Olamit",
      short: "MO",
      operator: "World Bnei Akiva",
      orientation: "mo-coed",
      gender: "coed",
      cities: ["jerusalem"],
      base: "Beit Bnei Akiva, Jerusalem (seminars around Israel)",
      length: "9.5 months (6-month option)",
      semesterOption: true,
      endDate: "2028-06-15",
      costUSD: null,
      costText: "₪95,000 full / ₪65,000 6-month (2026–27) · early bird ₪90k / ₪60k",
      credit: false,
      israeliPeers: "integrated",
      focus: ["leadership", "army-prep", "text-study"],
      blurb:
        "A religious-Zionist co-ed mechina alongside Israeli pre-army peers. IDF ethics and structure classes, physical training three times a week and a Tzahal Week. Ulpan at three levels. The program runs in English for the first three months, then fully in Hebrew.",
      website: "https://www.worldbneiakiva.org/mechina-more",
      app: {
        deadlines: [{ label: "Early bird (₪15,000 deposit)", date: "2026-12-15", type: "priority", note: "Locks in last year's price (₪90,000 full / ₪60,000 6-month)." }],
        rolling: null,
        portal: { url: "https://www.worldbneiakiva.org/mechina-more", label: "World Bnei Akiva application", parts: ["Online application", "Interview", "₪15,000 deposit", "Masa registration (masaisrael.org)"] },
        essays: { verified: false, items: [], note: "Prompts are not public." },
        interview: { required: null, format: null, note: "Bnei Akiva's Kadima program interviews every applicant; confirm whether Mechina does the same." },
        recs: { count: null, from: null, note: null },
        fees: { application: null, deposit: "₪15,000", depositDeadline: "2026-12-15", note: "Prices are in shekels; the dollar cost moves with the exchange rate." },
        aid: { program: [], outside: [MASA_GRANT, FEDERATION] },
        visa: VISA_MASA,
        decision: { release: null, commit: null, note: null },
      },
      sources: ["https://www.worldbneiakiva.org/mechina-more"],
    },
    {
      id: "bnei-akiva-kadima",
      name: "Bnei Akiva Kadima",
      short: "KD",
      operator: "World Bnei Akiva",
      orientation: "mo-coed",
      gender: "coed",
      cities: ["jerusalem", "kibbutz"],
      base: "Jerusalem (Chavat Hanoar, Katamon / Beit Bnei Akiva) + kibbutz",
      length: "9 months",
      semesterOption: false,
      endDate: "2028-06-30",
      costUSD: null,
      costText: "₪118,000 (2027–28) · ₪3,000 early-bird discount",
      credit: false,
      israeliPeers: "some",
      focus: ["internships", "volunteering", "kibbutz", "outdoors", "text-study"],
      blurb:
        "A Modern Orthodox co-ed year built in modules: High Holidays, kibbutz, a work placement, MDA or Marva electives, volunteering, the Shvil Yisrael hike and seminars. Optional Torah enrichment track and Poland trip.",
      website: "https://www.worldbneiakiva.org/kadima",
      app: {
        deadlines: [{ label: "Early bird (₪15,000 deposit → ₪3,000 off)", date: "2026-12-15", type: "priority", note: null }],
        rolling: null,
        portal: { url: "https://www.worldbneiakiva.org/kadima", label: "Kadima: Apply Here", parts: ["Online application", "Interview", "₪15,000 deposit", "Masa registration (masaisrael.org)"] },
        essays: { verified: false, items: [], note: "Prompts are not public. You can sign back into the application as many times as you need." },
        interview: { required: true, format: "Format not stated. Used to get to know you, check fit, and answer your questions.", note: null },
        recs: { count: null, from: null, note: null },
        fees: { application: null, deposit: "₪15,000", depositDeadline: "2026-12-15", note: null },
        aid: { program: [], outside: [MASA_GRANT, FEDERATION] },
        visa: VISA_MASA,
        decision: { release: null, commit: null, note: "Acceptance comes shortly after the interview." },
      },
      sources: ["https://www.worldbneiakiva.org/kadima"],
    },
    {
      id: "habonim-workshop",
      name: "Habonim Dror Workshop",
      short: "HD",
      operator: "Habonim Dror North America",
      orientation: "secular",
      gender: "coed",
      cities: ["kibbutz", "tel-aviv", "north", "abroad"],
      base: "Kibbutz Ein HaShofet → Tel Aviv → South Africa + Kibbutz Ravid",
      length: "8.5 months (Sept 2027 – May 2028)",
      semesterOption: false,
      endDate: "2028-05-31",
      costUSD: null,
      costText: "See hdnaisrael.org/payment (includes food and housing)",
      credit: false,
      israeliPeers: "some",
      focus: ["leadership", "volunteering", "kibbutz", "travel"],
      blurb:
        "A Labor Zionist youth movement year in three parts: Shorashim on kibbutz, Anafim living independently in Tel Aviv while volunteering with Israeli youth, and Adama as camp counselors in South Africa followed by farm work on Kibbutz Ravid. Includes Poland and a conflict seminar week.",
      website: "https://www.hdnaisrael.org/workshop",
      app: unknownApp({ portal: { url: "https://www.hdnaisrael.org/workshop", label: "Workshop", parts: PARTS_MASA.slice() } }),
      sources: ["https://www.hdnaisrael.org/workshop"],
    },
    {
      id: "tau-eli",
      name: "Tel Aviv University: ELI Gap Year",
      short: "TAU",
      operator: "TAU Lowy International School",
      orientation: "secular",
      gender: "coed",
      cities: ["tel-aviv"],
      base: "Tel Aviv University campus",
      length: "Aug–May, or one semester (fall or spring)",
      semesterOption: true,
      endDate: "2028-05-31",
      costUSD: 21250,
      costText: "$14,000 / semester · $28,000 / year incl. housing (TAU site) · $21,250 (Masa 2025–26)",
      credit: true,
      israeliPeers: "some",
      focus: ["academics", "tech", "leadership"],
      blurb:
        "At least four for-credit TAU courses, plus workshops in cybersecurity, AI, entrepreneurship and Jewish peoplehood. Research in TAU labs and mentorship from Israeli entrepreneurs. Credits count toward a TAU degree.",
      website: "https://international.tau.ac.il/eli-gap-year",
      app: unknownApp({
        deadlines: [{ label: "Spring 2027 intake", date: null, type: "rolling", note: "Rolling applications." }],
        rolling: true,
        portal: { url: "https://international.tau.ac.il/eli-gap-year", label: "TAU International", parts: ["TAU application", "Transcript (GPA 3.0+)", "Proof of English proficiency", "Masa registration (masaisrael.org)"] },
        visa: VISA_UNIVERSITY,
      }),
      sources: ["https://international.tau.ac.il/eli-gap-year", "https://international.tau.ac.il/student-visa"],
    },
    {
      id: "huji-first-year",
      name: "Hebrew University: Rothberg First-Year",
      short: "HU",
      operator: "Rothberg International School",
      orientation: "secular",
      gender: "coed",
      cities: ["jerusalem"],
      base: "Mount Scopus, Jerusalem",
      length: "Year or semester",
      semesterOption: true,
      endDate: "2028-06-30",
      costUSD: 13000,
      costText: "$13,000–22,220 (Masa 2025–26)",
      credit: true,
      israeliPeers: "none",
      focus: ["academics"],
      blurb: "A first year of university study abroad with transferable credits. The most college-like option on the list.",
      website: "https://overseas.huji.ac.il/academics/undergraduate-programs/gap-year-programs/first-year/",
      app: unknownApp({ visa: VISA_UNIVERSITY }),
      sources: ["https://overseas.huji.ac.il/academics/undergraduate-programs/gap-year-programs/first-year/", "https://www.masaisrael.org/our-programs/gap-year-in-israel/"],
    },
    {
      id: "bar-ilan-xp",
      name: "Bar-Ilan University: Israel XP",
      short: "XP",
      operator: "Bar-Ilan University",
      orientation: "mo-coed",
      gender: "coed",
      cities: ["tel-aviv"],
      base: "Bar-Ilan campus, Ramat Gan (Tel Aviv area)",
      length: "Year or semester",
      semesterOption: true,
      endDate: "2028-06-30",
      costUSD: 27900,
      costText: "$27,900 (Masa 2025–26)",
      credit: true,
      israeliPeers: "none",
      focus: ["academics", "volunteering", "internships"],
      blurb: "University courses plus community service, Israel advocacy training, MDA training and internships, with a focus on Jewish identity. Group Shabbatot.",
      website: "https://israelxp.com/",
      app: unknownApp({ visa: VISA_UNIVERSITY }),
      sources: ["https://biuinternational.com/program/gap-year-israel-xp/", "https://www.masaisrael.org/our-programs/gap-year-in-israel/"],
    },
    {
      id: "maccabi",
      name: "Masa Maccabi Gap Year",
      short: "MC",
      operator: "Maccabi World Union",
      orientation: "secular",
      gender: "coed",
      cities: ["tel-aviv"],
      base: "Tel Aviv area",
      length: "8 months",
      semesterOption: false,
      endDate: "2028-06-30",
      costUSD: 28500,
      costText: "$28,500 (Masa 2025–26)",
      credit: false,
      israeliPeers: "some",
      focus: ["sports", "leadership", "internships"],
      blurb: "For Maccabi madrichim (counselors) and young leaders aged 18–19. Combines sports, leadership and Israeli participants.",
      website: "https://www.masaisrael.org/program/masa-maccabi-gap-year/",
      app: unknownApp(),
      sources: ["https://www.masaisrael.org/program/masa-maccabi-gap-year/"],
    },
    {
      id: "torah-tech",
      name: "Torah Tech",
      short: "TT",
      operator: "Torah Tech",
      orientation: "orthodox",
      gender: "men",
      cities: ["tel-aviv"],
      base: "Tel Aviv",
      length: "Full year",
      semesterOption: false,
      endDate: "2028-06-30",
      costUSD: 38000,
      costText: "$38,000 (Masa 2025–26)",
      credit: true,
      israeliPeers: "none",
      focus: ["text-study", "internships", "tech"],
      blurb: "For young men: intensive Torah study in the beit midrash combined with business and startup internships in Tel Aviv.",
      website: "https://torahtech.co/",
      app: unknownApp(),
      sources: ["https://www.masaisrael.org/program/masa-torah-tech/", "https://www.masaisrael.org/our-programs/gap-year-in-israel/"],
    },
    {
      id: "arevim",
      name: "Arevim: Masa Year of Service",
      short: "AR",
      operator: "Hanoar Hatzioni / Masa",
      orientation: "secular",
      gender: "coed",
      cities: ["tel-aviv"],
      base: "Tel Aviv",
      length: "8–10 months",
      semesterOption: false,
      endDate: "2028-06-30",
      costUSD: null,
      costText: "Not retrieved",
      credit: false,
      israeliPeers: "some",
      focus: ["volunteering"],
      blurb: "A long-term volunteer year for ages 18–20. Applicants need to be self-sufficient and speak good English or Hebrew.",
      website: "https://www.hholamit.org.il/en/apply-now-arevim-masa-year-of-service/",
      app: unknownApp({ portal: { url: "https://www.hholamit.org.il/en/apply-now-arevim-masa-year-of-service/", label: "Arevim: Apply now", parts: PARTS_MASA.slice() } }),
      sources: ["https://www.masaisrael.org/program/masa-year-of-service-arevim/"],
    },
    {
      id: "shnat-netzer",
      name: "Shnat Netzer",
      short: "SN",
      operator: "Netzer Olami (World Union for Progressive Judaism)",
      orientation: "reform",
      gender: "coed",
      cities: ["jerusalem", "kibbutz"],
      base: "Jerusalem, with kibbutz accommodation",
      length: "Year",
      semesterOption: false,
      endDate: "2028-06-30",
      costUSD: null,
      costText: "Not retrieved",
      credit: false,
      israeliPeers: "some",
      focus: ["leadership", "volunteering", "kibbutz"],
      blurb: "The Reform/Progressive youth movement's flagship gap year, for ages 17–20. Most participants come from the UK, Australia and other Netzer countries.",
      website: "https://wupj.org/shnat-netzer/",
      app: unknownApp(),
      sources: ["https://www.masaisrael.org/program/shnat-netzer-olami/", "https://wupj.org/shnat-netzer/"],
    },

    // ---- Yeshivot (men) — Joint Yeshiva Application ----
    yeshiva("har-etzion", "Yeshivat Har Etzion (Gush)", "HE", "Alon Shvut, Gush Etzion", ["gush-etzion"], "Hesder yeshiva; overseas students learn alongside Israeli students.", "https://www.masaisrael.org/program/yeshivat-har-etzion-the-dr-william-major-overseas-students-program/"),
    yeshiva("hakotel", "Yeshivat Hakotel", "HK", "Old City, Jerusalem", ["jerusalem"], "Hesder yeshiva in the Old City.", "https://www.masaisrael.org/program/yeshivat-hakotel/"),
    yeshiva("orayta", "Yeshivat Orayta", "OR", "Old City, Jerusalem", ["jerusalem"], "Yeshiva for overseas students in the Old City.", "https://yearinisrael.com/"),
    yeshiva("migdal-hatorah", "Yeshivat Migdal HaTorah", "MH", "Modi'in", ["central"], "Yeshiva for overseas students in Modi'in.", "https://www.masaisrael.org/program/migdal-hatorah/"),
    yeshiva("kby", "Yeshivat Kerem B'Yavneh", "KBY", "Yavne", ["central"], "Hesder yeshiva in Yavne.", "https://www.masaisrael.org/program/yeshivat-kerem-byavneh/"),
    yeshiva("ashreinu", "Yeshivat Ashreinu", "AS", "Beit Shemesh", ["beit-shemesh"], "Yeshiva in Beit Shemesh.", "https://www.masaisrael.org/program/yeshivat-ashreinu/"),

    // ---- Midrashot / Seminaries (women) ----
    seminary("migdal-oz", "Midreshet Migdal Oz", "MZ", "Gush Etzion", ["gush-etzion"], "Beit midrash for women; overseas program.", "https://www.israelcentralstation.com/deadlines/"),
    seminary("nishmat", "Nishmat (Shana Ba'Aretz)", "NS", "Jerusalem", ["jerusalem"], "Women's Torah learning center; gap year program.", "https://www.israelcentralstation.com/deadlines/"),
    seminary("ein-hanetziv", "Midreshet Ein HaNetziv", "EN", "Kibbutz Ein HaNetziv (north)", ["north", "kibbutz"], "Midrasha on a religious kibbutz.", "https://www.israelcentralstation.com/deadlines/"),
    {
      id: "michlalah",
      name: "Michlalah Yerushalayim (Machal)",
      short: "ML",
      operator: "Michlalah Jerusalem College",
      orientation: "orthodox",
      gender: "women",
      cities: ["jerusalem"],
      base: "Jerusalem",
      length: "Year",
      semesterOption: false,
      endDate: "2028-06-30",
      costUSD: null,
      costText: "Not researched yet",
      credit: null,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Seminary for overseas students. Uses its own application, with an entrance exam and interview.",
      website: "https://www.israelcentralstation.com/deadlines/",
      app: Object.assign({}, JOINT_SEM, {
        deadlines: [
          { label: "Application + all documents", date: "2026-12-01", type: "regular", note: "Documents are due one week before your interview or Dec 1, whichever comes first." },
          { label: "Entrance exam", date: null, type: "other", note: "Published dates disagree (Dec 2 vs Dec 9, 2026). Confirm with Michlalah." },
        ],
        portal: { url: null, label: "Michlalah application", parts: ["Application", "Documents", "Entrance exam", "Interview", "Masa registration (masaisrael.org)"] },
        interview: { required: true, format: "Interviews run from mid-December.", note: null },
      }),
      sources: ["https://www.israelcentralstation.com/deadlines/"],
    },
    {
      id: "lindenbaum",
      name: "Midreshet Lindenbaum",
      short: "LB",
      operator: "Ohr Torah Stone",
      orientation: "orthodox",
      gender: "women",
      cities: ["jerusalem"],
      base: "Jerusalem",
      length: "Year (also a 3-month pre-army track)",
      semesterOption: false,
      endDate: "2028-06-30",
      costUSD: null,
      costText: "Not researched yet",
      credit: null,
      israeliPeers: "some",
      focus: ["text-study"],
      blurb: "Midrasha with several tracks for overseas students, including a 3-month pre-army program (August–November).",
      website: "https://www.midreshet-lindenbaum.org.il/",
      app: Object.assign({}, JOINT_SEM, {
        deadlines: [{ label: "Application deadline", date: null, type: "regular", note: "Not found. Check whether Lindenbaum uses the Joint Seminary Application (Dec 6, 2026)." }],
      }),
      sources: ["https://www.midreshet-lindenbaum.org.il/israeli-programs/"],
    },
  ];

  function yeshiva(id, name, short, base, cities, blurb, source) {
    return {
      id, name, short, operator: name, orientation: "orthodox", gender: "men", cities, base,
      length: "Year (many students stay a second year)", semesterOption: false, endDate: "2028-06-30",
      costUSD: null, costText: "Not researched yet", credit: null, israeliPeers: blurb.indexOf("Israeli") >= 0 ? "some" : "none",
      focus: ["text-study"], blurb: blurb + " Uses the Joint Yeshiva Application.", website: source,
      app: JSON.parse(JSON.stringify(JOINT_YESHIVA)), sources: [source, "https://www.israelcentralstation.com/deadlines/"],
    };
  }
  function seminary(id, name, short, base, cities, blurb, source) {
    return {
      id, name, short, operator: name, orientation: "orthodox", gender: "women", cities, base,
      length: "Year", semesterOption: false, endDate: "2028-06-30",
      costUSD: null, costText: "Not researched yet", credit: null, israeliPeers: "none",
      focus: ["text-study"], blurb: blurb + " Uses the Joint Seminary Application.", website: source,
      app: JSON.parse(JSON.stringify(JOINT_SEM)), sources: [source],
    };
  }


  // ---------- Added 2026-11-25: programs from the Masa listings the user shared ----------
  // Several are built for students outside North America; `audience` says who each one is for.
  programs.push(
    {
      id: "fzy-year-course",
      name: "FZY Year Course",
      short: "FZY",
      operator: "FZY (UK), in partnership with Young Judaea",
      orientation: "pluralistic",
      gender: "coed",
      cities: ["jerusalem", "tel-aviv"],
      base: "Jerusalem semester (Machon Institute) → Tel Aviv semester",
      length: "9 months (Sept 2, 2027 – May 11, 2028, provisional)",
      semesterOption: true,
      endDate: "2028-05-11",
      costUSD: null,
      costText: "£23,499 early bird (to Dec 31, 2026) · £23,999 to Apr 22, 2027 · £24,250 after · one semester from £13,499 · includes London–Tel Aviv flights",
      credit: null,
      israeliPeers: "some",
      focus: ["academics", "internships", "volunteering", "travel"],
      audience: "FZY's UK version of Year Course, priced in pounds with London flights and its own registration. If you're in North America, compare it with Young Judaea Year Course, which has US-dollar pricing and its own application.",
      blurb:
        "A Jerusalem semester of core courses and electives at the Machon Institute (with a week in Poland), a Zman Yachad period of electives and trips, then a Tel Aviv semester on an internship/volunteering track or the Magen David Adom track, with ulpan twice a week.",
      website: "https://www.fzy.org.uk/yearcourse",
      app: unknownApp({
        deadlines: [
          { label: "Early-bird price ends", date: "2026-12-31", type: "priority", note: "£23,499 full year / £13,499 semester." },
          { label: "Application form deadline", date: "2027-04-22", type: "regular", note: "After this the price rises to £24,250 (full year)." },
        ],
        portal: { url: "https://www.regpacks.com/register/yearcourse", label: "FZY Year Course registration (Regpacks)", parts: ["Registration form", "£500 deposit", "Masa registration (masaisrael.org)"] },
        fees: { application: null, deposit: "£500 (on registration)", depositDeadline: null, note: null },
        aid: { program: ["FZY says subsidies are available from several organisations; ask FZY"], outside: [MASA_GRANT] },
      }),
      sources: ["https://www.fzy.org.uk/yearcourse", "https://www.fzy.org.uk/programmebreakdown", "https://www.masaisrael.org/program/fzy-year-course/"],
    },
    {
      id: "ba-torani",
      name: "Bnei Akiva Torani",
      short: "TOR",
      operator: "World Bnei Akiva / Bnei Akiva UK",
      orientation: "mo-coed",
      gender: "coed",
      cities: ["jerusalem", "kibbutz"],
      base: "Partner yeshivot and midrashot (Yeshivat Eretz Hatzvi, Midreshet Harova, Midreshet Amit, Yeshivat Hakotel) + kibbutz",
      length: "9 months (September – June)",
      semesterOption: false,
      endDate: "2028-06-30",
      costUSD: null,
      costText: "Programme fee not yet announced (paid to Bnei Akiva UK; covers group flights, admin and programming) · plus the host yeshiva or midrasha's own fee",
      credit: null,
      israeliPeers: "some",
      focus: ["text-study", "leadership", "kibbutz", "volunteering"],
      audience: "For participants from the UK, Europe and Canada. Men learn at a partner yeshiva and women at a partner midrasha, with Bnei Akiva seminars together.",
      blurb:
        "Most of the year is spent learning at a partner yeshiva or midrasha, with Bnei Akiva seminars, leadership training, Shabbatonim, a kibbutz stint, volunteering, Succot and pre-Pesach seminars, and Shabbat with an Israeli Bnei Akiva branch.",
      website: "https://www.worldbneiakiva.org/torani",
      app: unknownApp({
        portal: { url: "https://www.worldbneiakiva.org/apply", label: "World Bnei Akiva: Apply", parts: ["Online application (you can sign back in)", "Masa registration (masaisrael.org)", "Interview", "Agree a payment plan to confirm your place"] },
        interview: { required: true, format: "After your application is reviewed. Used to get to know you, check fit and answer your questions. Format not stated.", note: null },
        aid: { program: ["Masa automatic grant for Hachshara participants, plus needs-based funding", "A UJIA subsidy may be available"], outside: [MASA_GRANT] },
        decision: { release: null, commit: null, note: "Shortly after the interview." },
      }),
      sources: ["https://www.worldbneiakiva.org/torani", "https://www.worldbneiakiva.org/apply", "https://www.masaisrael.org/program/world-bnei-akiva-torani"],
    },
    {
      id: "ba-mta",
      name: "Bnei Akiva MTA",
      short: "MTA",
      operator: "World Bnei Akiva",
      orientation: "mo-coed",
      gender: "coed",
      cities: ["jerusalem", "gush-etzion", "kibbutz"],
      base: "Partner institutions: Machon Maayan, Midreshet Harova, Yeshivat Eretz Hatzvi, Yeshivat Har Etzion",
      length: "10 months, February – December (2026 cohort: Feb 3 – Dec 27)",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "₪115,000 (2026 cohort) · tuition, seminars, tiyulim, accommodation, special Shabbatot, group transport, staff and medical insurance",
      credit: null,
      israeliPeers: "some",
      focus: ["text-study", "leadership", "volunteering", "kibbutz"],
      audience: "World Bnei Akiva's year for Australia, New Zealand and South Africa (MTA = Midreshet Torah Va'Avodah). It runs February to December to fit the southern-hemisphere school year.",
      blurb:
        "Intensive learning at partner yeshivot and midrashot, plus leadership seminars, Sar-El army-base volunteering (not always for the whole group), tiyulim, kibbutz and summer volunteering, a Poland journey and Shoah seminar, and Shabbat with Israeli Bnei Akiva branches.",
      website: "https://www.worldbneiakiva.org/mta",
      app: unknownApp({
        deadlines: [{ label: "Application deadline (2027 cohort)", date: "2026-06-30", type: "regular", note: "For the February 2027 start." }],
        portal: { url: "https://www.worldbneiakiva.org/application-2027", label: "MTA 2027 application", parts: ["Online application", "Masa registration (masaisrael.org)", "Interview", "Agree a payment plan to confirm your place"] },
        interview: { required: true, format: "After your application is reviewed. Format not stated.", note: null },
        aid: { program: ["Masa automatic grant for Hachshara participants, plus needs-based funding"], outside: [MASA_GRANT] },
        decision: { release: null, commit: null, note: "Shortly after the interview." },
      }),
      sources: ["https://www.worldbneiakiva.org/mta", "https://www.worldbneiakiva.org/application-2027"],
    },
    {
      id: "ytva",
      name: "Yeshivat Torah V'Avodah (YTVA)",
      short: "YTVA",
      operator: "Bnei Akiva of the US & Canada",
      orientation: "orthodox",
      gender: "men",
      cities: ["jerusalem"],
      base: "Baka, Jerusalem",
      length: "8–10 months (Masa listing)",
      semesterOption: false,
      endDate: "2028-06-30",
      costUSD: null,
      costText: "Tuition not published · $4,000 non-refundable registration fee after acceptance",
      credit: null,
      israeliPeers: "some",
      focus: ["text-study", "army-prep"],
      blurb:
        "The Bnei Akiva Hesder yeshiva in Baka: three sedarim a day anchored by a Gemara shiur, twice-daily 'Passion Shiurim' (philosophy, history, Tanach, tefillah, Chassidut, Rav Kook), weekly Seder Bayit at the rebbeim's homes, and a Hesder track and army preparation for those staying on.",
      website: "https://ytvaisrael.org/",
      app: unknownApp({
        portal: { url: "https://www.yeshivaapplication.org/", label: "Shared yeshiva application", parts: ["Online application (yeshivaapplication.org)", "Interview", "$4,000 registration fee to hold your place", "Masa registration (masaisrael.org)"] },
        essays: { verified: false, items: [], note: "Prompts are in the shared yeshiva application and are not public." },
        interview: { required: true, format: "Contact the office to arrange it. Format not stated.", note: null },
        fees: { application: null, deposit: "$4,000 registration fee (non-refundable)", depositDeadline: null, note: "Paid after acceptance to hold your place." },
        aid: { program: ["Contact the office about financial aid"], outside: [MASA_GRANT, FEDERATION] },
      }),
      sources: ["https://ytvaisrael.org/", "https://ytvaisrael.org/apply/", "https://www.masaisrael.org/program/world-bnei-akiva-yeshivat-torah-vavodah"],
    },
    {
      id: "mtva",
      name: "Midreshet Torah V'Avodah (MTVA)",
      short: "MTVA",
      operator: "Bnei Akiva of the US & Canada",
      orientation: "orthodox",
      gender: "women",
      cities: ["jerusalem", "kibbutz"],
      base: "Apartments in central Jerusalem + a religious kibbutz",
      length: "10 months (August group flight – June banquet)",
      semesterOption: false,
      endDate: "2028-06-30",
      costUSD: null,
      costText: "Not published",
      credit: null,
      israeliPeers: "some",
      focus: ["text-study", "volunteering", "internships", "kibbutz"],
      blurb:
        "A Bnei Akiva midrasha built around Torat Eretz Yisrael: shiurim in Tanach, Gemara, Halacha, Jewish philosophy and Chassidut, 'Learn and Tour' days, service learning and internships, living and working on a religious kibbutz, development-town weeks, Shabbatot around Israel and an optional Magen David Adom course.",
      website: "https://mtvaisrael.org/",
      app: unknownApp({
        portal: { url: "https://app.tvaisrael.org/default.asp", label: "TVA application", parts: ["Online application", "Masa registration (masaisrael.org)"] },
      }),
      sources: ["https://mtvaisrael.org/", "https://mtvaisrael.org/program/", "https://mtvaisrael.org/calendar/", "https://www.bneiakiva.org/tva/"],
    },
    {
      id: "yachad-mechinot",
      name: "Yachad Gap Year (Israeli mechinot)",
      short: "YA",
      operator: "Joint Council of Pre-Military Academies (Mechinot)",
      orientation: "pluralistic",
      gender: "coed",
      cities: [],
      base: "Your choice of Israeli mechinot around the country",
      length: "8–10 months (Masa listing)",
      semesterOption: false,
      endDate: "2028-06-30",
      costUSD: null,
      costText: "Varies by mechina: each one sets its own tuition. Compare them on Yachad's mechina pages.",
      credit: false,
      israeliPeers: "integrated",
      focus: ["volunteering", "leadership", "outdoors"],
      audience: "You join an Israeli mechina and learn in Hebrew alongside Israeli high-school graduates. Mechinot range from non-religious to Reform, Orthodox and mixed.",
      blurb:
        "Yachad places international students in one of several Israeli pre-army mechinot, so the schedule, tuition and other details depend on the mechina you choose. Typically: discussion-based learning on Israeli society, Zionist history and Jewish identity, community volunteering in schools and with the elderly, seminars around the country (some hike the Israel Trail), and a self-run group with committees and a shared budget.",
      website: "https://mechinot.org.il/en/yachad",
      app: unknownApp({
        portal: { url: "https://mechinot.org.il/en/register", label: "Yachad registration", parts: ["Registration form", "Masa registration (masaisrael.org)"] },
      }),
      sources: ["https://mechinot.org.il/en/yachad", "https://mechinot.org.il/en/yachad/m", "https://mechinot.org.il/en/register", "https://masaisrael.org/program/yachad-mechinot/"],
    },
    {
      id: "tzofim-sherut",
      name: "Tzofim Shnat Sherut",
      short: "TZ",
      operator: "Israel Scouts (Tzofim)",
      orientation: "secular",
      gender: "coed",
      cities: [],
      base: "Towns on Israel's social periphery (Masa lists Jerusalem)",
      length: "Year-long (Masa: 8–10 months)",
      semesterOption: false,
      endDate: "2028-06-30",
      costUSD: null,
      costText: "Not published",
      credit: false,
      israeliPeers: "integrated",
      focus: ["volunteering", "leadership"],
      audience: "For North American Tzofim (Masa lists ages 18–19). Screening includes a Hebrew fluency check.",
      blurb:
        "A year of service living in communes of 5–8 Israeli and overseas Tzofim, working in community centers, a local Tzofim chapter, after-school programs and schools (as social counselors or assistant teachers) alongside Israeli Tzofim alumni.",
      website: "https://www.israelscouts.org/gap-year",
      app: unknownApp({
        portal: { url: "https://www.israelscouts.org/apply-for-gap-year", label: "Tzofim gap year application", parts: ["Application", "Video interview", "Seminar 1: screening and Hebrew fluency check", "Seminar 2: preparation", "Position and location assignment", "Opening seminar in Israel", "Masa registration (masaisrael.org)"] },
        interview: { required: true, format: "Video interview after you apply.", note: null },
      }),
      sources: ["https://www.israelscouts.org/gap-year", "https://www.israelscouts.org/apply-for-gap-year", "https://www.masaisrael.org/program/tzofim-shnat-sherut-tzabar/"],
    },
    {
      id: "garin-tzabar",
      name: "Tzofim Garin Tzabar",
      short: "GT",
      operator: "Tzofim Garin Tzabar (Israel Scouts)",
      orientation: "secular",
      gender: "coed",
      cities: ["kibbutz", "central"],
      base: "A host kibbutz or community (full board) + Kfar Tzabar, Ra'anana",
      length: "8–10 months of preparation (Masa), with support through IDF service",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "Not published",
      credit: false,
      israeliPeers: "integrated",
      focus: ["army-prep", "kibbutz"],
      audience: "Not a gap year you return from: it's for young Jews (18–24) who are making aliyah and enlisting in the IDF as lone soldiers. You need proof of aliyah eligibility.",
      blurb:
        "Preparation for aliyah and the army: Hebrew study, help with civil and IDF bureaucracy, a garin (group) living in a host kibbutz or community, and social, emotional and practical support before, during and after service.",
      website: "https://garintzabar.org/",
      app: unknownApp({
        portal: { url: "https://garintzabar.org/join-us/", label: "Garin Tzabar: Join us", parts: ["Preparation seminars", "Certificate of good conduct", "Proof of aliyah eligibility"] },
      }),
      sources: ["https://garintzabar.org/", "https://garintzabar.org/about/", "https://garintzabar.org/join-us/", "https://www.masaisrael.org/program/tzofim-tzabar/"],
    },
    {
      id: "shnat-betar",
      name: "Shnat Betar",
      short: "BTR",
      operator: "World Betar (Betar Olamit)",
      orientation: "secular",
      gender: "coed",
      cities: ["jerusalem", "tel-aviv", "abroad"],
      base: "Jerusalem (Kiryat Moriah), Ariel and Tel Aviv + seminars in Poland and Italy",
      length: "8 months, March – November",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "Not published · paid through your country's Shnat coordinator",
      credit: false,
      israeliPeers: "some",
      focus: ["leadership", "volunteering", "army-prep", "travel"],
      audience: "Open to participants from around the world, ages 18–30 (Masa). It runs March to November, not September to June, so it doesn't line up with a fall start.",
      blurb:
        "A four-month Machon LeMadrichim leadership course (youth leadership, Judaism, Zionism, Jewish history), a Marva army experience, a Poland seminar, a Betar camp in Rome, volunteering at the Jabotinsky Center and other NGOs, and time in Ariel with local Betar members and Israeli schoolchildren.",
      website: "https://betar.org.il/en/shnat/",
      app: unknownApp({
        portal: { url: null, label: "Through your country's Shnat coordinator", parts: ["Interview with the program coordinators or your local emissary", "Psychological interview (you pay for it)", "Documents, passport photo and passport scan", "Israeli visa application", "Payment through your country's Shnat coordinator"] },
        interview: { required: true, format: "With the program coordinators or your local emissary, plus a psychological interview.", note: null },
      }),
      sources: ["https://betar.org.il/en/shnat/", "https://www.masaisrael.org/program/shnat-betar/"],
    },
    {
      id: "hanoar-hatzioni",
      name: "Hanoar Hatzioni Shnat Hachshara",
      short: "HH",
      operator: "Hanoar Hatzioni Haolami",
      orientation: "pluralistic",
      gender: "coed",
      cities: ["jerusalem"],
      base: "Jerusalem",
      length: "8–10 months",
      semesterOption: false,
      endDate: null,
      costUSD: 18200,
      costText: "$18,200 (Masa listing; year not stated)",
      credit: false,
      israeliPeers: "some",
      focus: ["leadership"],
      audience: "For members of the Hanoar Hatzioni movement, ages 17–21.",
      blurb: "Hanoar Hatzioni's movement year in Israel for its members. The movement publishes few details beyond the length, location and price.",
      website: "https://www.hholamit.org.il/en/programs-in-israel/",
      app: unknownApp({ portal: { url: "https://www.hholamit.org.il/en/programs-in-israel/", label: "Hanoar Hatzioni programs", parts: PARTS_MASA.slice() } }),
      sources: ["https://www.hholamit.org.il/en/programs-in-israel/", "https://www.masaisrael.org/program/hanoar-hatzioni-shnat-hachshara/"],
    },
    {
      id: "hdoz-shnat",
      name: "Habonim Dror Shnat Hachshara (Australia)",
      short: "HDOZ",
      operator: "Habonim Dror Australia (HDOZ)",
      orientation: "secular",
      gender: "coed",
      cities: ["jerusalem", "kibbutz"],
      base: "Jerusalem + kibbutz",
      length: "10 months (Jan 27 – Nov 26, 2027)",
      semesterOption: false,
      endDate: "2027-11-26",
      costUSD: 23750,
      costText: "$23,750 (2027, before Masa grants)",
      credit: false,
      israeliPeers: "some",
      focus: ["leadership", "kibbutz", "volunteering"],
      audience: "Habonim Dror Australia's year, for its members aged 17–20, running January to November. It is separate from Habonim Dror North America's Workshop.",
      blurb: "Leadership training at the Machon LeMadrichei Chul, kibbutz living, communal living, volunteering and getting to know Israeli society.",
      website: "https://www.hdoz.com/shnat",
      app: unknownApp({
        deadlines: [{ label: "Israel Go subsidy application", date: "2026-10-06", type: "other", note: "Subsidy of up to AUD 6,000." }],
        portal: { url: "https://masa-malam.formtitan.com/ftproject/ft1cbfd63ef7a84022addc5e25b46d0937?special_form=website&session=Shnat%20Hachshara%20%E2%80%93%20HDOZ%2FHDAO%202027&ft_lang=en", label: "Masa application (Shnat Hachshara HDOZ/HDAO 2027)", parts: ["Masa application", "$50 Masa registration deposit"] },
        fees: { application: null, deposit: "$50 Masa registration deposit (returned when you finish the program)", depositDeadline: null, note: null },
        aid: { program: ["Israel Go subsidy, up to AUD 6,000", "Masa means-tested financial aid"], outside: [MASA_GRANT] },
      }),
      sources: ["https://www.hdoz.com/shnat", "https://www.masaisrael.org/program/habonim-dror-shnat-hachshara-anglo/"],
    }
  );

  // Official websites confirmed 2026-11-24 (homepage fetched). Where no official site could be
  // confirmed, the link is a web search instead of a guessed address, and the button says so.
  const WEBSITES = {
    "har-etzion": { url: "https://www.haretzion.org/prospective-students/overseas-program" },
    hakotel: { url: "https://www.hakotel.org.il" },
    orayta: { url: "https://www.orayta.org" },
    "migdal-hatorah": { url: "https://www.migdalhatorah.org" },
    ashreinu: { url: "https://ashreinu.org.il" },
    kby: { url: "https://www.kby.org/english/students/" },
    nishmat: { url: "https://nishmat.co.il/en/program/shana-baaretz/" },
    "migdal-oz": { url: "https://skamigdaloz.org/en/english-homepage/" },
    "ein-hanetziv": { url: "https://www.midrasha.co.il/en/" },
    michlalah: { url: "https://www.michlalahmachal.com/" },
    maccabi: { label: "Masa program page" },
  };
  programs.forEach(function (p) {
    const w = WEBSITES[p.id];
    if (!w) return;
    if (w.url) p.website = w.url;
    if (w.label) p.websiteLabel = w.label;
    if (w.url && !w.label && p.sources.indexOf(w.url) < 0) p.sources.push(w.url);
  });

  // What kind of program each one is, shown up front so a yeshiva or seminary is never a surprise.
  const TYPES = {
    "year-course": "gap", aardvark: "gap", nativ: "gap", kivunim: "gap", hevruta: "gap", "bnei-akiva-kadima": "gap", maccabi: "gap",
    "kol-ami": "mechina", "bnei-akiva-mechina": "mechina",
    "habonim-workshop": "movement", "shnat-netzer": "movement",
    arevim: "service",
    "tau-eli": "university", "huji-first-year": "university", "bar-ilan-xp": "university",
    "torah-tech": "yeshiva",
    "har-etzion": "yeshiva", hakotel: "yeshiva", orayta: "yeshiva", "migdal-hatorah": "yeshiva", kby: "yeshiva", ashreinu: "yeshiva",
    "migdal-oz": "seminary", nishmat: "seminary", "ein-hanetziv": "seminary", michlalah: "seminary", lindenbaum: "seminary",
  };

  // Photos published by each program on its own website (its share image or a homepage photo),
  // loaded from the program's site. Programs without a real photo get an illustrated header instead.
  const PHOTOS = {
    aardvark: "https://aardvarkisrael-media.nyc3.digitaloceanspaces.com/aardvark-home.jpg",
    hevruta: "https://www.hartman.org.il/wp-content/uploads/2023/09/Hevruta-Homepage-2-scaled.jpg",
    "tau-eli": "https://international.tau.ac.il/sites/english.register.tau.ac.il/files/styles/og_image/public/floodin_images/website-flooding-image.jpg?itok=VHEEUKAv",
    "huji-first-year": "https://overseas.huji.ac.il/wp-content/uploads/2016/06/ris-general045_2_PS.jpg",
    "torah-tech": "https://torahtech.co/assets/images/82f4918dd8_Adi_edited.avif",
    "migdal-hatorah": "https://static.wixstatic.com/media/190ac2_4220b1c4775d4e3ea6d12bc617902659%7Emv2.png/v1/fit/w_2500,h_1330,al_c/190ac2_4220b1c4775d4e3ea6d12bc617902659%7Emv2.png",
    ashreinu: "https://ashreinu.org.il/wp-content/uploads/2024/12/torah-study-thumbnail.jpg",
    "year-course": "https://cdn.prod.website-files.com/5f6a6806cad13d77e6ac1bb3/677180202dcc180ccc259442_%D7%A0%D7%97%D7%9C%20%D7%A2%D7%95%D7%92-32.jpg",
    nativ: "https://aardvarkisrael-media.nyc3.digitaloceanspaces.com/Nativ-3-scaled.jpg",
    kivunim: "https://images.squarespace-cdn.com/content/v1/664b714f81d4b81c4c14f51f/1716305315369-YCJV0QO631T9QAL81PSN/image-asset.jpeg",
    "shnat-netzer": "https://wupj.org/wp-content/uploads/2023/09/shnat_netzer_bg-1024x772-1.jpg",
    orayta: "https://www.orayta.org/cache/widgetkit/gallery/1/02-Spiritually-Uplifting-Inspirational-and-invigorating-ca3b7fc445.jpg",
    lindenbaum: "https://www.midreshet-lindenbaum.org.il/wp-content/uploads/IMG_4730e-s-1024x683.jpg",
    "bnei-akiva-kadima": "https://static.wixstatic.com/media/387b52_153e283883904e26acbf8d058e3e439f~mv2.jpg/v1/fill/w_960,h_640,al_c,q_80/387b52_153e283883904e26acbf8d058e3e439f~mv2.jpg",
    "bnei-akiva-mechina": "https://static.wixstatic.com/media/9925fe_6390a69cf5a14d4c8d1b11d956696370~mv2.jpg/v1/fill/w_960,h_640,al_c,q_80/9925fe_6390a69cf5a14d4c8d1b11d956696370~mv2.jpg",
    "kol-ami": "https://static.wixstatic.com/media/71579b_f4b9e96cf155428ca7c671bd062269d4~mv2.jpeg/v1/fill/w_960,h_640,al_c,q_80/71579b_f4b9e96cf155428ca7c671bd062269d4~mv2.jpeg",
    "habonim-workshop": "https://static.wixstatic.com/media/c88b76_499ecfc3873d426c83535d3204a4ba20~mv2.jpg/v1/fill/w_960,h_640,al_c,q_80/c88b76_499ecfc3873d426c83535d3204a4ba20~mv2.jpg",
    arevim: "https://s3.eu-west-2.amazonaws.com/masaisrael/Document%20Records/Doc%20-%20111966/Ichilov.jpeg",
    "har-etzion": "https://www.haretzion.org/images/stories/YHE/prospective_students/gush_Community194x346.jpg",
    hakotel: "https://www.hakotel.org.il/wp-content/uploads/2023/06/WhatsApp-Image-2023-05-30-at-13.51.07.jpeg",
    kby: "https://www.kby.org/uploads/images/Do%2D%2DX3ZXgAApEv_(1).jpg",
    nishmat: "https://nishmat.co.il/wp-content/uploads/2026/05/SHLOMI-150-scaled.jpg",
    "ein-hanetziv": "https://www.midrasha.co.il/wp-content/webp-express/webp-images/uploads/2026/10/Group-13.png.webp",
    michlalah: "https://static.wixstatic.com/media/0e1622_85d4d93cd2f741c7a5242f49b03c4615~mv2.jpg/v1/fill/w_960,h_640,al_c,q_80/0e1622_85d4d93cd2f741c7a5242f49b03c4615~mv2.jpg",
    "bar-ilan-xp": "https://biuinternational.com/wp-content/uploads/2022/07/7-744X496.jpg",
  };
  // Academic / career fields each program lets you explore, with HOW (track, internship, course...).
  // Based only on what the program publishes (see each program's blurb and sources).
  const TEXT = { jewish: "Torah and Jewish text study" };
  const FIELDS = {
    "year-course": { business: "Internship track and Business package", tech: "High-tech internships, if you already have coding experience", medicine: "MDA (Magen David Adom) volunteer track", military: "IDF experience track", jewish: "Pardes Jewish learning package", culinary: "Culinary package", sports: "Fitness package", agriculture: "Kibbutz track" },
    aardvark: { business: "Classic track: internships at Tel Aviv and Jerusalem companies", tech: "Tech track: hi-tech training and internships", social: "Service track: volunteering", culinary: "Culinary track: culinary course and internships", medicine: "MDA add-on", military: "Marva add-on (IDF experience)", sports: "Sea Sports add-on", advocacy: "StandWithUs add-on" },
    nativ: { jewish: "Masorti learning and US-accredited courses", social: "Volunteering and internship placements", education: "Leadership training" },
    kivunim: { global: "Arabic, Hebrew and Middle East studies, with travel to up to 12 countries", arts: "Art course with an artist-in-residence", jewish: "Jewish civilization core curriculum" },
    hevruta: { jewish: "Talmud at several levels, plus Jewish thought seminars", advocacy: "Seminars on contemporary Israel, the conflict and shared society", social: "Weekly nonprofit internship and volunteering" },
    "kol-ami": { military: "Pre-IDF training, including Krav Maga", agriculture: "Hiking Israel and environmental volunteering", social: "Community volunteering", jewish: "Jewish Peoplehood classes" },
    "bnei-akiva-mechina": { military: "IDF preparation: ethics, structure, fitness, Tzahal Week", jewish: "Religious Zionist learning", education: "Leadership training alongside Israeli peers" },
    "bnei-akiva-kadima": { business: "Professional work-experience module", medicine: "MDA ambulance elective", military: "Marva IDF elective", agriculture: "Kibbutz module and eco village", social: "Volunteering in underserved areas", jewish: "Optional Torah enrichment track" },
    "habonim-workshop": { education: "Volunteering with Israeli youth, and camp counselors in South Africa", agriculture: "Farm work on Kibbutz Ravid", advocacy: "Conflict seminar week", social: "Community volunteering" },
    "tau-eli": { tech: "Cybersecurity and AI workshops", business: "Entrepreneurship and startup mentors", science: "Hands-on research in TAU labs" },
    "huji-first-year": { science: "University courses for transferable credit" },
    "bar-ilan-xp": { advocacy: "Israel advocacy training", medicine: "MDA training", business: "Internship opportunities", social: "Community service" },
    maccabi: { sports: "Maccabi sports program", education: "Training as madrichim (youth counselors)" },
    "torah-tech": { business: "Business and startup internships in Tel Aviv", tech: "Startup and tech internships", jewish: "Morning beit midrash" },
    arevim: { social: "Long-term volunteer placements", medicine: "Volunteering at Ichilov Hospital" },
    "shnat-netzer": { education: "Youth movement leadership", social: "Volunteering", jewish: "Progressive Jewish learning" },
  };

  // ---- Program profiles: 1–5 on each matching category ----
  // Order: academics, social, mobility, internships, service, observance, peers, independence, structure, hebrew, adventure, credit
  // "p" = based on what the program publishes (see sources); "e" = our estimate from the program type; "-" = unknown.
  // Scale meanings live in labels.categories below.
  const CAT_ORDER = ["academics", "social", "mobility", "internships", "service", "observance", "peers", "independence", "structure", "hebrew", "adventure", "credit"];
  function prof(str, learning) {
    const out = { learning: learning };
    str.trim().split(/\s+/).forEach(function (tok, i) {
      out[CAT_ORDER[i]] = tok === "-" ? null : { v: +tok[0], est: tok[1] === "e" };
    });
    return out;
  }
  const YESHIVA = "5e 2e 1p 1e 1e 5p 1e 1e 5e 2e 2e -";
  const SEMINARY = "5e 2e 1p 1e 2e 5p 1e 1e 5e 2e 1e -";
  const PROFILES = {
    //                    acad soc mob int srv obs peer ind str heb adv cred
    "year-course":   prof("3p 5e 4p 4p 3p 2e 3e 4p 3e 3p 4p 5p", "academic"),
    aardvark:        prof("2e 5e 3p 5p 3p 1e 1p 5p 2e 3p 3p 4p", "academic"),
    nativ:           prof("3p 3e 3p 3p 3p 3p 1e 5p 3e 4p 3p 4p", "both"),
    kivunim:         prof("5p 3e 5p 1e 2e 2e 1e 2p 4e 3p 5p 5p", "both"),
    hevruta:         prof("4p 3e 1p 3p 3p 3p 5p 4p 4e 3e 2e 1p", "both"),
    "kol-ami":       prof("2e 3e 3p 2p 4p 2p 5p 3p 4e 4e 5p 1p", "light"),
    "bnei-akiva-mechina": prof("3e 2e 2p 1e 2e 4p 5p 2e 5e 5p 4p 1p", "text"),
    "bnei-akiva-kadima":  prof("2e 4e 4p 3p 4p 4p 2e 4p 3e 3p 4p 1p", "light"),
    "habonim-workshop":   prof("2e 4e 5p 1e 5p 1e 3e 4p 3e 3p 5p 1p", "light"),
    "tau-eli":       prof("4p 4e 1p 3p 2p 1e 3p 4e 3e 2e 2p 5p", "academic"),
    "huji-first-year": prof("5p 3e 1p 1p 1e 1e 2e 4e 3e 3e 1e 5p", "academic"),
    "bar-ilan-xp":   prof("3p 3e 1p 3p 3p 3e 1p 3e 3e 3e 2e 4p", "both"),
    maccabi:         prof("1e 4e 2e 2p 2e 2e 4p 3e 3e 2e 3e 1p", "light"),
    "torah-tech":    prof("3e 3e 1p 5p 1e 4e 1p 3e 4e 2e 1e 3p", "both"),
    arevim:          prof("1e 3e 1p 1e 5p 1e 3e 4p 3e 2e 2e 1p", "light"),
    "shnat-netzer":  prof("2e 4e 3e 1e 4e 2p 3e 3e 3e 3e 3e 1p", "light"),
    "har-etzion":    prof("5e 2e 1p 1e 1e 5p 4p 1e 5e 3e 2e -", "text"),
    hakotel:         prof("5e 2e 1p 1e 1e 5p 3e 1e 5e 2e 2e -", "text"),
    orayta:          prof(YESHIVA, "text"),
    "migdal-hatorah": prof(YESHIVA, "text"),
    kby:             prof("5e 2e 1p 1e 1e 5p 3e 1e 5e 2e 2e -", "text"),
    ashreinu:        prof(YESHIVA, "text"),
    "migdal-oz":     prof("5e 2e 1p 1e 2e 5p 3e 1e 5e 2e 1e 3p", "text"),
    nishmat:         prof("5e 2e 1p 1e 2e 5p 4p 1e 5e 3e 1e -", "text"),
    "ein-hanetziv":  prof(SEMINARY, "text"),
    michlalah:       prof("5e 2e 1p 1e 2e 5p 1e 1e 5e 2e 1e 4p", "text"),
    lindenbaum:      prof("5e 2e 1p 1e 2e 5p 3p 1e 5e 2e 1e -", "text"),
  };

  // ---- New programs (2026-11-25): type, photo, fields, ratings ----
  Object.assign(TYPES, {
    "fzy-year-course": "gap", "ba-torani": "gap", "ba-mta": "gap", ytva: "yeshiva", mtva: "seminary",
    "yachad-mechinot": "mechina", "tzofim-sherut": "service", "garin-tzabar": "aliyah",
    "shnat-betar": "movement", "hanoar-hatzioni": "movement", "hdoz-shnat": "movement",
  });
  Object.assign(PHOTOS, {
    "fzy-year-course": "https://images.squarespace-cdn.com/content/v1/67e169506690c76d7d9e1ebd/eb9495cb-774a-4dd7-839e-b16f01ffb855/WhatsApp+Image+2019-04-08+at+16.06.46.jpeg?format=1000w",
    "ba-torani": "https://static.wixstatic.com/media/387b52_1c5339e6aa234c4ead5dba5c7c6eaa8b~mv2.jpg/v1/fill/w_960,h_640,al_c,q_80/387b52_1c5339e6aa234c4ead5dba5c7c6eaa8b~mv2.jpg",
    "ba-mta": "https://static.wixstatic.com/media/387b52_f886995b7cb44af7a13e98385877999b~mv2.jpg/v1/fill/w_960,h_640,al_c,q_80/387b52_f886995b7cb44af7a13e98385877999b~mv2.jpg",
    ytva: "https://ytvaisrael.org/images/photos/cohort-white-5787.jpg",
    mtva: "https://mtvaisrael.org/images/photos/kotel-cohort-5786.jpg",
    "tzofim-sherut": "https://static.wixstatic.com/media/76389c_37452eeb48704d8881b1cafe6f126e99~mv2.jpeg/v1/fill/w_960,h_640,al_c,q_80/76389c_37452eeb48704d8881b1cafe6f126e99~mv2.jpeg",
    "garin-tzabar": "https://garintzabar.org/wp-content/uploads/2024/12/home-hero01.jpg",
    "shnat-betar": "https://betar.org.il/wp-content/uploads/2025/05/majon-1024x768.jpeg",
    "hanoar-hatzioni": "https://i0.wp.com/www.hholamit.org.il/wp-content/uploads/2025/02/f7fc75bd-2dc0-4168-aac2-16610507d540.jpg?fit=768%2C576&ssl=1",
    "hdoz-shnat": "https://static.wixstatic.com/media/dfc88e_1b560047a5b14503af72669779dacf01~mv2.jpg/v1/fill/w_960,h_640,al_c,q_80/dfc88e_1b560047a5b14503af72669779dacf01~mv2.jpg",
  });
  // Short eligibility/restriction label shown on cards and program headers: who can apply (region, membership,
// aliyah, Hebrew) or, for Shnat Betar, a calendar that doesn't fit a fall start.
  const AUDIENCE_TAG = {
    "fzy-year-course": "UK-specific",
    "ba-torani": "Europe only",
    "ba-mta": "Australia, NZ & South Africa only",
    "hdoz-shnat": "Australia-specific",
    "garin-tzabar": "Must be making aliyah",
    "hanoar-hatzioni": "Hanoar Hatzioni members",
    "tzofim-sherut": "Tzofim members · Hebrew check",
    "yachad-mechinot": "Taught in Hebrew",
    "shnat-betar": "Runs March–November",
  };
  programs.forEach(function (p) { if (AUDIENCE_TAG[p.id]) p.audienceTag = AUDIENCE_TAG[p.id]; });
  Object.assign(FIELDS, {
    "fzy-year-course": { medicine: "Magen David Adom track (subject to acceptance)", social: "Internship / volunteering track in Tel Aviv", jewish: "Jewish and Israeli history, society and thought at the Machon Institute" },
    "ba-torani": { jewish: "Most of the year at a partner yeshiva or midrasha", education: "Bnei Akiva leadership training" },
    "ba-mta": { jewish: "Intensive learning at partner yeshivot and midrashot", education: "Leadership seminars", military: "Sar-El army-base volunteering (not always for the whole group)" },
    ytva: { jewish: "Three daily sedarim and a Gemara shiur", military: "Hesder track and army preparation" },
    mtva: { jewish: "Tanach, Gemara, Halacha, Jewish philosophy and Chassidut", social: "Service learning and internships", medicine: "Optional Magen David Adom course", agriculture: "Living and working on a religious kibbutz" },
    "yachad-mechinot": { social: "Volunteering in schools, after-school programs and with the elderly", education: "Self-run group with committees and a budget", jewish: "Jewish identity and philosophy", advocacy: "Israeli society and Zionist history" },
    "tzofim-sherut": { education: "Social counselor or assistant teacher in Israeli schools", social: "Community centers and after-school programs" },
    "garin-tzabar": { military: "Preparation for IDF service as a lone soldier" },
    "shnat-betar": { education: "Four-month Machon LeMadrichim leadership course", military: "Marva army experience", advocacy: "Zionism and Jewish history" },
    "hdoz-shnat": { education: "Machon LeMadrichei Chul leadership training", agriculture: "Kibbutz living" },
  });
  Object.assign(PROFILES, {
    //                      acad soc mob int srv obs peer ind str heb adv cred
    "fzy-year-course": prof("3e 5e 4p 4p 3p 2e 3e 4e 3e 3p 4p -", "academic"),
    "ba-torani":       prof("4e 3e 3p 1e 3p 5e 2e 2e 4e 3e 3e -", "text"),
    "ba-mta":          prof("4e 3e 4p 1e 3p 5e 2e 2e 4e 3e 4p -", "text"),
    ytva:              prof("5p 2e 1p 1e 1e 5p 3e 1e 5p 2e 2e -", "text"),
    mtva:              prof("4e 3e 3p 3p 4p 5e 2e 4p 4e 2e 3e -", "text"),
    "yachad-mechinot": prof("2e 3e 3p 1e 4p 2e 5p 3p 4e 5p 4p 1e", "light"),
    "tzofim-sherut":   prof("1e 3e 2e 1e 5p 1e 5p 4e 3e 4p 2e 1e", "light"),
    "garin-tzabar":    prof("1e 3e 2e 1e 2e 1e 5p 3e 4e 5p 5e 1e", "light"),
    "shnat-betar":     prof("2e 4e 4p 1e 3p 2e 3e 3e 3e 3e 4p 1e", "light"),
    "hanoar-hatzioni": prof("2e 4e 3e 1e 3e 2e 3e 3e 3e 3e 3e 1e", "light"),
    "hdoz-shnat":      prof("2e 4e 4e 1e 4p 1e 3e 4e 3e 3e 4e 1e", "light"),
  });

  // ---------- Added 2026-11-26: every other Israel gap year we could source ----------
  // From Israel Central Station's directory (each program page lists its sources), Yeshiva University's
  // S. Daniel Abraham Israel Program school lists and Israel Next Year. Official websites come from YU / Israel
  // Next Year where they list one; otherwise "Program listing" links to the directory page. Unpublished = null.
  programs.push(
    {
      id: "netiv-aryeh",
      name: "Yeshivat Netiv Aryeh",
      short: "NA",
      operator: "Yeshivat Netiv Aryeh",
      orientation: "orthodox",
      gender: "men",
      cities: ["jerusalem"],
      base: "Jerusalem, Old City",
      length: "Between 8-10 months",
      semesterOption: false,
      endDate: null,
      costUSD: 34000,
      costText: "$34,000 before Masa grants, Shana Alef 2026-27 (published price)",
      credit: true,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Yeshiva in Jerusalem. Housing: Yeshiva dorm buildings a few minutes walk from the main building (Old City), 3-6 per room, dorm counselors on site, heated/air-conditioned, 100+ beds. Language: English-language overseas program; Hebrew study is part of the experience.",
      website: "https://www.yna.edu/",
      app: Object.assign(JSON.parse(JSON.stringify(JOINT_YESHIVA))),
      sources: ["https://www.israelcentralstation.com/program/yeshivat-netiv-aryeh", "https://yu.edu/node/17455", "https://www.israelnextyear.org/israel-programs/netiv-aryeh", "https://www.yna.edu/"],
      _hl: ["Men's yeshiva · Jerusalem, Old City", "English-language overseas program", "$34,000 before Masa grants, Shana Alef 2026-27…"],
    },
    {
      id: "shaalvim",
      name: "Yeshivat Sha'alvim (Overseas Program)",
      short: "SHA",
      operator: "Yeshivat Sha'alvim (Overseas Program)",
      orientation: "orthodox",
      gender: "men",
      cities: ["kibbutz"],
      base: "Kibbutz Sha’alvim",
      length: "Aug 13, 2026 - Jun 15, 2027",
      semesterOption: false,
      endDate: null,
      costUSD: 36666,
      costText: "$36,666 before Masa grants (2026-27 published price)",
      credit: true,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Overseas students in a hesder yeshiva; the ideal Sha'alvim student is a lamdan, yarei shamayim and ba'al middot, with a positive attitude toward Eretz and Medinat Yisrael. Housing: University dorms. Language: English support with Hebrew Torah study.",
      website: "https://www.shaalvim.org/yeshiva/",
      app: Object.assign(JSON.parse(JSON.stringify(JOINT_YESHIVA))),
      sources: ["https://www.israelcentralstation.com/program/yeshivat-sha-alvim-overseas-program", "https://yu.edu/node/17455", "https://www.shaalvim.org/yeshiva/"],
      _hl: ["Men's yeshiva · Kibbutz Sha’alvim", "English support with Hebrew Torah study", "$36,666 before Masa grants (2026-27 published…"],
    },
    {
      id: "lev-hatorah",
      name: "Yeshivat Lev HaTorah",
      short: "LHT",
      operator: "Yeshivat Lev HaTorah",
      orientation: "orthodox",
      gender: "men",
      cities: ["beit-shemesh"],
      base: "Beit Shemesh",
      length: "Aug 26, 2026 - Jun 13, 2027",
      semesterOption: false,
      endDate: null,
      costUSD: 40000,
      costText: "$40,000 before Masa grants (2026-27 published price)",
      credit: true,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Yeshiva in Beit Shemesh. Housing: University dorms. Language: English-language overseas program with Hebrew Torah study.",
      website: "https://www.levhatorah.org/",
      app: Object.assign(JSON.parse(JSON.stringify(JOINT_YESHIVA))),
      sources: ["https://www.israelcentralstation.com/program/yeshivat-lev-hatorah", "https://yu.edu/node/17455", "https://www.levhatorah.org/"],
      _hl: ["Men's yeshiva · Beit Shemesh", "English-language overseas program with Hebrew…", "$40,000 before Masa grants (2026-27 published…"],
    },
    {
      id: "eretz-hatzvi",
      name: "Yeshivat Eretz HaTzvi",
      short: "EH",
      operator: "Yeshivat Eretz HaTzvi",
      orientation: "orthodox",
      gender: "men",
      cities: ["jerusalem"],
      base: "Jerusalem",
      length: "Aug 24, 2026 - Jun 2, 2027",
      semesterOption: false,
      endDate: null,
      costUSD: 42000,
      costText: "$42,000 before Masa grants (2026-27 published price)",
      credit: true,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Yeshiva in Jerusalem. Housing: University dorms. Language: English-language overseas program with Hebrew Torah study.",
      website: "https://www.eretzhatzvi.org/",
      app: Object.assign(JSON.parse(JSON.stringify(JOINT_YESHIVA))),
      sources: ["https://www.israelcentralstation.com/program/yeshivat-eretz-hatzvi", "https://yu.edu/node/17455", "https://www.eretzhatzvi.org/"],
      _hl: ["Men's yeshiva · Jerusalem", "English-language overseas program with Hebrew…", "$42,000 before Masa grants (2026-27 published…"],
    },
    {
      id: "reishit",
      name: "Yeshivat Reishit",
      short: "RE",
      operator: "Yeshivat Reishit",
      orientation: "orthodox",
      gender: "men",
      cities: ["beit-shemesh"],
      base: "Beit Shemesh area",
      length: "Aug 27, 2026 - Jun 13, 2027",
      semesterOption: false,
      endDate: null,
      costUSD: 37000,
      costText: "$37,000 before Masa grants (2026-27 published price)",
      credit: true,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Authentic, balanced, serious Torah studies in a warm, caring atmosphere; based in Beit Shemesh (israelnextyear.org / LinkedIn). Housing: University dorms. Language: English-language overseas program with Hebrew Torah study.",
      website: "https://www.reishit.org/",
      app: Object.assign(JSON.parse(JSON.stringify(JOINT_YESHIVA))),
      sources: ["https://www.israelcentralstation.com/program/yeshivat-reishit", "https://yu.edu/node/17455", "https://www.israelnextyear.org/israel-programs/reishit", "https://www.reishit.org/"],
      _hl: ["Men's yeshiva · Beit Shemesh area", "English-language overseas program with Hebrew…", "$37,000 before Masa grants (2026-27 published…"],
    },
    {
      id: "torat-shraga",
      name: "Yeshivat Torat Shraga",
      short: "TS",
      operator: "Yeshivat Torat Shraga",
      orientation: "orthodox",
      gender: "men",
      cities: ["jerusalem"],
      base: "Jerusalem",
      length: "Aug 25, 2026 - Jun 14, 2027",
      semesterOption: false,
      endDate: null,
      costUSD: 40000,
      costText: "$40,000 before Masa grants (2026-27 published price)",
      credit: true,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Yeshiva in Jerusalem. Housing: University dorms. Language: English-language overseas program with Hebrew Torah study.",
      website: "https://toratshraga.com/",
      app: Object.assign(JSON.parse(JSON.stringify(JOINT_YESHIVA))),
      sources: ["https://www.israelcentralstation.com/program/yeshivat-torat-shraga", "https://yu.edu/node/17455", "https://toratshraga.com/"],
      _hl: ["Men's yeshiva · Jerusalem", "English-language overseas program with Hebrew…", "$40,000 before Masa grants (2026-27 published…"],
    },
    {
      id: "yishrei-lev",
      name: "Yeshivat Yishrei Lev",
      short: "YL",
      operator: "Yeshivat Yishrei Lev",
      orientation: "orthodox",
      gender: "men",
      cities: ["jerusalem"],
      base: "Rechov HaGra 8, Kiryat Yearim 9083800",
      length: "Year (confirm dates with the program)",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "Not published",
      credit: true,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Yeshiva in Rechov HaGra 8. Housing: New dorms and chill zones overlooking the hills on the expanded community campus; workout room, game room, sports facilities access; 10-minute bus ride to Jerusalem. Language: English.",
      website: "https://yishrei.org/",
      app: Object.assign(JSON.parse(JSON.stringify(JOINT_YESHIVA))),
      sources: ["https://www.israelcentralstation.com/program/yishrei-lev", "https://yu.edu/node/17455", "https://yishrei.org/"],
      _hl: ["Men's yeshiva · Rechov HaGra 8, Kiryat Yearim…", "English", "Joint Yeshiva Application"],
    },
    {
      id: "aish-hatorah",
      name: "Aish HaTorah Gap Year (flexible start)",
      short: "AISH",
      operator: "Aish HaTorah Gap Year (flexible start)",
      orientation: "orthodox",
      gender: "men",
      cities: ["jerusalem"],
      base: "Jerusalem, Old City",
      length: "Flexible start, 2-3 months minimum, most stay six months to one year. Listed sessions: Dec 24, 2026 - Jun 1, 2027 and…",
      semesterOption: true,
      endDate: null,
      costUSD: null,
      costText: "$1,600 per month including room and board; subsidies available. Listed sessions: $8,700 (Dec 24, 2026 - Jun 1, 2027) and $9,900 (May 9 - Oct 30, 2027), before Masa grants. The full-year Aish Gesher program is separate, not this one.",
      credit: true,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Post-high-school men from a Modern Orthodox background; application form. Housing: University dorms. Language: English-language Torah study.",
      website: "https://www.israelcentralstation.com/program/aish-hatorah-gap-year",
      websiteLabel: "Program listing",
      app: unknownApp({"deadlines": [{"label": "Admissions", "date": null, "type": "other", "note": "Rolling admissions - students start more or less when it works for them"}], "rolling": true}),
      sources: ["https://www.israelcentralstation.com/program/aish-hatorah-gap-year"],
      _hl: ["Men's yeshiva · Jerusalem, Old City", "English-language Torah study", "$1,600 per month including room and board"],
    },
    // AUDIT FLAG (2026-11-30), kept on the site with an 'Ages 20+' tag: Aimed at men 20+ (mostly 20-35). Flag if the quiz matches on age.
    {
      id: "shapells",
      name: "Shapell's / Yeshiva Darche Noam",
      short: "SDN",
      operator: "Shapell's / Yeshiva Darche Noam",
      orientation: "orthodox",
      gender: "men",
      cities: ["jerusalem"],
      base: "Jerusalem",
      length: "Winter-through-Spring Dec 15, 2026 - Jun 6, 2027; Spring-through-Elul May 11 - Oct 11, 2027 (other sessions may exist …",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "Winter-through-Spring session $14,200 (Dec 15, 2026 - Jun 6, 2027); Spring-through-Elul session $12,800 (May 11 - Oct 11, 2027); before Masa grants. Non-dormitory (off-campus) discount: $4,000/year or $2,000/half-year, prorated.",
      credit: true,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Yeshiva in Jerusalem. Housing: University dorms; $4,000/year discount if approved to live off campus. Language: English with Hebrew/Torah study.",
      website: "https://darchenoam.org/",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/shapell-s-yeshiva-darche-noam", "https://yu.edu/node/17455", "https://darchenoam.org/"],
      _hl: ["Men's yeshiva · Jerusalem", "English with Hebrew/Torah study", "Winter-through-Spring session $14,200 (Dec 15…"],
    },
    {
      id: "derech-institute",
      name: "Derech Institute",
      short: "DI",
      operator: "Derech Institute",
      orientation: "orthodox",
      gender: "men",
      cities: ["jerusalem"],
      base: "Maalot Dafna, Jerusalem - 22 Shimon Hatzadik Street, Ohr Somayach campus",
      length: "August 2026-June 2027 according to the programme FAQ. A previously listed September 1 start differs; confirm the exact…",
      semesterOption: false,
      endDate: null,
      costUSD: 28500,
      costText: "$28,500 for 2026-27, before Masa grants (published price). The operator FAQ still quotes 2025/26 tuition and a deposit.",
      credit: true,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Motivated post-high-school students, including those without a strong formal Jewish education; small classes with individual attention. Housing: Campus dormitory facilities; three meals a day, including holidays and days without programming. Language: English.",
      website: "https://www.israelcentralstation.com/program/derech-institute",
      websiteLabel: "Program listing",
      app: unknownApp({"deadlines": [{"label": "Admissions", "date": null, "type": "other", "note": "Online application and personal interview required; registration follows acceptance. Current application deadline not confirmed."}], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/derech-institute", "https://yu.edu/node/17455"],
      _hl: ["Men's yeshiva · Maalot Dafna, Jerusalem", "English", "$28,500 for 2026-27, before Masa grants…"],
    },
    {
      id: "tiferet-tj",
      name: "Yeshiva Tiferet (TJ)",
      short: "TJ",
      operator: "Yeshiva Tiferet (TJ)",
      orientation: "orthodox",
      gender: "men",
      cities: ["jerusalem"],
      base: "Bayit Vegan, Jerusalem",
      length: "Yeshiva starts late August; group flight August 21",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "Not published",
      credit: true,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Yeshiva in Bayit Vegan. Housing: Dormitories on the 18-acre campus overlooking Bayit VeGan - spacious split-level rooms with separate work and living areas, open year-round; air-conditioned beis medrash, weight room, music room and gym on campus. Language: English.",
      website: "https://www.yeshivatiferet.com/",
      app: Object.assign(JSON.parse(JSON.stringify(JOINT_YESHIVA))),
      sources: ["https://www.israelcentralstation.com/program/tiferet-yerushalayim-tj", "https://yu.edu/node/17455", "https://www.israelnextyear.org/israel-programs/tj", "https://www.yeshivatiferet.com/"],
      _hl: ["Men's yeshiva · Bayit Vegan, Jerusalem", "English", "Joint Yeshiva Application"],
    },
    {
      id: "mayanot",
      name: "Mayanot Institute (men)",
      short: "MAY",
      operator: "Mayanot Institute (men)",
      orientation: "orthodox",
      gender: "men",
      cities: ["jerusalem"],
      base: "Jerusalem",
      length: "South 2027 session: Jan 9 - Oct 9, 2027",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "$18,000 for the South 2027 session, before Masa grants",
      credit: null,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Yeshiva and Jewish study in Jerusalem. Housing: Rented apartments. Language: English with Hebrew/Torah study.",
      website: "https://www.mayanot.edu",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/mayanot-institute-program", "https://www.mayanot.edu"],
      _hl: ["Men's yeshiva · Jerusalem", "English with Hebrew/Torah study", "$18,000 for the South 2027 session, before Masa…"],
    },
    {
      id: "machon-meir",
      name: "Machon Meir (English program)",
      short: "MM",
      operator: "Machon Meir (English program)",
      orientation: "orthodox",
      gender: "men",
      cities: ["jerusalem"],
      base: "Jerusalem",
      length: "January 2027 session: Jan 3 - Jul 27, 2027",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "$12,500 for the January 2027 session, before Masa grants",
      credit: null,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Yeshiva in Jerusalem. Housing: Rented apartments. Language: English track available (Machon Meir English Department); Hebrew tracks also run.",
      website: "https://www.machonmeir.net",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/machon-meir", "https://www.machonmeir.net"],
      _hl: ["Men's yeshiva · Jerusalem", "English track available (Machon Meir English…", "$12,500 for the January 2027 session, before…"],
    },
    {
      id: "mercaz-hatorah",
      name: "Mercaz Hatorah",
      short: "MRZ",
      operator: "Mercaz Hatorah",
      orientation: "orthodox",
      gender: "men",
      cities: ["jerusalem"],
      base: "Jerusalem - Arnona campus - still at its initial Arnona site",
      length: "Year (confirm dates with the program)",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "$150 application fee; no tuition figure is listed (it is sent with registration after acceptance)",
      credit: true,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Yeshiva high-school graduates; three-year program, most students stay three years; about 60 new students accepted each Elul into a student body of roughly 150. Housing: Residential campus of three buildings in Arnona with capacity for up to 150 students; all 3 meals served in the yeshiva dining room. Language: English.",
      website: "https://www.mercazhatorah.org",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/mercaz-hatorah", "https://www.mercazhatorah.org"],
      _hl: ["Men's yeshiva · Jerusalem", "English", "$150 application fee"],
    },
    {
      id: "mitzpe-yericho",
      name: "Yeshivat Mitzpe Yericho",
      short: "YMY",
      operator: "Yeshivat Mitzpe Yericho",
      orientation: "orthodox",
      gender: "men",
      cities: ["central"],
      base: "Mitzpe Yericho (overlooking the Dead Sea), near Jerusalem - 1 Dvir Street",
      length: "Year-long program; 2026-27 dates not yet verified - check with the program",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "Tuition not yet verified - check with the program",
      credit: null,
      israeliPeers: "integrated",
      focus: ["text-study"],
      blurb: "Overseas students joining an Israeli yeshiva gevoha; founded about 30 years ago by Rav Shabtai Sabato. Housing: Newly built air-conditioned dorms, 5-6 students per room, kitchenette and two bathrooms with showers; dining hall, gym, beit midrash on a large campus. Language: English-speaking rebbeim with Hebrew exposure.",
      website: "https://ymy.org.il/",
      app: unknownApp({"deadlines": [{"label": "Admissions", "date": null, "type": "other", "note": "Deadline not yet verified - check with the program"}], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/yeshivat-mitzpe-yericho", "https://www.israelnextyear.org/israel-programs/mitzpe-yericho", "https://ymy.org.il/"],
      _hl: ["Men's yeshiva · Mitzpe Yericho (overlooking the…", "English-speaking rebbeim with Hebrew exposure", "Tuition not yet verified - check with the…"],
    },
    {
      id: "birkat-moshe",
      name: "Yeshivat Birkat Moshe (Ma'ale Adumim)",
      short: "BMM",
      operator: "Yeshivat Birkat Moshe (Ma'ale Adumim)",
      orientation: "orthodox",
      gender: "men",
      cities: ["jerusalem"],
      base: "Ma'ale Adumim - Mitzpe Nevo 21",
      length: "Year-long program; 2026-27 dates not yet verified - check with the program",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "Tuition not yet verified - check with the program",
      credit: null,
      israeliPeers: "integrated",
      focus: ["text-study"],
      blurb: "Overseas students (chutznikim) joining an elite Israeli hesder yeshiva; learning is in Hebrew at a highly advanced level. Housing: Details not yet verified - check with the program. Language: Hebrew-language yeshiva at an advanced level, with English teaching help and shiurim for overseas students.",
      website: "https://www.israelcentralstation.com/program/yeshivat-birkat-moshe",
      websiteLabel: "Program listing",
      audienceTag: "Taught in Hebrew",
      audience: "Taught in Hebrew. Overseas students (chutznikim) joining an elite Israeli hesder yeshiva; learning is in Hebrew at a highly advanced level",
      app: unknownApp({"deadlines": [{"label": "Admissions", "date": null, "type": "other", "note": "Deadline not yet verified - check with the program"}], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/yeshivat-birkat-moshe"],
      _hl: ["Men's yeshiva · Ma'ale Adumim", "Hebrew-language yeshiva at an advanced level…", "Tuition not yet verified - check with the…"],
    },
    {
      id: "ohr-yerushalayim",
      name: "Yeshivat Ohr Yerushalayim (OJ)",
      short: "OJ",
      operator: "Yeshivat Ohr Yerushalayim (OJ)",
      orientation: "orthodox",
      gender: "men",
      cities: ["jerusalem"],
      base: "Moshav Beit Meir",
      length: "Year (confirm dates with the program)",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "Not published",
      credit: true,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Boys from the US and other English-speaking countries for a year or more of post-high-school study. Housing: Dormitory on the Moshav Beit Meir campus. Language: English.",
      website: "https://www.israelcentralstation.com/program/ohr-yerushalayim-oj",
      websiteLabel: "Program listing",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/ohr-yerushalayim-oj"],
      _hl: ["Men's yeshiva · Moshav Beit Meir", "English"],
    },
    {
      id: "toras-moshe",
      name: "Yeshiva Toras Moshe (TOMO)",
      short: "TOMO",
      operator: "Yeshiva Toras Moshe (TOMO)",
      orientation: "orthodox",
      gender: "men",
      cities: ["jerusalem"],
      base: "Sanhedria Murchevet, Jerusalem - 20 Ma'aglei Harim Levine St",
      length: "Year (confirm dates with the program)",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "Not published",
      credit: true,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Post-high-school students from English-speaking countries; serious advanced talmidim; ~180 bochurim + 50 avreichim; founded 1982 by Rav Moshe Meiselman. Language: English.",
      website: "https://www.israelcentralstation.com/program/toras-moshe-tomo",
      websiteLabel: "Program listing",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/toras-moshe-tomo"],
      _hl: ["Men's yeshiva · Sanhedria Murchevet, Jerusalem", "English"],
    },
    {
      id: "lev-aryeh",
      name: "Yeshivat Lev Aryeh",
      short: "LA",
      operator: "Yeshivat Lev Aryeh",
      orientation: "orthodox",
      gender: "men",
      cities: ["jerusalem"],
      base: "Jerusalem - 16 Abir Yakov, Neve Yaakov",
      length: "Year (confirm dates with the program)",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "Not published",
      credit: null,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "High-school graduates from the US, Canada and England; students typically spend three to four years at the yeshiva. Housing: Dormitory apartments adjoining the Beit Midrash in Neve Yaakov Mizrach (description dated). Language: English.",
      website: "https://www.israelcentralstation.com/program/lev-aryeh",
      websiteLabel: "Program listing",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/lev-aryeh"],
      _hl: ["Men's yeshiva · Jerusalem", "English"],
    },
    // AUDIT FLAG (2026-11-30), hidden from the site (GYF_DATA.offSite): Its own site says it is 'not a gap-year program'; it requires an interview and farher and never mentions Masa.
    {
      id: "bircas-hatorah",
      name: "Yeshivat Bircas HaTorah",
      short: "BH",
      operator: "Yeshivat Bircas HaTorah",
      orientation: "orthodox",
      gender: "men",
      cities: ["jerusalem"],
      base: "Old City, Jerusalem",
      length: "Official 5786/7: bochur programme starts 17 August 2026; January 5, 2027 Southern entry is to be confirmed",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "NIS 96,000 for the academic year, paid with an NIS 8,000 non-refundable registration fee and further installments as detailed in the official post-high-school tuition policy. Confirm the current intake year with the program.",
      credit: true,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Boys; a deliberately broad student body from post-high-school through second- and third-year beis medrash students and professionals, from the US, UK, South Africa and elsewhere. Housing: Marquis Hall of Residence - the yeshiva's own historic dormitory building in the Old City, a three-minute walk from the yeshiva near the Kotel, with kitchen, dining room, gym and rooftop. Language: English.",
      website: "https://www.israelcentralstation.com/program/bircas-hatorah",
      websiteLabel: "Program listing",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/bircas-hatorah"],
      _hl: ["Men's yeshiva · Old City, Jerusalem", "English", "NIS 96,000 for the academic year, paid with an…"],
    },
    {
      id: "ateret-yerushalayim",
      name: "Yeshivat Ateret Yerushalayim (AJ)",
      short: "AJ",
      operator: "Yeshivat Ateret Yerushalayim (AJ)",
      orientation: "orthodox",
      gender: "men",
      cities: ["jerusalem"],
      base: "Ramot, Jerusalem",
      length: "Year (confirm dates with the program)",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "Not published",
      credit: true,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Boys; learning offered at many levels from beginner to advanced, in small groups. Housing: On-site dormitory; all facilities (beit medrash, dining room, dormitory, computer room, workout room) in a converted Jerusalem mansion. Language: English.",
      website: "https://www.israelcentralstation.com/program/ateret-yerushalayim-aj",
      websiteLabel: "Program listing",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/ateret-yerushalayim-aj"],
      _hl: ["Men's yeshiva · Ramot, Jerusalem", "English"],
    },
    {
      id: "ohr-david",
      name: "Yeshivat Ohr David",
      short: "OD",
      operator: "Yeshivat Ohr David",
      orientation: "orthodox",
      gender: "men",
      cities: ["jerusalem"],
      base: "Jerusalem - Ramot",
      length: "Year (confirm dates with the program)",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "Not published",
      credit: true,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Post-high-school gap-year talmidim; interactive Torah study with renowned trips and activities. Language: English.",
      website: "https://www.israelcentralstation.com/program/ohr-david",
      websiteLabel: "Program listing",
      app: Object.assign(JSON.parse(JSON.stringify(JOINT_YESHIVA))),
      sources: ["https://www.israelcentralstation.com/program/ohr-david"],
      _hl: ["Men's yeshiva · Jerusalem", "English", "Joint Yeshiva Application"],
    },
    {
      id: "heichal-yerushalayim",
      name: "Yeshivat Heichal Yerushalayim",
      short: "HY",
      operator: "Yeshivat Heichal Yerushalayim",
      orientation: "orthodox",
      gender: "men",
      cities: ["jerusalem"],
      base: "Ramot, Jerusalem",
      length: "Yeshiva year: begins August 29, ends June 18, with a month break from Purim to Pesach",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "Not published",
      credit: null,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Boys; deliberately small student body, welcomes all levels including complete beginners. Housing: On-site dorms, about 3-4 boys per room; located in Ramot, Jerusalem. Language: English.",
      website: "https://www.israelcentralstation.com/program/heichal-yerushalayim",
      websiteLabel: "Program listing",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/heichal-yerushalayim"],
      _hl: ["Men's yeshiva · Ramot, Jerusalem", "English"],
    },
    {
      id: "darchei-yonatan",
      name: "Yeshivat Darchei Yonatan",
      short: "DY",
      operator: "Yeshivat Darchei Yonatan",
      orientation: "orthodox",
      gender: "men",
      cities: ["gush-etzion"],
      base: "Efrat, Gush Etzion",
      length: "Year (confirm dates with the program)",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "Not published",
      credit: true,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Students from abroad, released IDF volunteers, or students entering Shana Bet and beyond. Housing: Full room and board provided on the Efrat campus. Language: English.",
      website: "https://www.israelcentralstation.com/program/darchei-yonatan",
      websiteLabel: "Program listing",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/darchei-yonatan"],
      _hl: ["Men's yeshiva · Efrat, Gush Etzion", "English"],
    },
    {
      id: "diaspora-yeshiva",
      name: "Diaspora Yeshiva (Mount Zion)",
      short: "DMZ",
      operator: "Diaspora Yeshiva (Mount Zion)",
      orientation: "orthodox",
      gender: "men",
      cities: ["jerusalem"],
      base: "Mount Zion, Jerusalem",
      length: "One-year Yeshiva-B.A. Gap Year program; start and end dates are not listed",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "5,600 NIS (~$1,800) per month incl. shared room on Mount Zion + 3 meals/day incl. Shabbos; B.A. track ~$12,000 extra",
      credit: true,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Jewish men ages 18-35, beginner to advanced; gap-year track for high-school graduates. Housing: Dormitories on the Mount Zion campus by the Tomb of King David, minutes from the Kotel, with dining halls on campus. Language: English.",
      website: "https://www.israelcentralstation.com/program/diaspora-yeshiva",
      websiteLabel: "Program listing",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/diaspora-yeshiva"],
      _hl: ["Men's yeshiva · Mount Zion, Jerusalem", "English", "5,600 NIS (~$1,800) per month incl"],
    },
    {
      id: "dvar-yerushalayim",
      name: "Dvar Yerushalayim",
      short: "DY2",
      operator: "Dvar Yerushalayim",
      orientation: "orthodox",
      gender: "men",
      cities: ["jerusalem"],
      base: "Har Nof, Jerusalem",
      length: "Year (confirm dates with the program)",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "Monthly tuition incl. dorm and meals $1,500 / 5,500 NIS; scholarships available",
      credit: true,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Men with limited or no Torah background - one of the first yeshivot built for beginners, operating for over 50 years. Housing: Dormitory and meals included in the monthly tuition. Language: English.",
      website: "https://www.israelcentralstation.com/program/dvar-yerushalayim",
      websiteLabel: "Program listing",
      audienceTag: "For beginners in Torah study",
      audience: "For beginners in Torah study. Men with limited or no Torah background - one of the first yeshivot built for beginners, operating for over 50 years",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/dvar-yerushalayim"],
      _hl: ["Men's yeshiva · Har Nof, Jerusalem", "English", "Monthly tuition incl"],
    },
    {
      id: "ohr-avraham",
      name: "Yeshivat Ohr Avraham",
      short: "OA",
      operator: "Yeshivat Ohr Avraham",
      orientation: "orthodox",
      gender: "men",
      cities: ["beit-shemesh"],
      base: "Ramat Beit Shemesh - Nachal Meor 6 (2022)",
      length: "Year (confirm dates with the program)",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "Not published",
      credit: null,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Kiruv-oriented yeshiva for motivated young men from a variety of backgrounds; Rosh Yeshiva Rav Mordechai Sher. Housing: Yeshiva brochure describes a campus with full dormitory accommodations and amenities (weight room, pool access, tiyulim, Shabbatonim) - 2008, at the older Ohr Sameach St campus. Language: English.",
      website: "https://www.israelcentralstation.com/program/ohr-avraham",
      websiteLabel: "Program listing",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/ohr-avraham"],
      _hl: ["Men's yeshiva · Ramat Beit Shemesh", "English"],
    },
    {
      id: "lev-aharon",
      name: "Yeshivat Lev Aharon",
      short: "LA2",
      operator: "Yeshivat Lev Aharon",
      orientation: "orthodox",
      gender: "men",
      cities: ["jerusalem"],
      base: "Har Nof, Jerusalem",
      length: "Official 2026-27 calendar: first classes 2 September 2026; summer ends 23 June 2027",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "Registration fee $3,000 (2022 published); tuition by individual arrangement with the program, covering all classes, one-on-one mentoring, housing and 3 meals/day including Shabbat. Registration fee also covers tiyulim, medical insurance and visa.",
      credit: true,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Post-high-school yeshiva in Har Nof offering a unique Sephardi experience in the exploration of Torah and Israel. Housing: Two on-campus dormitories with meals provided; gym and game room on campus. Language: English.",
      website: "https://www.israelcentralstation.com/program/lev-aharon",
      websiteLabel: "Program listing",
      audienceTag: "Sephardic",
      audience: "Sephardic. Post-high-school yeshiva in Har Nof offering a unique Sephardi experience in the exploration of Torah and Israel",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/lev-aharon"],
      _hl: ["Men's yeshiva · Har Nof, Jerusalem", "English", "Registration fee $3,000 (2022 published)"],
    },
    {
      id: "mikdash-melech",
      name: "Yeshivat Mikdash Melech",
      short: "MM2",
      operator: "Yeshivat Mikdash Melech",
      orientation: "orthodox",
      gender: "men",
      cities: ["jerusalem"],
      base: "38 Ha'admor Milubavitch St, Ramat Shlomo, Jerusalem",
      length: "Year (confirm dates with the program)",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "Not published",
      credit: null,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Post-high-school English-speaking young men from Sephardic communities in the diaspora; all learning levels. Language: English.",
      website: "https://www.israelcentralstation.com/program/mikdash-melech",
      websiteLabel: "Program listing",
      audienceTag: "Sephardic",
      audience: "Sephardic. Post-high-school English-speaking young men from Sephardic communities in the diaspora; all learning levels",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/mikdash-melech"],
      _hl: ["Men's yeshiva · 38 Ha'admor Milubavitch St…", "English"],
    },
    // AUDIT FLAG (2026-11-30), kept on the site: A program for young men with special needs. Make sure the quiz doesn't match typical applicants to it.
    {
      id: "darkaynu-men",
      name: "Yeshivat Darkaynu",
      short: "DKY",
      operator: "Yeshivat Darkaynu",
      orientation: "orthodox",
      gender: "men",
      cities: ["gush-etzion"],
      base: "Efrat, Gush Etzion",
      length: "October 11, 2026 - June 14, 2027",
      semesterOption: false,
      endDate: null,
      costUSD: 45000,
      costText: "$45,000 before Masa grants (2026-27 published price)",
      credit: null,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Religious young men with special needs - the first and only program giving them the opportunity to spend a year learning and touring Israel, 'sidestreaming' with Yeshivat Har Etzion students; intimate, professionally staffed, highly structured. Housing: Darkaynu talmidim live in the Gush (Har Etzion) dorms, daven and learn in the Gush Beit Midrash, join shabbatonim and tiyulim (Har Etzion brochure). Language…",
      website: "https://www.israelcentralstation.com/program/yeshivat-darkaynu",
      websiteLabel: "Program listing",
      audienceTag: "For young men with special needs",
      audience: "For young men with special needs. Religious young men with special needs - the first and only program giving them the opportunity to spend a year learning and touring Israel, 'sidestreaming' with Yeshivat Har Etzion students…",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/yeshivat-darkaynu"],
      _hl: ["Men's yeshiva · Efrat, Gush Etzion", "English", "$45,000 before Masa grants (2026-27 published…"],
    },
    {
      id: "kesher-gevuras-yitzchok",
      name: "Kesher (Gevuras Yitzchok)",
      short: "KGY",
      operator: "Kesher (Gevuras Yitzchok)",
      orientation: "orthodox",
      gender: "men",
      cities: ["jerusalem"],
      base: "Jerusalem - 11 Chasidei Karlin",
      length: "Full-week program: Shabbos meals and oneg provided; yeshiva runs Sunday-Thursday with optional night seder.",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "2011-12 published price $20,000; 2006-07 published price $16,000 including room and board. Not a current price.",
      credit: true,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Bochurim, including at-risk boys; judgment-free program with custom-tailored schedules, mentors, guidance counselors and therapists on staff (2013); English-speaking rebbeim (aish.com faculty bio); official domain currently parked. Housing: All-under-one-roof dormitory - American mattresses, private safes, workout room, recording studio, chill room - in a building by Jerusalem's Central Bus Station. Language…",
      website: "https://www.israelcentralstation.com/program/kesher-gevuras-yitzchok",
      websiteLabel: "Program listing",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/kesher-gevuras-yitzchok"],
      _hl: ["Men's yeshiva · Jerusalem", "English", "2011-12 published price $20,000; 2006-07…"],
    },
    {
      id: "bais-dovid",
      name: "Yeshivas Bais Dovid",
      short: "BD",
      operator: "Yeshivas Bais Dovid",
      orientation: "orthodox",
      gender: "men",
      cities: ["jerusalem"],
      base: "Jerusalem - Rechov Chana 23 (Mattersdorf area)",
      length: "Year (confirm dates with the program)",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "Not published",
      credit: true,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Post-high-school boys; led by Rosh Yeshiva Harav Avi Wiesenfeld. Language: English.",
      website: "https://www.israelcentralstation.com/program/bais-dovid",
      websiteLabel: "Program listing",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/bais-dovid"],
      _hl: ["Men's yeshiva · Jerusalem", "English"],
    },
    {
      id: "tiferes-chaim",
      name: "Yeshivas Tiferes Chaim",
      short: "TC",
      operator: "Yeshivas Tiferes Chaim",
      orientation: "orthodox",
      gender: "men",
      cities: ["jerusalem"],
      base: "Jerusalem - 79 Shmuel Hanavi",
      length: "Year (confirm dates with the program)",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "Not published",
      credit: null,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Bochurim; small program that opened with just three bochurim, focused on personal care and individualized attention under Rosh Yeshiva Harav Yisroel Apelbaum (13 years a rebbi at Torah Ore under Rav Chaim Pinchos Scheinberg zt\"l); online application with photo. Language: English.",
      website: "https://www.israelcentralstation.com/program/tiferes-chaim",
      websiteLabel: "Program listing",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/tiferes-chaim"],
      _hl: ["Men's yeshiva · Jerusalem", "English"],
    },
    {
      id: "midrash-shmuel",
      name: "Yeshivat Midrash Shmuel",
      short: "MS",
      operator: "Yeshivat Midrash Shmuel",
      orientation: "orthodox",
      gender: "men",
      cities: ["jerusalem"],
      base: "Jerusalem - Shaarei Chessed",
      length: "Year (confirm dates with the program)",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "Tuition and scholarships quoted on request - administration contact Rabbi Doniel Stahl, dstahl@midrashshmuel.org",
      credit: true,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Boys; roughly 40 new students accepted each Elul into about 110 bochurim plus 140 avreichim in the kollel. Housing: Yeshiva dormitory apartments a few minutes from the main building, typically three to four boys per room; three meals a day in the yeshiva dining room. Language: English.",
      website: "https://www.israelcentralstation.com/program/midrash-shmuel",
      websiteLabel: "Program listing",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/midrash-shmuel"],
      _hl: ["Men's yeshiva · Jerusalem", "English", "Tuition and scholarships quoted on request …"],
    },
    {
      id: "zeev-hatorah",
      name: "Yeshivas Zeev HaTorah",
      short: "ZH",
      operator: "Yeshivas Zeev HaTorah",
      orientation: "orthodox",
      gender: "men",
      cities: ["jerusalem"],
      base: "14 Shimon Chacham, Jerusalem",
      length: "Year (confirm dates with the program)",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "Not published",
      credit: null,
      israeliPeers: "some",
      focus: ["text-study"],
      blurb: "Post-high-school boys from American yeshivot, plus second- and third-year students transferring from other Israeli yeshivot; founded Elul 2009. Language: English.",
      website: "https://www.israelcentralstation.com/program/zeev-hatorah",
      websiteLabel: "Program listing",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/zeev-hatorah"],
      _hl: ["Men's yeshiva · 14 Shimon Chacham, Jerusalem", "English"],
    },
    {
      id: "matisyahu",
      name: "Yeshiva Matisyahu",
      short: "MA",
      operator: "Yeshiva Matisyahu",
      orientation: "orthodox",
      gender: "men",
      cities: ["beit-shemesh"],
      base: "Moshav Matityahu - 7 Rav Hutner Street",
      length: "Year (confirm dates with the program)",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "Not published",
      credit: null,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Post-high-school bochurim, led by Rabbi Yoni Fischer; individualized growth and Torah learning skills. Housing: Dormitory on Moshav Matityahu; students bring their own towels, bedding and linen. Language: English.",
      website: "https://www.israelcentralstation.com/program/yeshiva-matisyahu",
      websiteLabel: "Program listing",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/yeshiva-matisyahu"],
      _hl: ["Men's yeshiva · Moshav Matityahu", "English"],
    },
    {
      id: "nesiv-hatorah",
      name: "Yeshivas Nesiv HaTorah",
      short: "NH",
      operator: "Yeshivas Nesiv HaTorah",
      orientation: "orthodox",
      gender: "men",
      cities: ["jerusalem"],
      base: "Jerusalem - near Meah Shearim & Geulah",
      length: "Year (confirm dates with the program)",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "Not published",
      credit: null,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Growth-oriented yeshiva boys; Rosh Yeshiva Rabbi Yosef Y. Grossman, close talmid of the Philadelphia Roshei Yeshiva. Housing: Clean, well-kept dormitory inside the yeshiva's spacious 2-story building. Language: English.",
      website: "https://www.israelcentralstation.com/program/nesiv-hatorah",
      websiteLabel: "Program listing",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/nesiv-hatorah"],
      _hl: ["Men's yeshiva · Jerusalem", "English"],
    },
    {
      id: "torah-ore",
      name: "Yeshivas Torah Ore",
      short: "TO",
      operator: "Yeshivas Torah Ore",
      orientation: "orthodox",
      gender: "men",
      cities: ["jerusalem"],
      base: "Mattersdorf, Jerusalem",
      length: "Year (confirm dates with the program)",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "Tuition and fees discussed individually at offer-of-admission stage; no figure published",
      credit: null,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Bochurim; founded by Maran HaGaon Rabbi Chaim Pinchas Scheinberg zt'l; over 50 years of high-level learning. Language: English.",
      website: "https://www.israelcentralstation.com/program/torah-ore",
      websiteLabel: "Program listing",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/torah-ore"],
      _hl: ["Men's yeshiva · Mattersdorf, Jerusalem", "English", "Tuition and fees discussed individually at…"],
    },
    {
      id: "nesivos-ahron",
      name: "Yeshivas Nesivos Ahron",
      short: "NA2",
      operator: "Yeshivas Nesivos Ahron",
      orientation: "orthodox",
      gender: "men",
      cities: ["jerusalem"],
      base: "Jerusalem - Chatzer Strauss, near the Old City",
      length: "Three zmanim (Elul, winter, summer); the posted 5785 calendar ran early September to mid-July - confirm current dates…",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "Not published",
      credit: true,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Motivated bochurim looking to grow and reach advanced, independent learning. Housing: Dormitory in the renovated yeshiva building at Chatzer Strauss, minutes from the Old City, with dining room on site; dorms close over Pesach but belongings can stay. Language: English.",
      website: "https://www.israelcentralstation.com/program/nesivos-ahron",
      websiteLabel: "Program listing",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/nesivos-ahron"],
      _hl: ["Men's yeshiva · Jerusalem", "English"],
    },
    {
      id: "aderes-hatorah",
      name: "Yeshivas Aderes HaTorah",
      short: "AH",
      operator: "Yeshivas Aderes HaTorah",
      orientation: "orthodox",
      gender: "men",
      cities: ["jerusalem"],
      base: "Jerusalem",
      length: "Year (confirm dates with the program)",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "$29,000 for 2026-27 + $200 non-refundable application fee",
      credit: true,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Bochurim with a desire to excel in their Torah learning; the yeshiva tailors guidance to each talmid's disposition and needs. Housing: Dorm rooms on the yeshiva campus in Jerusalem, with beis midrash, dining room, exercise room, music room, computer room and an outdoor recreation area. Language: English.",
      website: "https://www.israelcentralstation.com/program/aderes-hatorah",
      websiteLabel: "Program listing",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/aderes-hatorah"],
      _hl: ["Men's yeshiva · Jerusalem", "English", "$29,000 for 2026-27 + $200 non-refundable…"],
    },
    {
      id: "bais-yisrael",
      name: "Yeshivas Bais Yisrael",
      short: "BY",
      operator: "Yeshivas Bais Yisrael",
      orientation: "orthodox",
      gender: "men",
      cities: ["jerusalem"],
      base: "Neve Yaakov, Jerusalem",
      length: "Year (confirm dates with the program)",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "Not published",
      credit: true,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Yeshiva in Neve Yaakov. Housing: Dormitory a one-minute walk from the main building; students split into apartments by year, rooms with heating and air conditioning, laundry rooms and a gym. Language: English.",
      website: "https://www.israelcentralstation.com/program/bais-yisrael",
      websiteLabel: "Program listing",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/bais-yisrael"],
      _hl: ["Men's yeshiva · Neve Yaakov, Jerusalem", "English"],
    },
    {
      id: "imrei-binah",
      name: "Yeshivas Imrei Binah",
      short: "IB",
      operator: "Yeshivas Imrei Binah",
      orientation: "orthodox",
      gender: "men",
      cities: ["jerusalem"],
      base: "94 Katzenelbogen, Har Nof, Jerusalem 93871",
      length: "Year (confirm dates with the program)",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "Not published",
      credit: null,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Bochurim of all levels, from all backgrounds; the yeshiva offers a range of shiurim for bochurim of all levels. Housing: Dormitory inside the yeshiva building in Har Nof, with dining room, workout room, music room and game room. Language: English.",
      website: "https://www.israelcentralstation.com/program/imrei-binah",
      websiteLabel: "Program listing",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/imrei-binah"],
      _hl: ["Men's yeshiva · 94 Katzenelbogen, Har Nof…", "English"],
    },
    {
      id: "shaar-hachaim",
      name: "Yeshivas Shaar HaChaim",
      short: "SH",
      operator: "Yeshivas Shaar HaChaim",
      orientation: "orthodox",
      gender: "men",
      cities: ["jerusalem"],
      base: "Jerusalem",
      length: "Year (confirm dates with the program)",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "Not published",
      credit: null,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Bochurim; yeshiva active with staff including a Student Advisor for Talmudic Studies in Jerusalem (in role since January 2021); Rosh HaYeshiva Rabbi Moshe Brandman (2023). Language: English.",
      website: "https://www.israelcentralstation.com/program/shaar-hachaim",
      websiteLabel: "Program listing",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/shaar-hachaim"],
      _hl: ["Men's yeshiva · Jerusalem", "English"],
    },
    // AUDIT FLAG (2026-11-30), hidden from the site (GYF_DATA.offSite): Admissions take only applicants 20+ who finished 3rd-year beis medrash, so it likely isn't a gap-year program.
    {
      id: "chosein-yehoshua",
      name: "Yeshivas Chosein Yehoshua",
      short: "CY",
      operator: "Yeshivas Chosein Yehoshua",
      orientation: "orthodox",
      gender: "men",
      cities: ["jerusalem"],
      base: "51 Mea Shearim Street, Jerusalem",
      length: "Year (confirm dates with the program)",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "$2,500 per month for 10 payments, plus a $500 registration fee. Confirm the current intake year's tuition with the program.",
      credit: null,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Bochurim seeking a smaller, warmer program with close kesher to rabbeim; 250+ bochurim since the 2017 founding by Rav Moshe Anshel Bienstock. Housing: Modern, fully equipped diras in the same building as the Beis Medrash; Rosh Yeshiva oversees room assignments; three meals served 5 days/week. Language: English.",
      website: "https://www.israelcentralstation.com/program/chosein-yehoshua",
      websiteLabel: "Program listing",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/chosein-yehoshua"],
      _hl: ["Men's yeshiva · 51 Mea Shearim Street, Jerusalem", "English", "$2,500 per month for 10 payments, plus a $500…"],
    },
    {
      id: "toras-simcha",
      name: "Yeshivas Toras Simcha",
      short: "TS2",
      operator: "Yeshivas Toras Simcha",
      orientation: "orthodox",
      gender: "men",
      cities: ["jerusalem"],
      base: "Jerusalem - 42 Sorotzkin Street",
      length: "Year (confirm dates with the program)",
      semesterOption: false,
      endDate: null,
      costUSD: 18000,
      costText: "$18,000 per year; limited scholarships available. Confirm the current intake year with the program.",
      credit: true,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Bochurim; warm staff blending experienced rebbeim and younger talmidei chachamim, focused on Gemara skills and confidence. Language: English.",
      website: "https://www.israelcentralstation.com/program/toras-simcha",
      websiteLabel: "Program listing",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/toras-simcha"],
      _hl: ["Men's yeshiva · Jerusalem", "English", "$18,000 per year"],
    },
    {
      id: "toras-chaim",
      name: "Yeshivas Toras Chaim",
      short: "TC2",
      operator: "Yeshivas Toras Chaim",
      orientation: "orthodox",
      gender: "men",
      cities: ["jerusalem"],
      base: "Romema, Jerusalem",
      length: "2026-27: Elul Zman Aug 18-Sep 21, 2026; Winter Zman Oct 12, 2026-Mar 30, 2027; Summer Zman begins May 11, 2027",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "$500 non-refundable registration fee; no tuition figure is listed",
      credit: true,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Motivated talmidim; founded by R' Dov Kreiswirth (Rosh HaYeshiva) and grandson R' Zvi Twersky (Menahel Ruchani), named for R' Chaim Kreiswirth zt\"l of Antwerp; state-of-the-art building. Housing: On-campus dormitory. Language: English.",
      website: "https://www.israelcentralstation.com/program/toras-chaim",
      websiteLabel: "Program listing",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/toras-chaim"],
      _hl: ["Men's yeshiva · Romema, Jerusalem", "English", "$500 non-refundable registration fee"],
    },
    {
      id: "mmy",
      name: "MMY (Michlelet Mevaseret Yerushalayim)",
      short: "MMY",
      operator: "MMY (Michlelet Mevaseret Yerushalayim)",
      orientation: "orthodox",
      gender: "women",
      cities: ["jerusalem"],
      base: "Jerusalem area",
      length: "Aug 24, 2026 - Jun 13, 2027; Southern Hemisphere track Jan 14, 2027 - Jan 13, 2028",
      semesterOption: false,
      endDate: null,
      costUSD: 41000,
      costText: "$41,000 for the Aug 2026 year (2026-27 published price); Southern Hemisphere 2027 track $28,500 before Masa grants",
      credit: true,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Midrasha and seminary in Jerusalem area. Housing: University dorms. Language: English with Hebrew/Torah study.",
      website: "https://mevaseret.org/",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/mmy-michlelet-mevaseret-yerushalayim", "https://yu.edu/node/17454", "https://www.israelnextyear.org/israel-programs/mmy", "https://mevaseret.org/"],
      _hl: ["Women's seminary · Jerusalem area", "English with Hebrew/Torah study", "$41,000 for the Aug 2026 year (2026-27…"],
    },
    {
      id: "moriah",
      name: "Midreshet Moriah",
      short: "MOR",
      operator: "Midreshet Moriah",
      orientation: "orthodox",
      gender: "women",
      cities: ["jerusalem"],
      base: "Jerusalem",
      length: "Aug 26, 2026 - Jun 13, 2027",
      semesterOption: false,
      endDate: null,
      costUSD: 42065,
      costText: "$42,065 before Masa grants (2026-27 published price)",
      credit: true,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Post-high-school women who build their own schedule from a wide range of shiurim; S. Daniel Abraham Israel Program Gold Member with Touro University credit. Housing: Beit Ruby dormitory residence in Baka, 3-bedroom apartments (university dorms also listed). Language: English-language overseas program with Hebrew Torah study.",
      website: "https://www.midreshetmoriah.org/",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/midreshet-moriah", "https://yu.edu/node/17454", "https://www.israelnextyear.org/israel-programs/midreshet-moriah", "https://www.midreshetmoriah.org/"],
      _hl: ["Women's seminary · Jerusalem", "English-language overseas program with Hebrew…", "$42,065 before Masa grants (2026-27 published…"],
    },
    {
      id: "harova",
      name: "Midreshet HaRova (Overseas Program)",
      short: "HR",
      operator: "Midreshet HaRova (Overseas Program)",
      orientation: "orthodox",
      gender: "women",
      cities: ["jerusalem"],
      base: "Jerusalem, Old City",
      length: "Aug 18, 2026 - Jun 13, 2027",
      semesterOption: false,
      endDate: null,
      costUSD: 41000,
      costText: "$41,000 before Masa grants (2026-27 published price)",
      credit: true,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Motivated young women from around the globe; high-level academic and experiential program in a strongly Zionist environment. Housing: Rented apartments. Language: English-language overseas program with Hebrew Torah study.",
      website: "https://www.harova.org/",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/midreshet-harova-overseas-program", "https://yu.edu/node/17454", "https://www.israelnextyear.org/israel-programs/harova", "https://www.harova.org/"],
      _hl: ["Women's seminary · Jerusalem, Old City", "English-language overseas program with Hebrew…", "$41,000 before Masa grants (2026-27 published…"],
    },
    {
      id: "machon-maayan",
      name: "Machon Maayan",
      short: "MMN",
      operator: "Machon Maayan",
      orientation: "orthodox",
      gender: "women",
      cities: ["central"],
      base: "Givat Washington, near Yavne",
      length: "Sep 1, 2026 - Jun 14, 2027",
      semesterOption: false,
      endDate: null,
      costUSD: 37000,
      costText: "$37,000 (quoted for the 2026-27 year)",
      credit: true,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Young women from a wide range of backgrounds; customizable schedule with chesed and professional internship options. Housing: On-campus dormitories with student lounge and dining hall. Language: English-language Torah study.",
      website: "https://machonmaayan.org/",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/machon-maayan", "https://yu.edu/node/17454", "https://www.israelnextyear.org/israel-programs/machon-maayan", "https://machonmaayan.org/"],
      _hl: ["Women's seminary · Givat Washington, near Yavne", "English-language Torah study", "$37,000 (quoted for the 2026-27 year)"],
    },
    {
      id: "midreshet-amit",
      name: "Midreshet AMIT",
      short: "AMIT",
      operator: "Midreshet AMIT",
      orientation: "orthodox",
      gender: "women",
      cities: ["jerusalem"],
      base: "Jerusalem",
      length: "Aug 31, 2026 - Jun 13, 2027",
      semesterOption: false,
      endDate: null,
      costUSD: 41000,
      costText: "$41,000 before Masa grants (2026-27 published price)",
      credit: true,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Torah learning plus daily chesed as a 'big sister' at Beit Hayeled, AMIT's foster home for disadvantaged youth. Housing: Independent. Language: English-language overseas program with Hebrew Torah study.",
      website: "https://www.midreshetamit.org/",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/midreshet-amit", "https://yu.edu/node/17454", "https://www.israelnextyear.org/israel-programs/amit", "https://www.midreshetamit.org/"],
      _hl: ["Women's seminary · Jerusalem", "English-language overseas program with Hebrew…", "$41,000 before Masa grants (2026-27 published…"],
    },
    {
      id: "tehillah",
      name: "Midreshet Tehillah",
      short: "TEH",
      operator: "Midreshet Tehillah",
      orientation: "orthodox",
      gender: "women",
      cities: ["jerusalem"],
      base: "Jerusalem",
      length: "Aug 31, 2026 - Jun 13, 2027",
      semesterOption: false,
      endDate: null,
      costUSD: 32000,
      costText: "$32,000 before Masa grants (2026-27 published price)",
      credit: true,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Academically focused seminary for recent high-school graduates; deep text-based learning of Hashkafa, Tanach and Halacha with limited class size; students typically from Bruriah, Manhattan, TAG, Hanna Saks, Hasmonean and similar schools; alumni typically continue to Stern, Touro and college credit programs. Housing: University dorms. Language: English-language Torah study.",
      website: "https://midreshettehillah.com/",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/midreshet-tehillah", "https://yu.edu/node/17454", "https://midreshettehillah.com/"],
      _hl: ["Women's seminary · Jerusalem", "English-language Torah study", "$32,000 before Masa grants (2026-27 published…"],
    },
    {
      id: "shaalvim-women",
      name: "Sha'alvim for Women",
      short: "SFW",
      operator: "Sha'alvim for Women",
      orientation: "orthodox",
      gender: "women",
      cities: ["central"],
      base: "Kibbutz Sha’alvim",
      length: "Aug 25, 2026 - Jun 13, 2027",
      semesterOption: false,
      endDate: null,
      costUSD: 42000,
      costText: "$42,000 before Masa grants (2026-27 published price)",
      credit: true,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Midrasha in Kibbutz Sha’alvim. Housing: Hotel-style residence. Language: English support with Hebrew Torah study.",
      website: "https://sfw.shaalvim.org/",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/shaalvim-for-women-overseas-program", "https://yu.edu/node/17454", "https://www.israelnextyear.org/israel-programs/sfw", "https://sfw.shaalvim.org/"],
      _hl: ["Women's seminary · Kibbutz Sha’alvim", "English support with Hebrew Torah study", "$42,000 before Masa grants (2026-27 published…"],
    },
    {
      id: "tiferet-center",
      name: "Tiferet (Tiferet Center)",
      short: "TIF",
      operator: "Tiferet (Tiferet Center)",
      orientation: "orthodox",
      gender: "women",
      cities: ["beit-shemesh"],
      base: "Ramat Beit Shemesh",
      length: "8-10 months, fall-to-spring",
      semesterOption: false,
      endDate: null,
      costUSD: 38900,
      costText: "$38,900 before Masa grants (2026-27 published price)",
      credit: true,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Religious Zionist young women spending a year in Israel; Tiferet says it looks for students with excellent midot for whom derech eretz is a priority, motivated to make the most of their year. Housing: University dorms. Language: English.",
      website: "https://www.tiferetcenter.com/",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/tiferet-tiferet-center", "https://yu.edu/node/17454", "https://www.israelnextyear.org/israel-programs/tiferet", "https://www.tiferetcenter.com/"],
      _hl: ["Women's seminary · Ramat Beit Shemesh", "English", "$38,900 before Masa grants (2026-27 published…"],
    },
    {
      id: "midreshet-lev",
      name: "Midreshet Lev",
      short: "LEV",
      operator: "Midreshet Lev",
      orientation: "orthodox",
      gender: "women",
      cities: ["beit-shemesh"],
      base: "Ramat Beit Shemesh",
      length: "Sep 1, 2026 - Jun 14, 2027",
      semesterOption: false,
      endDate: null,
      costUSD: 42000,
      costText: "$42,000 before Masa grants (2026-27 published price)",
      credit: true,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Motivated students from a variety of high schools seeking an academic, warm, passionately halachic, Religious Zionist environment. Full-time Torah learning program for bnot Torah; skills-oriented curriculum with Tanach, Jewish Philosophy, Practical Halacha, Religious Zionism and Tefila; sister program of Yeshivat Lev HaTorah. Housing: Brand-new apartment buildings in Neve Shamir (Ramat Beit Shemesh); 3…",
      website: "https://midreshetlev.org/",
      app: Object.assign(JSON.parse(JSON.stringify(JOINT_SEM)), { deadlines: [{"label": "Joint Seminary Application", "date": "2026-12-06", "type": "regular", "note": "Published deadline for the 2027-28 cycle (Israel Central Station deadline list)."}] }),
      sources: ["https://www.israelcentralstation.com/program/midreshet-lev", "https://yu.edu/node/17454", "https://www.israelnextyear.org/israel-programs/midreshet-lev", "https://midreshetlev.org/"],
      _hl: ["Women's seminary · Ramat Beit Shemesh", "English-language overseas program with Hebrew…", "$42,000 before Masa grants (2026-27 published…"],
    },
    {
      id: "torat-chessed",
      name: "Midreshet Torat Chessed",
      short: "MTC",
      operator: "Midreshet Torat Chessed",
      orientation: "orthodox",
      gender: "women",
      cities: ["central"],
      base: "Netanya",
      length: "Aug 26, 2026 - Jun 14, 2027",
      semesterOption: false,
      endDate: null,
      costUSD: 36500,
      costText: "$36,500 before Masa grants (2026-27 published price)",
      credit: true,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Post-high-school women; combines Torah learning (mornings and evenings) with intensive afternoon chessed with the children of Bet Elazraki. Housing: Rented apartments. Language: English.",
      website: "https://toratchessed.com/",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/midreshet-torat-chessed", "https://yu.edu/node/17454", "https://www.israelnextyear.org/israel-programs/mtc", "https://toratchessed.com/"],
      _hl: ["Women's seminary · Netanya", "English", "$36,500 before Masa grants (2026-27 published…"],
    },
    {
      id: "amudim",
      name: "Amudim Seminary",
      short: "AMU",
      operator: "Amudim Seminary",
      orientation: "orthodox",
      gender: "women",
      cities: ["jerusalem"],
      base: "Jerusalem - 17 Hillel Street (Lifshitz College building)",
      length: "Year (confirm dates with the program)",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "Previously published Previously published 2026-27 tuition $32,850 including registration. Covers room and board (3 meals/day), all tiyulim, activities and seminars; excludes airfare, mandatory health insurance and personal expenses; scholarships for…",
      credit: true,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Post-high-school Modern Orthodox Jewish women. Housing: Apartments in Rechavia, about a six-minute walk from the Midrasha, with a madricha in each apartment. WiFi, laundry, kitchens and shared living spaces. Three meals a day while the Midrasha is in session; groceries for breakfast and catered lunches and dinners. Language: English.",
      website: "https://www.amudimisrael.org/",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/amudim-seminary", "https://yu.edu/node/17454", "https://www.israelnextyear.org/israel-programs/amudim", "https://www.amudimisrael.org/"],
      _hl: ["Women's seminary · Jerusalem", "English", "Previously published Previously published…"],
    },
    {
      id: "bnot-torah",
      name: "Bnot Torah Institute (Sharfman's)",
      short: "BTI",
      operator: "Bnot Torah Institute (Sharfman's)",
      orientation: "orthodox",
      gender: "women",
      cities: ["jerusalem"],
      base: "Sanhedria / Ramat Eshkol, Jerusalem",
      length: "Between 8-10 months",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "Historical figure, not confirmed current: 2023-24 (5784) contract total $28,000 ($4,000 non-refundable registration + five $4,800 program payments); covered tuition, residence incl. utilities, breakfast, light lunch and supper on school days, and…",
      credit: true,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Women applying through the Women’s Israel Programs Joint Online Application; intermediate to advanced learning levels. Housing: Dormitory with 11:30 pm curfew; breakfast served every class day plus catered dairy lunches and meat dinners; facilities available for Shabbat/Yom Tov. Language: English-language public materials; language of instruction not explicitly published.",
      website: "https://bnottorah.com/",
      app: Object.assign(JSON.parse(JSON.stringify(JOINT_SEM))),
      sources: ["https://www.israelcentralstation.com/program/bnot-torah-sharfman-s-institute", "https://yu.edu/node/17454", "https://bnottorah.com/"],
      _hl: ["Women's seminary · Sanhedria / Ramat Eshkol…", "English-language public materials", "Historical figure, not confirmed current…"],
    },
    {
      id: "eshel",
      name: "Midreshet Eshel (Sephardic Seminary)",
      short: "ESH",
      operator: "Midreshet Eshel (Sephardic Seminary)",
      orientation: "orthodox",
      gender: "women",
      cities: ["jerusalem"],
      base: "Jerusalem",
      length: "Sep 1, 2026 - Jun 14, 2027",
      semesterOption: false,
      endDate: null,
      costUSD: 34500,
      costText: "$34,500 before Masa grants (2026-27 published price)",
      credit: true,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Midrasha and seminary in Jerusalem. Housing: Rented apartments. Language: English with Hebrew/Torah study.",
      website: "https://sephardicseminary.org/",
      audienceTag: "Sephardic",
      audience: "Sephardic. Check eligibility with the program.",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/midreshet-eshel", "https://yu.edu/node/17454", "https://www.israelnextyear.org/israel-programs/eshel", "https://sephardicseminary.org/"],
      _hl: ["Women's seminary · Jerusalem", "English with Hebrew/Torah study", "$34,500 before Masa grants (2026-27 published…"],
    },
    {
      id: "tomer-devorah",
      name: "Tomer Devorah",
      short: "TD",
      operator: "Tomer Devorah",
      orientation: "orthodox",
      gender: "women",
      cities: ["jerusalem"],
      base: "Sanhedria Murchevet, Jerusalem",
      length: "Year (confirm dates with the program)",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "Amount is not listed; tuition includes all dormitory costs, academic fees, 2 hot meals/day, shabbatonim and tiyulim; excludes books/supplies, mandatory health insurance and cell phone plan",
      credit: true,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Bais Yaakov high-school graduates; shana alef and shana bet students. Housing: Over two floors of dormitories in the Tomer Devorah building. Language: English.",
      website: "https://www.tomerdevorah.net/",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/tomer-devorah", "https://yu.edu/node/17454", "https://www.israelnextyear.org/israel-programs/tomer-devorah", "https://www.tomerdevorah.net/"],
      _hl: ["Women's seminary · Sanhedria Murchevet…", "English", "Amount is not listed"],
    },
    {
      id: "darchei-binah",
      name: "Darchei Binah",
      short: "DB",
      operator: "Darchei Binah",
      orientation: "orthodox",
      gender: "women",
      cities: ["jerusalem"],
      base: "Jerusalem",
      length: "8-10 months, fall-to-spring",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "$28,500 for 2026-27 including registration, library fees, field trips, school-day meals and Shabbos programming",
      credit: true,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Midrasha and seminary in Jerusalem. Housing: Rented apartments. Language: English with Hebrew/Torah study.",
      website: "https://darcheibinah.org/",
      app: unknownApp({"deadlines": [{"label": "Admissions", "date": null, "type": "other", "note": "Last year's deadline: December 15, 2025 for 2026-27 - passed; 2027-28 date not yet posted"}], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/darchei-binah", "https://darcheibinah.org/"],
      _hl: ["Women's seminary · Jerusalem", "English with Hebrew/Torah study", "$28,500 for 2026-27 including registration…"],
    },
    {
      id: "drisha",
      name: "Yeshivat Drisha (Overseas Program)",
      short: "DRI",
      operator: "Yeshivat Drisha (Overseas Program)",
      orientation: "orthodox",
      gender: "women",
      cities: ["gush-etzion"],
      base: "Kibbutz Kfar Etzion, Gush Etzion",
      length: "Academic year; follows the seminary application schedule",
      semesterOption: false,
      endDate: null,
      costUSD: 25000,
      costText: "$25,000 for the year including $3,500 non-refundable registration fee, tuition, room and board",
      credit: null,
      israeliPeers: "integrated",
      focus: ["text-study"],
      blurb: "Midrasha and women's overseas Torah-study program in Kibbutz Kfar Etzion. Housing: Renovated dormitories on Kibbutz Kfar Etzion; three meals daily. Language: Hebrew classes with English-speaking support and regular English Gemara review.",
      website: "https://yeshivat.drisha.org/en/programs/overseas/",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/yeshivat-drisha-overseas-program", "https://www.israelnextyear.org/israel-programs/yeshivat-drisha", "https://yeshivat.drisha.org/en/programs/overseas/"],
      _hl: ["Women's seminary · Kibbutz Kfar Etzion, Gush…", "Hebrew classes with English-speaking support…", "$25,000 for the year including $3,500…"],
    },
    {
      id: "baer-miriam",
      name: "Ba'er Miriam",
      short: "BEM",
      operator: "Ba'er Miriam",
      orientation: "orthodox",
      gender: "women",
      cities: ["jerusalem"],
      base: "Har Nof, Jerusalem",
      length: "September 2, 2026 - June 15, 2027",
      semesterOption: false,
      endDate: null,
      costUSD: 33000,
      costText: "$33,000 before Masa grants (2026-27 published price)",
      credit: true,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Girls - 'a girls' seminary' emphasizing personal attention to each student. Housing: On-campus dorms never close - not on Shabbat, Yom Tov or vacation; Shabbat/chag meals provided in seminary or with neighborhood families; four Em Bayits + madrichot on campus. Language: English.",
      website: "https://www.baermiriam.com/",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/ba-er-miriam", "https://www.israelnextyear.org/israel-programs/baer-miriam", "https://www.baermiriam.com/"],
      _hl: ["Women's seminary · Har Nof, Jerusalem", "English", "$33,000 before Masa grants (2026-27 published…"],
    },
    {
      id: "maayanot",
      name: "Maayanot HaTorah",
      short: "MYT",
      operator: "Maayanot HaTorah",
      orientation: "orthodox",
      gender: "women",
      cities: ["jerusalem"],
      base: "Ramot, Jerusalem",
      length: "Year (confirm dates with the program)",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "₪118,000 tuition (approximately US$37,500, subject to exchange-rate changes). Academic year and inclusions not specified.",
      credit: null,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Motivated post-high-school students - 'a dynamic seminary for motivated post high school students to develop their potential in Torat Yisrael, Ahavat Klal Yisrael and Ahavat Eretz Yisrael'. Housing: Dormitory apartments a short walk from the school, with kitchens; three meals served in the school daily; vegetarian available (2012). Language: English.",
      website: "https://www.israelcentralstation.com/program/maayanot-seminary",
      websiteLabel: "Program listing",
      app: unknownApp({"deadlines": [{"label": "Application deadline", "date": "2026-12-06", "type": "regular", "note": "Published deadline (Israel Central Station deadline list)."}], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/maayanot-seminary"],
      _hl: ["Women's seminary · Ramot, Jerusalem", "English", "₪118,000 tuition (approximately US$37,500…"],
    },
    {
      id: "machon-alte",
      name: "Machon Alte",
      short: "ALTE",
      operator: "Machon Alte",
      orientation: "orthodox",
      gender: "women",
      cities: ["north"],
      base: "Tzfat",
      length: "Seminary Chaya Mushka session: Aug 26, 2026 - Jun 15, 2027",
      semesterOption: false,
      endDate: null,
      costUSD: 24800,
      costText: "$24,800 before Masa grants (2026-27 published price)",
      credit: true,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Women from novice to advanced Torah background; two tracks by level; ~25 students a year; post-seminary Israelearn option. Housing: Dormitory on premises; 2 girls per room with private bathroom and shower. Language: English.",
      website: "https://www.machonalte.com",
      audienceTag: "Chabad",
      audience: "Chabad. Women from novice to advanced Torah background; two tracks by level; ~25 students a year; post-seminary Israelearn option",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/machon-alte", "https://www.machonalte.com"],
      _hl: ["Women's seminary · Tzfat", "English", "$24,800 before Masa grants (2026-27 published…"],
    },
    {
      id: "shoshanat-yerushalayim",
      name: "Machon Shoshanat Yerushalayim",
      short: "MSY",
      operator: "Machon Shoshanat Yerushalayim",
      orientation: "orthodox",
      gender: "women",
      cities: ["jerusalem"],
      base: "Ramat Shlomo, Jerusalem",
      length: "Aug 26, 2026 - Jun 15, 2027",
      semesterOption: false,
      endDate: null,
      costUSD: 24600,
      costText: "$24,600 before Masa grants (2026-27 published price)",
      credit: null,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Seminary in Ramat Shlomo. Housing: Rented apartments. Language: English.",
      website: "https://www.israelcentralstation.com/program/machon-shoshanat-yerushalayim",
      websiteLabel: "Program listing",
      audienceTag: "Chabad",
      audience: "Chabad. Check eligibility with the program.",
      app: unknownApp({"deadlines": [{"label": "Admissions", "date": null, "type": "other", "note": "Last year's application window: Dec 23, 2025 - Jan 21, 2026 for 2026-27 - passed; 2027-28 window not yet posted"}], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/machon-shoshanat-yerushalayim"],
      _hl: ["Women's seminary · Ramat Shlomo, Jerusalem", "English", "$24,600 before Masa grants (2026-27 published…"],
    },
    {
      id: "meorot",
      name: "Meorot Yerushalayim",
      short: "MY",
      operator: "Meorot Yerushalayim",
      orientation: "orthodox",
      gender: "women",
      cities: ["jerusalem"],
      base: "Har Nof, Jerusalem (classrooms and office: Kanfei Nesharim St. 68)",
      length: "Year-long gap-year program; 2026-27 dates not yet verified - check with the program",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "Tuition not yet verified - check with the program; scholarships are available through Olami and NCSY plus private local scholarships",
      credit: true,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Students from public school, day school and youth-movement backgrounds (NCSY, Chabad, Tribe, Batya, Oorah); beginner and advanced tracks; video interview with the co-director after applying; students come from the US, Canada and the UK. Housing: Two apartments in Har Nof with madrichot living with the students; coded-gate, intercom-secured campus. Language: English.",
      website: "https://www.israelcentralstation.com/program/meorot-yerushalayim",
      websiteLabel: "Program listing",
      app: unknownApp({"deadlines": [{"label": "Admissions", "date": null, "type": "other", "note": "Deadline not yet verified - check with the program; apply online, then video interview"}], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/meorot-yerushalayim"],
      _hl: ["Women's seminary · Har Nof, Jerusalem…", "English", "Tuition not yet verified - check with the…"],
    },
    // AUDIT FLAG (2026-11-30), hidden from the site (GYF_DATA.offSite): Official site dates from 2015, yeud.org.il doesn't respond, and it isn't on applytosem.org's current list. May no longer run.
    {
      id: "yeud",
      name: "Midreshet Yeud",
      short: "YE",
      operator: "Midreshet Yeud",
      orientation: "orthodox",
      gender: "women",
      cities: ["jerusalem"],
      base: "Ramot Bet, Jerusalem (new location)",
      length: "Academic year with Sukkot (2-week), Chanuka (5-day) and Pesach (~3-week) breaks; dorms stay open over breaks with staff…",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "5776 (2015-16): NIS 94,000 including room and full board (NIS 10,000 non-refundable deposit + NIS 84,000 in installments; excludes flights, medical insurance ~$1/day, phone plan, optional Poland trip $1,920) - dated figure",
      credit: null,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Midrasha in Ramot Bet. Housing: 7-room villa in Ramot Bet, 3-4 girls per room, A/C and WiFi, 2 live-in madrichot plus a nearby Em Bayit; classes at the local JCC (7-min walk) with gym and indoor pool membership included. Language: English.",
      website: "https://www.israelcentralstation.com/program/midreshet-yeud",
      websiteLabel: "Program listing",
      app: Object.assign(JSON.parse(JSON.stringify(JOINT_SEM))),
      sources: ["https://www.israelcentralstation.com/program/midreshet-yeud"],
      _hl: ["Women's seminary · Ramot Bet, Jerusalem (new…", "English", "5776 (2015-16): NIS 94,000 including room and…"],
    },
    {
      id: "pninim",
      name: "Pninim Seminary",
      short: "PN",
      operator: "Pninim Seminary",
      orientation: "orthodox",
      gender: "women",
      cities: ["jerusalem"],
      base: "Jerusalem",
      length: "Year (confirm dates with the program)",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "2014 published cost: tuition $9,450 plus room and board $8,050. Not a current price.",
      credit: null,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Seminary in Jerusalem. Housing: Dormitory living on the Neve campus in Har Nof, with Eim Bayit (dorm mother) staff on site; three meals a day provided, Shabbos and Yom Tov included. Language: English-language Torah study.",
      website: "https://www.israelcentralstation.com/program/pninim-seminary",
      websiteLabel: "Program listing",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/pninim-seminary"],
      _hl: ["Women's seminary · Jerusalem", "English-language Torah study", "2014 published cost: tuition $9,450 plus room…"],
    },
    {
      id: "ki-tov",
      name: "Ki Tov Seminary",
      short: "KT",
      operator: "Ki Tov Seminary",
      orientation: "orthodox",
      gender: "women",
      cities: ["jerusalem"],
      base: "Jerusalem",
      length: "Aug 31, 2026 - Jun 14, 2027",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "Fully funded - no tuition",
      credit: true,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "International Bais Yaakov girls (Americans, Europeans, Brazilians, Australians); run by Mrs. Kitov. Housing: University dorms. Language: English-language Torah study.",
      website: "https://www.israelcentralstation.com/program/ki-tov-seminary",
      websiteLabel: "Program listing",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/ki-tov-seminary"],
      _hl: ["Women's seminary · Jerusalem", "English-language Torah study", "Fully funded - no tuition"],
    },
    {
      id: "ateres-bnos",
      name: "Ateres Bnos Yerushalayim",
      short: "ABY",
      operator: "Ateres Bnos Yerushalayim",
      orientation: "orthodox",
      gender: "women",
      cities: ["jerusalem"],
      base: "Jerusalem",
      length: "Aug 26, 2026 - Jun 13, 2027",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "2014 published cost: tuition $8,500 plus room and board $8,000. Not a current price.",
      credit: null,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Seminary in Jerusalem. Housing: On-campus dormitory (18 dorm rooms) with student kitchen and laundry; three home-cooked meals a day including Shabbos and Yom Tov; campus in central Jerusalem, minutes from Geulah and a 15-minute walk to the Kotel. Language: English-language Torah study.",
      website: "https://www.israelcentralstation.com/program/ateres-bnos-yerushalayim",
      websiteLabel: "Program listing",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/ateres-bnos-yerushalayim"],
      _hl: ["Women's seminary · Jerusalem", "English-language Torah study", "2014 published cost: tuition $8,500 plus room…"],
    },
    {
      id: "binas-bais-yaakov",
      name: "Binas Bais Yaakov",
      short: "BBY",
      operator: "Binas Bais Yaakov",
      orientation: "orthodox",
      gender: "women",
      cities: ["jerusalem"],
      base: "Har Nof, Jerusalem - Neve Campus, Rechov Hakablan 10 (2021-22 student guide)",
      length: "Year (confirm dates with the program)",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "2014 published cost (Pninim-Binas track): tuition $9,450 plus room and board $8,050. Not a current price.",
      credit: true,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Seminary in Har Nof. Housing: Dormitory on the Neve Campus, Rechov Hakablan 10, Har Nof; dorm opens ahead of the official start and stays open 2-3 days after graduation (2021-22 student guide). Language: English.",
      website: "https://www.israelcentralstation.com/program/binas-bais-yaakov",
      websiteLabel: "Program listing",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/binas-bais-yaakov"],
      _hl: ["Women's seminary · Har Nof, Jerusalem", "English", "2014 published cost (Pninim-Binas track)…"],
    },
    {
      id: "havineini",
      name: "Havineini Bais Yaakov",
      short: "HBY",
      operator: "Havineini Bais Yaakov",
      orientation: "orthodox",
      gender: "women",
      cities: ["jerusalem"],
      base: "Mattersdorf, Jerusalem",
      length: "Year (confirm dates with the program)",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "$7,900/year without dormitory, $14,900/year including dormitory and full board (2021 document)",
      credit: true,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Bais Yaakov high-school graduates; the seminary publishes its high-school intake list - BY D'rav Meir, Yeshiva of Brooklyn, Mesilas, BY Academy, BY Miami/Baltimore/Boro Park/Monsey, Temima Atlanta, TMM Far Rockaway, TAG, Yavneh Cleveland, Yesodei HaTorah Antwerp & London, BY Gramma London, Machon Chen Switzerland, Bais Brocha, Lakewood (Bais Shaindel/Kaila/Leah/Shiras Devorah/CBY/Lev), Montreal, Toronto and more.…",
      website: "https://www.israelcentralstation.com/program/havineini-bais-yaakov",
      websiteLabel: "Program listing",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/havineini-bais-yaakov"],
      _hl: ["Women's seminary · Mattersdorf, Jerusalem", "English", "$7,900/year without dormitory, $14,900/year…"],
    },
    {
      id: "levavi",
      name: "Levavi Bais Yaakov",
      short: "LBY",
      operator: "Levavi Bais Yaakov",
      orientation: "orthodox",
      gender: "women",
      cities: ["jerusalem"],
      base: "22 Nezer Dovid, Bayit Vegan, Jerusalem",
      length: "Year (confirm dates with the program)",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "2014-15: tuition $12,750 + room & board $7,000",
      credit: null,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Bais Yaakov seminary opened for 2013-14 by Rabbi Segel, previously of Afikei Torah (which closed in 2013); aimed at strong, frum Bais Yaakov girls who want to keep growing. Confirm with the program before relying on this listing. Housing: Room & board offered as a separate cost line (2014 figures). Language: English.",
      website: "https://www.israelcentralstation.com/program/levavi-bais-yaakov",
      websiteLabel: "Program listing",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/levavi-bais-yaakov"],
      _hl: ["Women's seminary · 22 Nezer Dovid, Bayit Vegan…", "English", "2014-15: tuition $12,750 + room & board $7,000"],
    },
    {
      id: "bais-yaakov-seminar",
      name: "Bais Yaakov Seminar",
      short: "BYS",
      operator: "Bais Yaakov Seminar",
      orientation: "orthodox",
      gender: "women",
      cities: ["jerusalem"],
      base: "Rechov Frank 38, Bayit Vegan, Jerusalem",
      length: "Year (confirm dates with the program)",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "2014-15 (as Seminary Yerushalayim): tuition $8,000 + room & board $7,500",
      credit: true,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "~200 students; Principal Mrs. Flam; formerly Seminar Yerushalayim, renamed Bais Yaakov Seminar. Housing: Room & board offered as a separate cost line (2014 figures). Language: English.",
      website: "https://www.israelcentralstation.com/program/bais-yaakov-seminar",
      websiteLabel: "Program listing",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/bais-yaakov-seminar"],
      _hl: ["Women's seminary · Rechov Frank 38, Bayit…", "English", "2014-15 (as Seminary Yerushalayim): tuition…"],
    },
    {
      id: "mesores-rochel",
      name: "Mesores Rochel",
      short: "MR",
      operator: "Mesores Rochel",
      orientation: "orthodox",
      gender: "women",
      cities: ["jerusalem"],
      base: "Jerusalem - 30 Farbstein, Kiryat Moshe",
      length: "Year (confirm dates with the program)",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "2014-15 (as Masores Rochel): tuition $10,800 + room & board $5,700",
      credit: true,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Headed by Rebbetzin Rina Tarnish; runs a current-year chessed program with Seeach Sod (Rosh Chodesh packages, joint projects). Seminary girls; teachers' seminary. Housing: Room & board offered as a separate cost line (2014 figures). Language: English.",
      website: "https://www.israelcentralstation.com/program/mesores-rochel",
      websiteLabel: "Program listing",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/mesores-rochel"],
      _hl: ["Women's seminary · Jerusalem", "English", "2014-15 (as Masores Rochel): tuition $10,800 +…"],
    },
    {
      id: "bnos-sarah",
      name: "Bnos Sarah",
      short: "BS",
      operator: "Bnos Sarah",
      orientation: "orthodox",
      gender: "women",
      cities: ["jerusalem"],
      base: "Jerusalem",
      length: "Aug 26, 2026 - Jun 13, 2027",
      semesterOption: false,
      endDate: null,
      costUSD: 30000,
      costText: "$30,000 before Masa grants (2026-27 published price)",
      credit: true,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "One-year teacher's training program for recent English-speaking Bais Yaakov high-school graduates with strong Halacha adherence; high academic achievers (GPA 86%+), mostly from North America and Europe; 80% of classes taught in Hebrew. Housing: University dorms. Language: English-language Torah study.",
      website: "https://www.israelcentralstation.com/program/bnos-sarah",
      websiteLabel: "Program listing",
      audienceTag: "Teacher-training year",
      audience: "Teacher-training year. One-year teacher's training program for recent English-speaking Bais Yaakov high-school graduates with strong Halacha adherence; high academic achievers (GPA 86%+), mostly from North America and…",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/bnos-sarah"],
      _hl: ["Women's seminary · Jerusalem", "English-language Torah study", "$30,000 before Masa grants (2026-27 published…"],
    },
    // AUDIT FLAG (2026-11-30), kept on the site: A program for young women with special needs. Make sure the quiz doesn't match typical applicants to it.
    {
      id: "darkaynu-women",
      name: "Midreshet Darkaynu",
      short: "DKW",
      operator: "Midreshet Darkaynu",
      orientation: "orthodox",
      gender: "women",
      cities: ["jerusalem"],
      base: "Talpiot, Jerusalem",
      length: "Oct 11, 2026 - Jun 14, 2027",
      semesterOption: false,
      endDate: null,
      costUSD: 45000,
      costText: "$45,000 before Masa grants (2026-27 published price)",
      credit: null,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Religious young women with special needs - a year learning and touring Israel, 'sidestreaming' with Midreshet Lindenbaum students; intimate, professionally staffed, highly structured. Housing: University dorms. Language: English.",
      website: "https://www.israelcentralstation.com/program/midreshet-darkaynu",
      websiteLabel: "Program listing",
      audienceTag: "For young women with special needs",
      audience: "For young women with special needs. Religious young women with special needs - a year learning and touring Israel, 'sidestreaming' with Midreshet Lindenbaum students; intimate, professionally staffed, highly structured",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/midreshet-darkaynu"],
      _hl: ["Women's seminary · Talpiot, Jerusalem", "English", "$45,000 before Masa grants (2026-27 published…"],
    },
    {
      id: "aardvark-atid",
      name: "Aardvark Israel Atid",
      short: "ATID",
      operator: "Aardvark Israel Atid",
      orientation: "mo-coed",
      gender: "coed",
      cities: ["tel-aviv"],
      base: "Jerusalem and Tel Aviv",
      length: "Duration 4-5 months or 9 months; fall semester in Jerusalem, spring semester in Tel Aviv; one-semester option starts…",
      semesterOption: true,
      endDate: null,
      costUSD: 33490,
      costText: "$33,490 for the year-long 2027-28 program; $17,990 for one semester (August or January start). Meals and round-trip airfare are not included. Mada first-responder add-on $1,999; international trips $2,650-$2,950; USA summer experience $2,650. The program…",
      credit: true,
      israeliPeers: "none",
      focus: [],
      blurb: "Jewish students, ages 17-21; planned first cohort of 40-50 students. Housing: Program-arranged apartments shared only by Atid participants; kosher and Shomer Shabbat; Jerusalem near Machane Yehuda in the fall semester, Tel Aviv's Florentin neighborhood in the spring semester. Language: English.",
      website: "https://www.israelcentralstation.com/program/aardvark-israel-atid",
      websiteLabel: "Program listing",
      app: unknownApp({"deadlines": [{"label": "Admissions", "date": null, "type": "other", "note": "Rolling admissions until the cohort is full. Tuition increases slightly after March 1. Confirm the applicable date and rate with the program."}], "rolling": true}),
      sources: ["https://www.israelcentralstation.com/program/aardvark-israel-atid"],
      _hl: ["Gap year · Jerusalem and Tel Aviv", "English", "$33,490 for the year-long 2027-28 program"],
    },
    {
      id: "tlalim",
      name: "Israel by Choice (Tlalim)",
      short: "IBC",
      operator: "Israel by Choice (Tlalim)",
      orientation: "pluralistic",
      gender: "coed",
      cities: ["jerusalem"],
      base: "Jerusalem for the first five months, followed by independent living",
      length: "4-6 month cohorts",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "Connect Israel Tel Aviv cohort: $7,900 for 5 months (Oct 26 2026-Mar 21 2027), ages 18-35, before Masa grant + flights",
      credit: null,
      israeliPeers: "none",
      focus: [],
      blurb: "Gap-year Israel experience in Jerusalem for the first five months. Housing: Rented apartments. Language: English with Hebrew exposure.",
      website: "https://www.masaisrael.org/program/tlalim-israel-by-choice",
      websiteLabel: "Masa program page",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/tlalim-israel-by-choice"],
      _hl: ["Gap year · Jerusalem for the first five months…", "English with Hebrew exposure", "Connect Israel Tel Aviv cohort: $7,900 for 5…"],
    },
    // AUDIT FLAG (2026-11-30), hidden from the site (GYF_DATA.offSite): kulanugapyear.com is down (403, 'domain temporarily unavailable'), so the website link is dead.
    {
      id: "kulanu",
      name: "Kulanu Gap Year",
      short: "KUL",
      operator: "Kulanu Gap Year",
      orientation: "pluralistic",
      gender: "coed",
      cities: ["jerusalem", "kibbutz"],
      base: "Jerusalem home base, plus kibbutz living/work and travel around Israel",
      length: "Duration 9 months: fall semester Sept-Dec, 3-week winter break, spring semester Jan-May (year not stated)",
      semesterOption: true,
      endDate: null,
      costUSD: null,
      costText: "2025-26 tuition $32,500 (early-bird $25,500 until March 20; subsidies can bring it to $14,500; kulanugapyear.com/program-overview)",
      credit: true,
      israeliPeers: "none",
      focus: [],
      blurb: "Inclusive gap-year program in Jerusalem home base. Language: English with Hebrew exposure.",
      website: "https://www.kulanugapyear.com",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/kulanu-gap-year", "https://www.kulanugapyear.com"],
      _hl: ["Gap year · Jerusalem home base, plus kibbutz…", "English with Hebrew exposure", "2025-26 tuition $32,500 (early-bird $25,500…"],
    },
    {
      id: "shvilim",
      name: "Shvilim",
      short: "SH2",
      operator: "Shvilim",
      orientation: "pluralistic",
      gender: "coed",
      cities: ["kibbutz", "north"],
      base: "Kibbutz Amir, Upper Galilee (Israel home base), with phases in Oslo, New York and Europe",
      length: "10 months",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "$19,000 Europe; ₪38,500 Israel; $22,000 North America and elsewhere",
      credit: null,
      israeliPeers: "none",
      focus: [],
      blurb: "Traveling gap-year program in Kibbutz Amir. Language: English with Hebrew exposure.",
      website: "https://www.israelcentralstation.com/program/shvilim",
      websiteLabel: "Program listing",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/shvilim"],
      _hl: ["Gap year · Kibbutz Amir, Upper Galilee (Israel…", "English with Hebrew exposure", "$19,000 Europe"],
    },
    {
      id: "galil",
      name: "Gal.il Mechina",
      short: "GAL",
      operator: "Gal.il Mechina",
      orientation: "pluralistic",
      gender: "coed",
      cities: ["kibbutz", "north"],
      base: "Kibbutz Afikim, Jordan Valley, with travel across Israel",
      length: "Official six-month programme: 24 August 2027 - 28 February 2028",
      semesterOption: false,
      endDate: null,
      costUSD: 15000,
      costText: "$15,000 for the 2026-27 six-month route; confirm before applying",
      credit: null,
      israeliPeers: "integrated",
      focus: ["army-prep", "leadership"],
      blurb: "International and Israeli Jewish participants; current application requirements should be confirmed. Housing: Residential base at Kibbutz Afikim; exact room arrangements should be confirmed. English, with increasing Hebrew content by level.",
      website: "https://www.israelcentralstation.com/program/gal-il",
      websiteLabel: "Program listing",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/gal-il"],
      _hl: ["Pre-army mechina · Kibbutz Afikim, Jordan…", "English, with increasing Hebrew content by level", "$15,000 for the 2026-27 six-month route"],
    },
    {
      id: "galil-plus",
      name: "Gal.il+",
      short: "GAL+",
      operator: "Gal.il+",
      orientation: "pluralistic",
      gender: "coed",
      cities: ["kibbutz", "north"],
      base: "Kibbutz Afikim for the Gal.il phase, then a Hebrew-speaking annual mechina campus",
      length: "1 Sep 2026 - 13 Jun 2027 (10 months); Shvilim track Aug 28, 2026 - Jun 14, 2027",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "No Gal.il+-specific tuition published. Masa's Shvilim ($22,500) and Galil Elyon ($21,000) figures are for differently named tracks, not this one.",
      credit: null,
      israeliPeers: "none",
      focus: [],
      blurb: "Traveling gap-year program in Kibbutz Afikim for the Gal.il phase. Language: English with Hebrew exposure.",
      website: "https://www.israelcentralstation.com/program/gal-il-plus",
      websiteLabel: "Program listing",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/gal-il-plus"],
      _hl: ["Gap year · Kibbutz Afikim for the Gal.il phase…", "English with Hebrew exposure", "No Gal.il+-specific tuition published"],
    },
    {
      id: "kibbutz-ulpan",
      name: "Kibbutz Ulpan",
      short: "KU",
      operator: "Kibbutz Ulpan",
      orientation: "secular",
      gender: "coed",
      cities: ["kibbutz"],
      base: "Participating kibbutzim in Israel",
      length: "Approximately five months; verify current session",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "$7,000-$7,500 per ~5-month session depending on kibbutz and start date, before Masa grants (Etzion Tzuba Oct 2026 and May 2027 $7,500; Ein Hashofet Dec 2026 and Jun 2027, Maagan Michael Jan 2027 and Jul 2027, Sde Eliyahu Mar 2027 $7,000).",
      credit: null,
      israeliPeers: "integrated",
      focus: [],
      blurb: "Ulpan and kibbutz experience in Participating kibbutzim in Israel. Language: Hebrew ulpan.",
      website: "https://www.kibbutzulpan.org",
      audienceTag: "Ages 18–35 · Hebrew ulpan",
      audience: "Ages 18–35 · Hebrew ulpan. Check eligibility with the program.",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/kibbutz-ulpan", "https://www.kibbutzulpan.org"],
      _hl: ["Gap year · Participating kibbutzim in Israel", "Hebrew ulpan", "$7,000-$7,500 per ~5-month session depending on…"],
    },
    {
      id: "limmud",
      name: "Bnei Akiva Limmud",
      short: "LIM",
      operator: "Bnei Akiva Limmud",
      orientation: "mo-coed",
      gender: "coed",
      cities: ["central"],
      base: "Multiple locations in Israel; no single current base published",
      length: "2027 cohort: Feb 2 - Nov 28, 2027; 10 months",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "NIS 115,000 for 2026. Includes tuition, seminars, trips, accommodation, special Shabbatot, group transport, staff and medical insurance subject to exclusions. No 2027 fee published.",
      credit: null,
      israeliPeers: "none",
      focus: [],
      blurb: "Jewish high-school graduates from Australia, New Zealand and South Africa; application, Masa registration and interview. Housing: Accommodation included; exact housing varies by module and is not fully published. Language: English.",
      website: "https://www.israelcentralstation.com/program/limmud",
      websiteLabel: "Program listing",
      audienceTag: "Australia, NZ & South Africa",
      audience: "Australia, NZ & South Africa. Jewish high-school graduates from Australia, New Zealand and South Africa; application, Masa registration and interview",
      app: unknownApp({"deadlines": [{"label": "Admissions", "date": null, "type": "other", "note": "June 30, 2026, for the 2027 cohort"}], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/limmud"],
      _hl: ["Gap year · Multiple locations in Israel", "English", "NIS 115,000 for 2026. Includes tuition…"],
    },
    {
      id: "ohrsom",
      name: "Ohrsom Gap Year",
      short: "OHR",
      operator: "Ohrsom Gap Year",
      orientation: "orthodox",
      gender: "coed",
      cities: ["jerusalem"],
      base: "Jerusalem base; programme also includes international travel",
      length: "8-10 months. The programme describes August-May; Masa lists an April 6-December 6, 2027 session. These schedules…",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "Masa lists $27,000 before grants for the April 6-December 6, 2027 session. The programme asks applicants to request its current fee sheet; confirm the session, full inclusions and personal award.",
      credit: null,
      israeliPeers: "none",
      focus: [],
      blurb: "Post-matric students in male and female cohorts; no prior background required. Contact the programme to confirm fit and the current application process. Housing: Rented apartments in Jerusalem. Language: English.",
      website: "https://www.israelcentralstation.com/program/ohrsom-gap-year",
      websiteLabel: "Program listing",
      audienceTag: "South Africa (post-matric)",
      audience: "South Africa (post-matric). Post-matric students in male and female cohorts; no prior background required. Contact the programme to confirm fit and the current application process.",
      app: unknownApp({"deadlines": [{"label": "Admissions", "date": null, "type": "other", "note": "Current application deadline not confirmed; contact the programme for the chosen intake."}], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/ohrsom-gap-year"],
      _hl: ["Gap year · Jerusalem base", "English", "Masa lists $27,000 before grants for the April…"],
    },
    {
      id: "ruach-hanegev",
      name: "Mechinat Ruach HaNegev",
      short: "MRH",
      operator: "Mechinat Ruach HaNegev",
      orientation: "orthodox",
      gender: "coed",
      cities: ["central"],
      base: "Retamim, Negev",
      length: "Year (confirm dates with the program)",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "No tuition figure is published; early-application scholarships of up to $2,500 are offered (before Feb 25).",
      credit: null,
      israeliPeers: "some",
      focus: ["army-prep", "leadership"],
      blurb: "Boys; students are welcomed regardless of religious educational background. English-language track with Hebrew and Israeli immersion.",
      website: "https://www.israelcentralstation.com/program/ruach-hanegev",
      websiteLabel: "Program listing",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/ruach-hanegev"],
      _hl: ["Pre-army mechina · Retamim, Negev", "English-language track with Hebrew and Israeli…", "No tuition figure is published"],
    },
    {
      id: "amichai",
      name: "Amichai Mechina",
      short: "AM",
      operator: "Amichai Mechina",
      orientation: "pluralistic",
      gender: "coed",
      cities: ["central"],
      base: "Beer Sheva",
      length: "September-June, 10 months",
      semesterOption: false,
      endDate: null,
      costUSD: 20000,
      costText: "$20,000 for the 10-month September-June program",
      credit: null,
      israeliPeers: "integrated",
      focus: ["army-prep", "leadership"],
      blurb: "Co-ed; open to all levels of religious observance; a joint Israeli and American/international cohort spending the year together. Hebrew.",
      website: "https://www.israelcentralstation.com/program/amichai-mechina",
      websiteLabel: "Program listing",
      audienceTag: "Taught in Hebrew",
      audience: "Taught in Hebrew. Co-ed; open to all levels of religious observance; a joint Israeli and American/international cohort spending the year together",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/amichai-mechina"],
      _hl: ["Pre-army mechina · Beer Sheva", "Hebrew", "$20,000 for the 10-month September-June program"],
    },
    {
      id: "keshet-yehuda",
      name: "Keshet Yehuda (Torani mechina)",
      short: "KYT",
      operator: "Keshet Yehuda (Torani mechina)",
      orientation: "orthodox",
      gender: "men",
      cities: ["north"],
      base: "Moshav Keshet, Golan Heights",
      length: "10-month program",
      semesterOption: false,
      endDate: null,
      costUSD: 26000,
      costText: "$26,000 per year; up to $5,000 scholarship for qualifying students; $1,000 to reserve a seat (15 overseas spots); not a Masa program",
      credit: null,
      israeliPeers: "none",
      focus: ["army-prep", "leadership"],
      blurb: "Pre-IDF young men in a premilitary mechina (mechina kdam-tzvait); includes an English-speaking overseas program. Housing: Overseas students live integrated with 6-8 Israelis per apartment, usually 1-2 per room, on Moshav Keshet in the Golan Heights. English-speaking overseas program within a Hebrew-language mechina.",
      website: "https://www.israelcentralstation.com/program/keshet-yehuda",
      websiteLabel: "Program listing",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/keshet-yehuda"],
      _hl: ["Pre-army mechina · Moshav Keshet, Golan Heights", "English-speaking overseas program within a…", "$26,000 per year"],
    },
    {
      id: "rabin",
      name: "Rabin Mechina",
      short: "RAB",
      operator: "Rabin Mechina",
      orientation: "pluralistic",
      gender: "coed",
      cities: ["kibbutz", "north"],
      base: "Mizra, Haifa and Gesher HaZiv",
      length: "September-June (10 months)",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "$16,000 for 2024-25 ($15,000 tuition + $1,000 registration); a 53,000 NIS figure has also been published - confirm the current year's tuition with the program.",
      credit: null,
      israeliPeers: "integrated",
      focus: ["army-prep", "leadership"],
      blurb: "Co-ed; post-high-school, pre-army year; pluralistic - open to all levels of religious observance. Housing: Residential - campuses incl. Kibbutz Mizra; communal living in a group of about 22 participants (Hechalutz). No Hebrew required for international participants; the program is also described as Hebrew-language with English-language support and ulpan - confirm with the program.",
      website: "https://www.israelcentralstation.com/program/rabin-mechina",
      websiteLabel: "Program listing",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/rabin-mechina"],
      _hl: ["Pre-army mechina · Mizra, Haifa and Gesher HaZiv", "No Hebrew required for international…", "$16,000 for 2024-25 ($15,000 tuition + $1,000…"],
    },
    {
      id: "hannaton",
      name: "Hannaton Mechina",
      short: "HN",
      operator: "Hannaton Mechina",
      orientation: "pluralistic",
      gender: "coed",
      cities: ["north"],
      base: "Jezreel Valley in northern Israel, about 20 minutes from Haifa",
      length: "September-June (10 months)",
      semesterOption: false,
      endDate: null,
      costUSD: 18000,
      costText: "$18,000 for the 10-month September-June program",
      credit: null,
      israeliPeers: "integrated",
      focus: ["army-prep", "leadership"],
      blurb: "Co-ed; post-high-school, pre-army year; pluralistic - open to all levels of religious observance. Housing: Residential - Hannaton, Jezreel Valley. Hebrew-language program; international students join via the JCM Yachad gap-year framework (English-language support and ulpan).",
      website: "https://www.israelcentralstation.com/program/hannaton-mechina",
      websiteLabel: "Program listing",
      audienceTag: "Taught in Hebrew",
      audience: "Taught in Hebrew. Co-ed; post-high-school, pre-army year; pluralistic - open to all levels of religious observance",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/hannaton-mechina"],
      _hl: ["Pre-army mechina · Jezreel Valley in northern…", "Hebrew-language program", "$18,000 for the 10-month September-June program"],
    },
    {
      id: "beeri",
      name: "Be'eri Mechina",
      short: "BE",
      operator: "Be'eri Mechina",
      orientation: "pluralistic",
      gender: "coed",
      cities: ["central"],
      base: "Beit Berl",
      length: "September-June (10 months)",
      semesterOption: false,
      endDate: null,
      costUSD: 16000,
      costText: "$16,000 for the 10-month September-June program",
      credit: null,
      israeliPeers: "integrated",
      focus: ["army-prep", "leadership"],
      blurb: "Co-ed; post-high-school, pre-army year; pluralistic - open to all levels of religious observance. Housing: Residential - Beit Berl campus, near Kfar Saba. Hebrew-language program; international students join via the JCM Yachad gap-year framework (English-language support and ulpan).",
      website: "https://www.israelcentralstation.com/program/be-eri-mechina",
      websiteLabel: "Program listing",
      audienceTag: "Taught in Hebrew",
      audience: "Taught in Hebrew. Co-ed; post-high-school, pre-army year; pluralistic - open to all levels of religious observance",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/be-eri-mechina"],
      _hl: ["Pre-army mechina · Beit Berl", "Hebrew-language program", "$16,000 for the 10-month September-June program"],
    },
    {
      id: "five-fingers",
      name: "Five Fingers Mechina",
      short: "FF",
      operator: "Five Fingers Mechina",
      orientation: "pluralistic",
      gender: "coed",
      cities: ["north"],
      base: "Zichron Ya'akov",
      length: "End of August-June (10 months); exact intake year not stated",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "70,000 NIS tuition. Confirm the current intake year with the program.",
      credit: null,
      israeliPeers: "integrated",
      focus: ["army-prep", "leadership"],
      blurb: "Co-ed; post-high-school, pre-army year; pluralistic - open to all levels of religious observance. Housing: Residential - Zichron Ya'akov. Hebrew-language program; international students join via the JCM Yachad gap-year framework (English-language support and ulpan).",
      website: "https://www.israelcentralstation.com/program/five-fingers-mechina",
      websiteLabel: "Program listing",
      audienceTag: "Taught in Hebrew",
      audience: "Taught in Hebrew. Co-ed; post-high-school, pre-army year; pluralistic - open to all levels of religious observance",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/five-fingers-mechina"],
      _hl: ["Pre-army mechina · Zichron Ya'akov", "Hebrew-language program", "70,000 NIS tuition"],
    },
    {
      id: "lachish",
      name: "Lachish Mechina",
      short: "LA3",
      operator: "Lachish Mechina",
      orientation: "pluralistic",
      gender: "coed",
      cities: ["central"],
      base: "Beit Guvrin, Nahal Oz, Dorot, Gevim and Eshkolot - five branches across the Judean…",
      length: "September-June (10 months)",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "59,000 NIS tuition. Confirm the current intake year with the program.",
      credit: null,
      israeliPeers: "integrated",
      focus: ["army-prep", "leadership"],
      blurb: "Co-ed; post-high-school, pre-army year; pluralistic - open to all levels of religious observance. Housing: Residential - 3 Judean-foothills campuses (Nahal Oz, Eliav, Beit Guvrin). Hebrew-language program; international students join via the JCM Yachad gap-year framework (English-language support and ulpan).",
      website: "https://www.israelcentralstation.com/program/lachish-mechina",
      websiteLabel: "Program listing",
      audienceTag: "Taught in Hebrew",
      audience: "Taught in Hebrew. Co-ed; post-high-school, pre-army year; pluralistic - open to all levels of religious observance",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/lachish-mechina"],
      _hl: ["Pre-army mechina · Beit Guvrin, Nahal Oz…", "Hebrew-language program", "59,000 NIS tuition"],
    },
    {
      id: "beit-yisrael-mechina",
      name: "Beit Yisrael Mechina",
      short: "BY2",
      operator: "Beit Yisrael Mechina",
      orientation: "pluralistic",
      gender: "coed",
      cities: ["jerusalem"],
      base: "Jerusalem - Gilo",
      length: "September-June (10 months)",
      semesterOption: false,
      endDate: null,
      costUSD: 18300,
      costText: "$18,300 tuition. Intake year not stated.",
      credit: null,
      israeliPeers: "integrated",
      focus: ["army-prep", "leadership"],
      blurb: "Co-ed; post-high-school, pre-army year; pluralistic - open to all levels of religious observance. Housing: Residential - Jerusalem campus. Hebrew-language program; international students join via the JCM Yachad gap-year framework (English-language support and ulpan).",
      website: "https://www.israelcentralstation.com/program/beit-yisrael-mechina",
      websiteLabel: "Program listing",
      audienceTag: "Taught in Hebrew",
      audience: "Taught in Hebrew. Co-ed; post-high-school, pre-army year; pluralistic - open to all levels of religious observance",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/beit-yisrael-mechina"],
      _hl: ["Pre-army mechina · Jerusalem", "Hebrew-language program", "$18,300 tuition"],
    },
    {
      id: "meitzar",
      name: "Meitzar Mechina",
      short: "ME",
      operator: "Meitzar Mechina",
      orientation: "pluralistic",
      gender: "coed",
      cities: ["kibbutz", "north"],
      base: "Kibbutz Meitzar, southern Golan Heights",
      length: "September-June (10 months)",
      semesterOption: false,
      endDate: null,
      costUSD: 16000,
      costText: "$16,000 for the 10-month September-June program",
      credit: null,
      israeliPeers: "integrated",
      focus: ["army-prep", "leadership"],
      blurb: "Co-ed; post-high-school, pre-army year; pluralistic - open to all levels of religious observance. Housing: Residential - Kibbutz Meitzar, Golan Heights. Hebrew-language program; international students join via the JCM Yachad gap-year framework (English-language support and ulpan).",
      website: "https://www.israelcentralstation.com/program/meitzar-mechina",
      websiteLabel: "Program listing",
      audienceTag: "Taught in Hebrew",
      audience: "Taught in Hebrew. Co-ed; post-high-school, pre-army year; pluralistic - open to all levels of religious observance",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/meitzar-mechina"],
      _hl: ["Pre-army mechina · Kibbutz Meitzar, southern…", "Hebrew-language program", "$16,000 for the 10-month September-June program"],
    },
    {
      id: "telem-jaffa",
      name: "Telem-Jaffa Mechina",
      short: "TJ2",
      operator: "Telem-Jaffa Mechina",
      orientation: "pluralistic",
      gender: "coed",
      cities: ["tel-aviv"],
      base: "Tel Aviv-Jaffa and Holon",
      length: "September-June (10 months)",
      semesterOption: false,
      endDate: null,
      costUSD: 16000,
      costText: "$16,000 for the 10-month September-June program",
      credit: null,
      israeliPeers: "integrated",
      focus: ["army-prep", "leadership"],
      blurb: "Co-ed; post-high-school, pre-army year; pluralistic - open to all levels of religious observance. Housing: Residential - Tel Aviv-Jaffa and Holon campuses. Hebrew-language program; international students join via the JCM Yachad gap-year framework (English-language support and ulpan).",
      website: "https://www.israelcentralstation.com/program/telem-jaffa-mechina",
      websiteLabel: "Program listing",
      audienceTag: "Taught in Hebrew",
      audience: "Taught in Hebrew. Co-ed; post-high-school, pre-army year; pluralistic - open to all levels of religious observance",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/telem-jaffa-mechina"],
      _hl: ["Pre-army mechina · Tel Aviv-Jaffa and Holon", "Hebrew-language program", "$16,000 for the 10-month September-June program"],
    },
    {
      id: "aderet",
      name: "Aderet Mechina",
      short: "AD",
      operator: "Aderet Mechina",
      orientation: "pluralistic",
      gender: "coed",
      cities: ["central"],
      base: "Ayanot, Ben Shemen, Kfar Silver and Hadasa Neurim youth villages",
      length: "September-June (10 months)",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "63,000 NIS tuition. Confirm the current intake year with the program.",
      credit: null,
      israeliPeers: "integrated",
      focus: ["army-prep", "leadership"],
      blurb: "Co-ed; post-high-school, pre-army year; pluralistic - open to all levels of religious observance. Housing: Residential - youth villages (Ayanot, Ben Shemen, Kfar Silver). Hebrew-language program; international students join via the JCM Yachad gap-year framework (English-language support and ulpan).",
      website: "https://www.israelcentralstation.com/program/aderet-mechina",
      websiteLabel: "Program listing",
      audienceTag: "Taught in Hebrew",
      audience: "Taught in Hebrew. Co-ed; post-high-school, pre-army year; pluralistic - open to all levels of religious observance",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/aderet-mechina"],
      _hl: ["Pre-army mechina · Ayanot, Ben Shemen, Kfar…", "Hebrew-language program", "63,000 NIS tuition"],
    },
    {
      id: "rakia",
      name: "Rakia Mechina",
      short: "RA",
      operator: "Rakia Mechina",
      orientation: "pluralistic",
      gender: "coed",
      cities: ["central"],
      base: "Harish and Bat Yam",
      length: "September-June (10 months)",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "NIS 64,500 for international participants, 2027-2028 academic year. Inclusions and additional fees are not confirmed; ask the program for a full written breakdown.",
      credit: null,
      israeliPeers: "integrated",
      focus: ["army-prep", "leadership"],
      blurb: "Co-ed; post-high-school, pre-army year; pluralistic - open to all levels of religious observance. Housing: Residential - Harish. Confirm accommodation arrangements for the Bat Yam branch with the program. Hebrew-language program; international students join via the JCM Yachad gap-year framework (English-language support and ulpan).",
      website: "https://www.israelcentralstation.com/program/rakia-mechina",
      websiteLabel: "Program listing",
      audienceTag: "Taught in Hebrew",
      audience: "Taught in Hebrew. Co-ed; post-high-school, pre-army year; pluralistic - open to all levels of religious observance",
      app: unknownApp({"deadlines": [{"label": "Admissions", "date": null, "type": "other", "note": "November 20 for the 2027-2028 intake (deadline calendar year not stated). Applications after that date are considered on a rolling basis, subject to availability. Confirm the deadline calendar year with the program."}], "rolling": true}),
      sources: ["https://www.israelcentralstation.com/program/rakia-mechina"],
      _hl: ["Pre-army mechina · Harish and Bat Yam", "Hebrew-language program", "NIS 64,500 for international participants…"],
    },
    {
      id: "nachshon",
      name: "Nachshon Mechina",
      short: "NA3",
      operator: "Nachshon Mechina",
      orientation: "pluralistic",
      gender: "coed",
      cities: ["central"],
      base: "Lehavim and Sderot in the northern Negev; Mikveh Israel in central Israel",
      length: "September-June (10 months)",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "60,000 NIS tuition. Confirm the current intake year with the program.",
      credit: null,
      israeliPeers: "integrated",
      focus: ["army-prep", "leadership"],
      blurb: "Co-ed; post-high-school, pre-army year; pluralistic - open to all levels of religious observance. Housing: Residential - 4 campuses (Shoval, Lehavim, Sderot, Mikveh Israel). Hebrew-language program; international students join via the JCM Yachad gap-year framework (English-language support and ulpan).",
      website: "https://www.israelcentralstation.com/program/nachshon-mechina",
      websiteLabel: "Program listing",
      audienceTag: "Taught in Hebrew",
      audience: "Taught in Hebrew. Co-ed; post-high-school, pre-army year; pluralistic - open to all levels of religious observance",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/nachshon-mechina"],
      _hl: ["Pre-army mechina · Lehavim and Sderot in the…", "Hebrew-language program", "60,000 NIS tuition"],
    },
    {
      id: "dror",
      name: "Dror Mechina",
      short: "DR",
      operator: "Dror Mechina",
      orientation: "secular",
      gender: "coed",
      cities: ["kibbutz", "central"],
      base: "Yad Mordechai and Sderot",
      length: "September-June (10 months)",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "8,000 NIS tuition for 2025-26 + registration fee",
      credit: null,
      israeliPeers: "integrated",
      focus: ["army-prep", "leadership"],
      blurb: "Co-ed; post-high-school, pre-army year; pluralistic - open to all levels of religious observance. Housing: Residential - Yad Mordechai and Sderot campuses. Hebrew-language program; international students join via the JCM Yachad gap-year framework (English-language support and ulpan).",
      website: "https://www.israelcentralstation.com/program/dror-mechina",
      websiteLabel: "Program listing",
      audienceTag: "Taught in Hebrew",
      audience: "Taught in Hebrew. Co-ed; post-high-school, pre-army year; pluralistic - open to all levels of religious observance",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/dror-mechina"],
      _hl: ["Pre-army mechina · Yad Mordechai and Sderot", "Hebrew-language program", "8,000 NIS tuition for 2025-26 + registration fee"],
    },
    {
      id: "haemek",
      name: "HaEmek Mechina",
      short: "HA",
      operator: "HaEmek Mechina",
      orientation: "pluralistic",
      gender: "coed",
      cities: ["kibbutz", "north"],
      base: "Kibbutz Kfar Ruppin, Beit Shean Valley",
      length: "September-June (10 months)",
      semesterOption: false,
      endDate: null,
      costUSD: 16000,
      costText: "$16,000 for the 10-month September-June program",
      credit: null,
      israeliPeers: "integrated",
      focus: ["army-prep", "leadership"],
      blurb: "Co-ed; post-high-school, pre-army year; pluralistic - open to all levels of religious observance. Housing: Residential - Kibbutz Kfar Ruppin. Hebrew-language program; international students join via the JCM Yachad gap-year framework (English-language support and ulpan).",
      website: "https://www.israelcentralstation.com/program/haemek-mechina",
      websiteLabel: "Program listing",
      audienceTag: "Taught in Hebrew",
      audience: "Taught in Hebrew. Co-ed; post-high-school, pre-army year; pluralistic - open to all levels of religious observance",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/haemek-mechina"],
      _hl: ["Pre-army mechina · Kibbutz Kfar Ruppin, Beit…", "Hebrew-language program", "$16,000 for the 10-month September-June program"],
    },
    {
      id: "arava",
      name: "Arava Mechina",
      short: "AR2",
      operator: "Arava Mechina",
      orientation: "pluralistic",
      gender: "coed",
      cities: ["central"],
      base: "Central Arava: Hatzeva, Paran, Tzofar and Ein Yahav",
      length: "September-June (10 months)",
      semesterOption: false,
      endDate: null,
      costUSD: 17000,
      costText: "$17,000 or equivalent in NIS. Confirm the current intake year with the program.",
      credit: null,
      israeliPeers: "integrated",
      focus: ["army-prep", "leadership"],
      blurb: "Co-ed; post-high-school, pre-army year; pluralistic - open to all levels of religious observance. Housing: Residential - 4 Arava campuses (Hatzeva, Paran, Zofar, Ein Yahav). Hebrew-language program; international students join via the JCM Yachad gap-year framework (English-language support and ulpan).",
      website: "https://www.israelcentralstation.com/program/arava-mechina",
      websiteLabel: "Program listing",
      audienceTag: "Taught in Hebrew",
      audience: "Taught in Hebrew. Co-ed; post-high-school, pre-army year; pluralistic - open to all levels of religious observance",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/arava-mechina"],
      _hl: ["Pre-army mechina · Central Arava: Hatzeva…", "Hebrew-language program", "$17,000 or equivalent in NIS. Confirm the…"],
    },
    {
      id: "haviva-reik",
      name: "Haviva Reik Mechina",
      short: "HR2",
      operator: "Haviva Reik Mechina",
      orientation: "pluralistic",
      gender: "coed",
      cities: ["north"],
      base: "Givat Haviva",
      length: "September-June (10 months)",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "$16,000 tuition.",
      credit: null,
      israeliPeers: "integrated",
      focus: ["army-prep", "leadership"],
      blurb: "Co-ed; post-high-school, pre-army year; pluralistic - open to all levels of religious observance. Housing: Residential - Givat Haviva. Hebrew-language program; international students join via the JCM Yachad gap-year framework (English-language support and ulpan).",
      website: "https://www.israelcentralstation.com/program/haviva-reik-mechina",
      websiteLabel: "Program listing",
      audienceTag: "Taught in Hebrew",
      audience: "Taught in Hebrew. Co-ed; post-high-school, pre-army year; pluralistic - open to all levels of religious observance",
      app: unknownApp({"deadlines": [{"label": "Application deadline", "date": "2027-07-01", "type": "regular", "note": "Published deadline (Israel Central Station deadline list)."}], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/haviva-reik-mechina"],
      _hl: ["Pre-army mechina · Givat Haviva", "Hebrew-language program", "$16,000 tuition."],
    },
    {
      id: "melach-haaretz",
      name: "Melach HaAretz Mechina",
      short: "MH2",
      operator: "Melach HaAretz Mechina",
      orientation: "pluralistic",
      gender: "coed",
      cities: ["kibbutz", "central"],
      base: "Dead Sea region: Kibbutz Ein Gedi (women) and Kibbutz Mitzpe Shalem (men)",
      length: "September-June (10 months)",
      semesterOption: false,
      endDate: null,
      costUSD: 18500,
      costText: "$18,500 tuition. Intake year not stated.",
      credit: null,
      israeliPeers: "integrated",
      focus: ["army-prep", "leadership"],
      blurb: "Co-ed; post-high-school, pre-army year; pluralistic - open to all levels of religious observance. Housing: Residential - Kibbutz Ein Gedi (women) and Kibbutz Mitzpe Shalem (men). Hebrew-language program; international students join via the JCM Yachad gap-year framework (English-language support and ulpan).",
      website: "https://www.israelcentralstation.com/program/melach-haaretz-mechina",
      websiteLabel: "Program listing",
      audienceTag: "Taught in Hebrew",
      audience: "Taught in Hebrew. Co-ed; post-high-school, pre-army year; pluralistic - open to all levels of religious observance",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/melach-haaretz-mechina"],
      _hl: ["Pre-army mechina · Dead Sea region: Kibbutz Ein…", "Hebrew-language program", "$18,500 tuition"],
    },
    {
      id: "tavor",
      name: "Tavor Mechina",
      short: "TA",
      operator: "Tavor Mechina",
      orientation: "pluralistic",
      gender: "coed",
      cities: ["north"],
      base: "Nof HaGalil, Ramat HaShofet and Kiryat Shmona",
      length: "September-June (10 months)",
      semesterOption: false,
      endDate: null,
      costUSD: 20000,
      costText: "$20,000 tuition. Intake year not stated.",
      credit: null,
      israeliPeers: "integrated",
      focus: ["army-prep", "leadership"],
      blurb: "Co-ed; post-high-school, pre-army year; pluralistic - open to all levels of religious observance. Housing: Residential - 3 northern campuses (Nof HaGalil, Ramat HaShofet, Kiryat Shmona). Hebrew-language program; international students join via the JCM Yachad gap-year framework (English-language support and ulpan).",
      website: "https://www.israelcentralstation.com/program/tavor-mechina",
      websiteLabel: "Program listing",
      audienceTag: "Taught in Hebrew",
      audience: "Taught in Hebrew. Co-ed; post-high-school, pre-army year; pluralistic - open to all levels of religious observance",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/tavor-mechina"],
      _hl: ["Pre-army mechina · Nof HaGalil, Ramat HaShofet…", "Hebrew-language program", "$20,000 tuition"],
    },
    {
      id: "ziv-sherut",
      name: "Ziv Diaspora Sherut Leumi",
      short: "ZIV",
      operator: "Ziv Diaspora Sherut Leumi",
      orientation: "orthodox",
      gender: "women",
      cities: ["central"],
      base: "Placements across Israel; group apartments arranged by the program",
      length: "12 months; 40 hours per week",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "Current programme fees are not confirmed. Israeli Volunteer Association apartments are free; Nefesh B'Nefesh and HaBayit housing involve payment. Food and personal items are not included; some placements subsidise meals. A monthly living stipend is provided.…",
      credit: null,
      israeliPeers: "integrated",
      focus: ["volunteering"],
      blurb: "Jewish young women from the Diaspora who have completed high school; programme acceptance and required official approvals must be obtained before service begins. Housing: Furnished shared apartments with other volunteers; arrangements take religious needs into account. Israeli Volunteer Association apartments are free of charge; Nefesh B'Nefesh housing and HaBayit in Kiryat Moshe involve payment. Temporary…",
      website: "https://www.israelcentralstation.com/program/ziv-diaspora-sherut-leumi",
      websiteLabel: "Program listing",
      audienceTag: "National service for women",
      audience: "National service for women. Jewish young women from the Diaspora who have completed high school; programme acceptance and required official approvals must be obtained before service begins",
      app: unknownApp({"deadlines": [{"label": "Admissions", "date": null, "type": "other", "note": "Start by contacting the programme coordinator for an initial Zoom interview. The team then explains the next application steps. Current intake dates and deadline are not confirmed."}], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/ziv-diaspora-sherut-leumi"],
      _hl: ["Service year · Placements across Israel", "Hebrew level varies", "Current programme fees are not confirmed"],
    },
    {
      id: "hashomer-shnat",
      name: "Hashomer Hatzair Shnat Hachshara",
      short: "HHS",
      operator: "Hashomer Hatzair Shnat Hachshara",
      orientation: "secular",
      gender: "coed",
      cities: ["central"],
      base: "Movement bases across Israel",
      length: "Year (confirm dates with the program)",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "Not published",
      credit: null,
      israeliPeers: "none",
      focus: [],
      blurb: "Shomrim/ot - members of the Hashomer Hatzair youth movement; movement gap year focused on the movement's ideology. Language: English.",
      website: "https://www.israelcentralstation.com/program/hashomer-hatzair-shnat-hachshara",
      websiteLabel: "Program listing",
      audienceTag: "Hashomer Hatzair members",
      audience: "Hashomer Hatzair members. Shomrim/ot - members of the Hashomer Hatzair youth movement; movement gap year focused on the movement's ideology",
      app: unknownApp({"deadlines": [], "rolling": null}),
      sources: ["https://www.israelcentralstation.com/program/hashomer-hatzair-shnat-hachshara"],
      _hl: ["Movement year · Movement bases across Israel", "English"],
    },
    {
      id: "aish-gesher",
      name: "Aish Gesher",
      short: "AG",
      operator: "Aish Gesher",
      orientation: "orthodox",
      gender: "men",
      cities: ["jerusalem"],
      base: "Old City, Jerusalem",
      length: "Year (confirm dates with the program)",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "Not published",
      credit: true,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Aish HaTorah's full-year post-high-school yeshiva, listed by Yeshiva University's S. Daniel Abraham Israel Program. Separate from Aish's flexible-start program.",
      website: "https://aishgesher.com/",
      app: unknownApp(),
      sources: ["https://aishgesher.com/", "https://yu.edu/node/17455"],
      _hl: ["Aish HaTorah's post-high-school yeshiva", "Old City, Jerusalem", "YU Israel Program school"],
    },
    {
      id: "aish-gesher-women",
      name: "Aish Gesher for Women (EFG)",
      short: "AGW",
      operator: "Aish Gesher for Women (EFG)",
      orientation: "orthodox",
      gender: "women",
      cities: ["jerusalem"],
      base: "Jerusalem",
      length: "Year (confirm dates with the program)",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "Not published",
      credit: true,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Aish's program for post-high-school women: Torah learning, leadership and personal growth. Listed by Yeshiva University's S. Daniel Abraham Israel Program.",
      website: "https://aishgesherwomen.com/",
      app: unknownApp(),
      sources: ["https://aishgesherwomen.com/", "https://yu.edu/node/17454", "https://www.israelnextyear.org/israel-programs/aish-gesher-for-women"],
      _hl: ["Aish's program for post-high-school women", "Learning, leadership and growth", "YU Israel Program school"],
    },
    {
      id: "mevaseret-zion",
      name: "Yeshivat Shaarei Mevaseret Zion",
      short: "YSMZ",
      operator: "Yeshivat Shaarei Mevaseret Zion",
      orientation: "orthodox",
      gender: "men",
      cities: ["jerusalem"],
      base: "Mevaseret Zion, outside Jerusalem",
      length: "Year (confirm dates with the program)",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "Not published",
      credit: true,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Yeshiva for committed, growth-oriented students, with Gemara shiurim at every level from advanced analytical to skills-based, plus Mussar, Chassidus, Tanach and Halacha. Large campus with a gym and courts.",
      website: "https://www.ysmz.org/",
      app: unknownApp(),
      sources: ["https://www.ysmz.org/", "https://yu.edu/node/17455", "https://www.israelnextyear.org/israel-programs/mevaseret"],
      _hl: ["Gemara shiurim at every level", "Campus in Mevaseret Zion, near Jerusalem", "YU Israel Program school"],
    },
    {
      id: "moreshet-yerushalayim",
      name: "Yeshivat Moreshet Yerushalayim",
      short: "MY2",
      operator: "Yeshivat Moreshet Yerushalayim",
      orientation: "orthodox",
      gender: "men",
      cities: ["jerusalem"],
      base: "Jerusalem",
      length: "Year (confirm dates with the program)",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "Not published",
      credit: true,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "A Sephardic post-high-school yeshiva in Jerusalem, listed by Yeshiva University's S. Daniel Abraham Israel Program.",
      website: "https://www.moreshetyerushalayim.com/",
      audienceTag: "Sephardic",
      app: unknownApp(),
      sources: ["https://www.moreshetyerushalayim.com/", "https://yu.edu/node/17455"],
      _hl: ["Sephardic post-high-school yeshiva", "Jerusalem", "YU Israel Program school"],
    },
    {
      id: "midreshet-ora",
      name: "Midreshet Ora",
      short: "ORA",
      operator: "Midreshet Ora",
      orientation: "orthodox",
      gender: "women",
      cities: ["jerusalem"],
      base: "Mesilat Yesharim 26, Jerusalem",
      length: "Year (confirm dates with the program)",
      semesterOption: false,
      endDate: null,
      costUSD: null,
      costText: "Not published",
      credit: true,
      israeliPeers: "none",
      focus: ["text-study"],
      blurb: "Women's midrasha in central Jerusalem, listed on Israel Next Year (Mizrachi's directory of Israel programs).",
      website: "https://www.midreshetora.com/",
      app: unknownApp(),
      sources: ["https://www.midreshetora.com/", "https://www.israelnextyear.org/israel-programs/midreshet-ora"],
      _hl: ["Women's midrasha in central Jerusalem", "Listed on Israel Next Year", "Confirm details with the program"],
    }
  );
  Object.assign(TYPES, {"netiv-aryeh": "yeshiva", "shaalvim": "yeshiva", "lev-hatorah": "yeshiva", "eretz-hatzvi": "yeshiva", "reishit": "yeshiva", "torat-shraga": "yeshiva", "yishrei-lev": "yeshiva", "aish-hatorah": "yeshiva", "shapells": "yeshiva", "derech-institute": "yeshiva", "tiferet-tj": "yeshiva", "mayanot": "yeshiva", "machon-meir": "yeshiva", "mercaz-hatorah": "yeshiva", "mitzpe-yericho": "yeshiva", "birkat-moshe": "yeshiva", "ohr-yerushalayim": "yeshiva", "toras-moshe": "yeshiva", "lev-aryeh": "yeshiva", "bircas-hatorah": "yeshiva", "ateret-yerushalayim": "yeshiva", "ohr-david": "yeshiva", "heichal-yerushalayim": "yeshiva", "darchei-yonatan": "yeshiva", "diaspora-yeshiva": "yeshiva", "dvar-yerushalayim": "yeshiva", "ohr-avraham": "yeshiva", "lev-aharon": "yeshiva", "mikdash-melech": "yeshiva", "darkaynu-men": "yeshiva", "kesher-gevuras-yitzchok": "yeshiva", "bais-dovid": "yeshiva", "tiferes-chaim": "yeshiva", "midrash-shmuel": "yeshiva", "zeev-hatorah": "yeshiva", "matisyahu": "yeshiva", "nesiv-hatorah": "yeshiva", "torah-ore": "yeshiva", "nesivos-ahron": "yeshiva", "aderes-hatorah": "yeshiva", "bais-yisrael": "yeshiva", "imrei-binah": "yeshiva", "shaar-hachaim": "yeshiva", "chosein-yehoshua": "yeshiva", "toras-simcha": "yeshiva", "toras-chaim": "yeshiva", "mmy": "seminary", "moriah": "seminary", "harova": "seminary", "machon-maayan": "seminary", "midreshet-amit": "seminary", "tehillah": "seminary", "shaalvim-women": "seminary", "tiferet-center": "seminary", "midreshet-lev": "seminary", "torat-chessed": "seminary", "amudim": "seminary", "bnot-torah": "seminary", "eshel": "seminary", "tomer-devorah": "seminary", "darchei-binah": "seminary", "drisha": "seminary", "baer-miriam": "seminary", "maayanot": "seminary", "machon-alte": "seminary", "shoshanat-yerushalayim": "seminary", "meorot": "seminary", "yeud": "seminary", "pninim": "seminary", "ki-tov": "seminary", "ateres-bnos": "seminary", "binas-bais-yaakov": "seminary", "havineini": "seminary", "levavi": "seminary", "bais-yaakov-seminar": "seminary", "mesores-rochel": "seminary", "bnos-sarah": "seminary", "darkaynu-women": "seminary", "aardvark-atid": "gap", "tlalim": "gap", "kulanu": "gap", "shvilim": "gap", "galil": "mechina", "galil-plus": "gap", "kibbutz-ulpan": "gap", "limmud": "gap", "ohrsom": "gap", "ruach-hanegev": "mechina", "amichai": "mechina", "keshet-yehuda": "mechina", "rabin": "mechina", "hannaton": "mechina", "beeri": "mechina", "five-fingers": "mechina", "lachish": "mechina", "beit-yisrael-mechina": "mechina", "meitzar": "mechina", "telem-jaffa": "mechina", "aderet": "mechina", "rakia": "mechina", "nachshon": "mechina", "dror": "mechina", "haemek": "mechina", "arava": "mechina", "haviva-reik": "mechina", "melach-haaretz": "mechina", "tavor": "mechina", "ziv-sherut": "service", "hashomer-shnat": "movement", "aish-gesher": "yeshiva", "aish-gesher-women": "seminary", "mevaseret-zion": "yeshiva", "moreshet-yerushalayim": "yeshiva", "midreshet-ora": "seminary"});
  Object.assign(PROFILES, {
    "netiv-aryeh": prof(YESHIVA, "text"),
    "shaalvim": prof(YESHIVA, "text"),
    "lev-hatorah": prof(YESHIVA, "text"),
    "eretz-hatzvi": prof(YESHIVA, "text"),
    "reishit": prof(YESHIVA, "text"),
    "torat-shraga": prof(YESHIVA, "text"),
    "yishrei-lev": prof(YESHIVA, "text"),
    "aish-hatorah": prof(YESHIVA, "text"),
    "shapells": prof(YESHIVA, "text"),
    "derech-institute": prof(YESHIVA, "text"),
    "tiferet-tj": prof(YESHIVA, "text"),
    "mayanot": prof(YESHIVA, "text"),
    "machon-meir": prof(YESHIVA, "text"),
    "mercaz-hatorah": prof(YESHIVA, "text"),
    "mitzpe-yericho": prof(YESHIVA, "text"),
    "birkat-moshe": prof(YESHIVA, "text"),
    "ohr-yerushalayim": prof(YESHIVA, "text"),
    "toras-moshe": prof(YESHIVA, "text"),
    "lev-aryeh": prof(YESHIVA, "text"),
    "bircas-hatorah": prof(YESHIVA, "text"),
    "ateret-yerushalayim": prof(YESHIVA, "text"),
    "ohr-david": prof(YESHIVA, "text"),
    "heichal-yerushalayim": prof(YESHIVA, "text"),
    "darchei-yonatan": prof(YESHIVA, "text"),
    "diaspora-yeshiva": prof(YESHIVA, "text"),
    "dvar-yerushalayim": prof(YESHIVA, "text"),
    "ohr-avraham": prof(YESHIVA, "text"),
    "lev-aharon": prof(YESHIVA, "text"),
    "mikdash-melech": prof(YESHIVA, "text"),
    "darkaynu-men": prof(YESHIVA, "text"),
    "kesher-gevuras-yitzchok": prof(YESHIVA, "text"),
    "bais-dovid": prof(YESHIVA, "text"),
    "tiferes-chaim": prof(YESHIVA, "text"),
    "midrash-shmuel": prof(YESHIVA, "text"),
    "zeev-hatorah": prof(YESHIVA, "text"),
    "matisyahu": prof(YESHIVA, "text"),
    "nesiv-hatorah": prof(YESHIVA, "text"),
    "torah-ore": prof(YESHIVA, "text"),
    "nesivos-ahron": prof(YESHIVA, "text"),
    "aderes-hatorah": prof(YESHIVA, "text"),
    "bais-yisrael": prof(YESHIVA, "text"),
    "imrei-binah": prof(YESHIVA, "text"),
    "shaar-hachaim": prof(YESHIVA, "text"),
    "chosein-yehoshua": prof(YESHIVA, "text"),
    "toras-simcha": prof(YESHIVA, "text"),
    "toras-chaim": prof(YESHIVA, "text"),
    "mmy": prof(SEMINARY, "text"),
    "moriah": prof(SEMINARY, "text"),
    "harova": prof(SEMINARY, "text"),
    "machon-maayan": prof(SEMINARY, "text"),
    "midreshet-amit": prof(SEMINARY, "text"),
    "tehillah": prof(SEMINARY, "text"),
    "shaalvim-women": prof(SEMINARY, "text"),
    "tiferet-center": prof(SEMINARY, "text"),
    "midreshet-lev": prof(SEMINARY, "text"),
    "torat-chessed": prof(SEMINARY, "text"),
    "amudim": prof(SEMINARY, "text"),
    "bnot-torah": prof(SEMINARY, "text"),
    "eshel": prof(SEMINARY, "text"),
    "tomer-devorah": prof(SEMINARY, "text"),
    "darchei-binah": prof(SEMINARY, "text"),
    "drisha": prof(SEMINARY, "text"),
    "baer-miriam": prof(SEMINARY, "text"),
    "maayanot": prof(SEMINARY, "text"),
    "machon-alte": prof(SEMINARY, "text"),
    "shoshanat-yerushalayim": prof(SEMINARY, "text"),
    "meorot": prof(SEMINARY, "text"),
    "yeud": prof(SEMINARY, "text"),
    "pninim": prof(SEMINARY, "text"),
    "ki-tov": prof(SEMINARY, "text"),
    "ateres-bnos": prof(SEMINARY, "text"),
    "binas-bais-yaakov": prof(SEMINARY, "text"),
    "havineini": prof(SEMINARY, "text"),
    "levavi": prof(SEMINARY, "text"),
    "bais-yaakov-seminar": prof(SEMINARY, "text"),
    "mesores-rochel": prof(SEMINARY, "text"),
    "bnos-sarah": prof(SEMINARY, "text"),
    "darkaynu-women": prof(SEMINARY, "text"),
    "keshet-yehuda": prof("2e 3e 3p 1e 4p 2e 5p 3p 4e 5p 4p 1e", "light"),
    "rabin": prof("2e 3e 3p 1e 4p 2e 5p 3p 4e 5p 4p 1e", "light"),
    "hannaton": prof("2e 3e 3p 1e 4p 2e 5p 3p 4e 5p 4p 1e", "light"),
    "beeri": prof("2e 3e 3p 1e 4p 2e 5p 3p 4e 5p 4p 1e", "light"),
    "five-fingers": prof("2e 3e 3p 1e 4p 2e 5p 3p 4e 5p 4p 1e", "light"),
    "lachish": prof("2e 3e 3p 1e 4p 2e 5p 3p 4e 5p 4p 1e", "light"),
    "beit-yisrael-mechina": prof("2e 3e 3p 1e 4p 2e 5p 3p 4e 5p 4p 1e", "light"),
    "meitzar": prof("2e 3e 3p 1e 4p 2e 5p 3p 4e 5p 4p 1e", "light"),
    "telem-jaffa": prof("2e 3e 3p 1e 4p 2e 5p 3p 4e 5p 4p 1e", "light"),
    "aderet": prof("2e 3e 3p 1e 4p 2e 5p 3p 4e 5p 4p 1e", "light"),
    "rakia": prof("2e 3e 3p 1e 4p 2e 5p 3p 4e 5p 4p 1e", "light"),
    "nachshon": prof("2e 3e 3p 1e 4p 2e 5p 3p 4e 5p 4p 1e", "light"),
    "dror": prof("2e 3e 3p 1e 4p 2e 5p 3p 4e 5p 4p 1e", "light"),
    "haemek": prof("2e 3e 3p 1e 4p 2e 5p 3p 4e 5p 4p 1e", "light"),
    "arava": prof("2e 3e 3p 1e 4p 2e 5p 3p 4e 5p 4p 1e", "light"),
    "haviva-reik": prof("2e 3e 3p 1e 4p 2e 5p 3p 4e 5p 4p 1e", "light"),
    "melach-haaretz": prof("2e 3e 3p 1e 4p 2e 5p 3p 4e 5p 4p 1e", "light"),
    "tavor": prof("2e 3e 3p 1e 4p 2e 5p 3p 4e 5p 4p 1e", "light"),
    "aish-gesher": prof(YESHIVA, "text"),
    "aish-gesher-women": prof(SEMINARY, "text"),
    "mevaseret-zion": prof(YESHIVA, "text"),
    "moreshet-yerushalayim": prof(YESHIVA, "text"),
    "midreshet-ora": prof(SEMINARY, "text")
  });

  // Photos from each program's own website (checked by eye: real photos, not logos), added 2026-11-26.
  Object.assign(PHOTOS, {
    "tiferet-tj": "https://www.yeshivatiferet.com/uploads/1/1/9/2/119243265/editor/nac-2694.jpg?1716979855",
    "mayanot": "https://mayanot.edu/wp-content/uploads/2019/01/Maynot_home1.jpg",
    "machon-meir": "https://machonmeir.net/wp-content/uploads/2020/12/maxresdefault-1.jpg",
    "mmy": "https://mevaseret.org/wp-content/uploads/2020/03/Tiyulim.jpg",
    "harova": "https://www.harova.org/media/zbohfg32/dsc_1078.jpg",
    "machon-maayan": "https://machonmaayan.org/wp-content/uploads/bb-plugin/cache/home_03-landscape-3bbedfcb8bdd63805e5c9f54d3aaef41-5f60f34a43f46.jpg",
    "amudim": "https://images.squarespace-cdn.com/content/v1/576c2a7de4fcb5bcdb38afbd/1730966118102-EGA6QZUY8CTM4YS9Z6RX/Copy+of+Banner.jpg",
    "tomer-devorah": "https://www.tomerdevorah.net/wp-content/uploads/2017/11/home_campus-stairs-new.jpg",
    "moreshet-yerushalayim": "https://www.moreshetyerushalayim.com/media/rd/share.jpg",
    "torat-shraga": "https://toratshraga.com/wp-content/uploads/2025/12/Hero-slider-mb3.png",
    "shapells": "https://images.squarespace-cdn.com/content/v1/6a26e3055159b035dec216ba/1780933382813-FZRYQK8QE0O17T9KGSBM/Jordan+and+Josh+chavrusa.jpeg",
    "mitzpe-yericho": "https://ymy.org.il/wp-content/uploads/2024/11/IMG_5109-0.2-1024x819.jpg",
  });
  // More photos and official websites found 2026-11-26 (each photo checked by eye; each site's page title checked).
  Object.assign(PHOTOS, {
    "rakia": "https://rakia.org.il/wp-content/uploads/2022/09/rakia001.jpg",
    "aish-gesher": "https://i0.wp.com/efgmen.aish.com/wp-content/uploads/2025/07/Sept-8-GSB-RY-vaad-18-scaled.jpg?fit=2560%2C1707&ssl=1",
    "darkaynu-men": "https://darkaynu.org.il/wp-content/uploads/2019/12/chessed_pantry_packers_2-e1577383723158.jpg",
    "zeev-hatorah": "https://zeevhatorah.org/img/A7403751-min.jpg",
    "midreshet-lev": "https://midreshetlev.org/wp-content/uploads/2026/10/DSC05806-683x1024.jpg",
    "torat-chessed": "https://toratchessed.com/wp-content/uploads/2020/12/tiyul_israel.jpg",
    "drisha": "https://yeshivat.drisha.org/wp-content/uploads/2026/05/18.webp",
    "baer-miriam": "https://static.wixstatic.com/media/65eb4d_9c00a3d0fd654280a0c49e07fef866af~mv2.jpg/v1/fill/w_953,h_544,al_c,q_85,usm_0.66_1.00_0.01,enc_avif,quality_auto/65eb4d_9c00a3d0fd654280a0c49e07fef866af~mv2.jpg",
    "meorot": "https://gomeorot.com/wp-content/uploads/2021/06/meorot-villa-1024x834.jpg",
    "eretz-hatzvi": "https://eretzhatzvi.org/wp-content/uploads/2024/08/Serious-Torah.jpg",
    "reishit": "https://static.wixstatic.com/media/dc6ab4_25dd92cbc21f4747925648f147aea8fd~mv2.jpg/v1/fill/w_1882,h_831,al_t,q_85,usm_0.66_1.00_0.01,enc_avif,quality_auto/dc6ab4_25dd92cbc21f4747925648f147aea8fd~mv2.jpg",
    "derech-institute": "https://derechyeshiva.org/wp-content/uploads/2024/04/Derech-Learning-Hero.webp",
    "aardvark-atid": "https://aardvarkisrael-media.nyc3.digitaloceanspaces.com/atid-what-defines-israel-1st-week-1024x768.jpg",
    "midreshet-amit": "https://static.wixstatic.com/media/10a9d7_3ff2f3b867594c2f9208a14846dc98ec~mv2.jpg/v1/fill/w_1905,h_802,al_b,q_85,usm_0.66_1.00_0.01,enc_avif,quality_auto/10a9d7_3ff2f3b867594c2f9208a14846dc98ec~mv2.jpg",
    "tiferet-center": "https://www.tiferetcenter.com/wp-content/uploads/2023/09/Learning-on-Homepage-5.jpg",
    "galil": "https://gap-year-israel.org/wp-content/uploads/2025/06/what-is-galil.webp",
    "galil-plus": "https://gap-year-israel.org/wp-content/uploads/2025/06/our-mechina.jpg",
    "limmud": "https://static.wixstatic.com/media/387b52_252b92da0281422184ad88b5851b613b~mv2.jpg/v1/fill/w_1077,h_631,al_c,q_85,enc_avif,quality_auto/387b52_252b92da0281422184ad88b5851b613b~mv2.jpg",
    "ohrsom": "https://ohrsomstudent.com/assets/gapyear-1600-Co3Zn_3H.webp",
    "hannaton": "https://echannaton.org/wp-content/uploads/m4.jpg",
    "ohr-yerushalayim": "https://static.wixstatic.com/media/3c3d01_582331d1159348d18bacb3934c61ba1c~mv2.jpeg/v1/crop/x_238,y_0,w_1571,h_1536/fill/w_489,h_478,al_c,q_80,usm_0.66_1.00_0.01,enc_avif,quality_auto/PHOTO-2023-12-07-18-17-59.jpeg",
    "lev-aryeh": "https://levaryeh.com/wp-content/uploads/2014/05/Lev-Aryeh-Collage.jpg",
    "bircas-hatorah": "https://www.bircas.org/wp-content/uploads/2026/11/bochurim-card-640x427.jpg",
    "ohr-david": "https://www.ohrdavid.org/wp-content/uploads/2026/11/d27a7b2d-f57b-4b57-9947-4ffb801e553e-1024x682.jpeg",
  });
  const OFFICIAL = {
    "meitzar": "https://www.meitzar.org.il/home",
    "telem-jaffa": "https://www.hamechina.org.il/",
    "aderet": "https://www.mehinataderet.com/en",
    "rakia": "https://rakia.org.il/en/",
    "nachshon": "https://m-nachshon.org/en/",
    "haviva-reik": "https://maharyear.wixsite.com/mechina",
    "melach-haaretz": "https://melach.org.il/",
    "darkaynu-men": "https://darkaynu.org.il/yeshivat-darkaynu/",
    "zeev-hatorah": "https://zeevhatorah.org/",
    "matisyahu": "https://yeshivasmatisyahu.org/",
    "nesiv-hatorah": "https://www.nesivhatorah.com/",
    "torah-ore": "https://torahore.org/",
    "shoshanat-yerushalayim": "https://www.msy.org.il/",
    "meorot": "https://gomeorot.com/",
    "yeud": "https://new-midreshet-yeud.wixsite.com/yeud/",
    "derech-institute": "https://derechyeshiva.org/",
    "pninim": "https://pninimseminary.com/",
    "ki-tov": "https://kitovseminary.com/",
    "bnos-sarah": "https://nevey.org/bnossarah/",
    "darkaynu-women": "https://darkaynu.org.il/midreshet-darkaynu/",
    "aardvark-atid": "https://aardvarkisrael.com/atid/",
    "aderes-hatorah": "https://www.adereshatorah.com/",
    "imrei-binah": "https://www.imreibinah.com/",
    "chosein-yehoshua": "https://www.ycyil.com/",
    "toras-simcha": "https://torassimcha.org/",
    "toras-chaim": "https://www.ytchaim.com/",
    "shvilim": "https://www.shvilim-gap-year.com/",
    "galil": "https://gap-year-israel.org/",
    "galil-plus": "https://gap-year-israel.org/year/",
    "limmud": "https://www.worldbneiakiva.org/limmud",
    "ohrsom": "https://ohrsomstudent.com/gap-year",
    "ruach-hanegev": "https://www.ruachhanegev.org/gap-year",
    "amichai": "https://www.ami-chai.co.il/",
    "keshet-yehuda": "https://www.keshetyehuda.org/",
    "hannaton": "https://echannaton.org/en/programs/mechina-gap-year/",
    "beeri": "https://mechinat-beeri.com/",
    "lachish": "https://mlachish.org/",
    "beit-yisrael-mechina": "https://reut.org.il/mehina/",
    "ohr-yerushalayim": "https://www.ohryerushalayim.com/",
    "lev-aryeh": "https://levaryeh.com/",
    "bircas-hatorah": "https://www.bircas.org/",
    "ohr-david": "https://www.ohrdavid.org/",
    "heichal-yerushalayim": "https://heichalyerushalayim.com/",
    "darchei-yonatan": "https://www.darcheiyonatan.org/",
    "diaspora-yeshiva": "https://diasporayeshiva.com/",
  };
  programs.forEach(function (p) {
    const w = OFFICIAL[p.id];
    if (!w) return;
    p.website = w;
    delete p.websiteLabel;
    if (p.sources.indexOf(w) < 0) p.sources.push(w);
  });
  // Logos from each program's own website (checked by eye on the card background). A logo is shown in place
  // of the photo; the photo is kept as sitePhoto. The second batch (68, added 2026-11-27) came from each
  // site's own logo image; programs listed only on Israel Central Station or Masa have none here.
  // Third batch (2026-11-27): the World Bnei Akiva emblem for its own programs, and white logos, which end
  // in "#dark" so they sit on a dark panel (styles.css; the fragment never reaches the server).
  const LOGOS = {
    "migdal-oz": "https://skamigdaloz.org/wp-content/uploads/2020/12/\u05dc\u05d5\u05d2\u05d5-\u05d2\u05e8\u05e4\u05d9\u05e7\u05d4-\u05e6\u05d1\u05e2\u05d5\u05e0\u05d9.png",
    "netiv-aryeh": "https://yna.edu/Assets/img/logo.png?version=3",
    "shaalvim": "https://yeshivatshaalvim.org/wp-content/uploads/2026/01/YeshivatShaalvim-color-logo.png",
    "yishrei-lev": "https://yishrei.org/wp-content/uploads/2022/04/circle-e1533588431343-1.png",
    "heichal-yerushalayim": "https://img1.wsimg.com/isteam/ip/6b5f0b6c-730f-4d11-a2a6-921b531e2210/logo%20final-Photoroom.png/:/rs=h:164,cg:true,m/qt=q:95",
    "darchei-yonatan": "https://static.wixstatic.com/media/8212ba_f3fd5935fbd54cd698c6de6989ae8642~mv2.png/v1/fill/w_188,h_80,al_c,q_85,usm_0.66_1.00_0.01,enc_avif,quality_auto/Yeshivat%20Darchei%20Yonatan%20logo.png",
    "diaspora-yeshiva": "https://diasporayeshiva.com/wp-content/uploads/2022/05/newfavicon2-180x180.jpg",
    "matisyahu": "https://images.squarespace-cdn.com/content/v1/63722ecfd191dc48d9626e64/f401028a-d59f-43e5-bbe4-74dabb41ddc9/DB61016D-D436-4008-A164-D952B64B67E5+1+%28Traced%29.png?format=1500w",
    "aderes-hatorah": "https://www.adereshatorah.com/images/logo.jpg",
    "imrei-binah": "https://static.wixstatic.com/media/e1205b_bfe741f056684640b40b30095fcbbdb3~mv2.webp/v1/fill/w_293,h_160,al_c,q_80,usm_0.66_1.00_0.01,enc_avif,quality_auto/imreilogo.webp",
    "chosein-yehoshua": "https://yeshivascy.org/_image?href=%2F_emdash%2Fapi%2Fmedia%2Ffile%2F01M5WM8T078FA30QSW34QAR0MD.png",
    "toras-simcha": "https://torassimcha.org/wp-content/uploads/2024/12/Yeshivas-Torah-Simcha-logo-1024x1024.png",
    "toras-chaim": "https://www.ytchaim.com/uploads/9/8/3/3/98331294/published/new-toras-chaim-vector-logo-2020-bronze.png?1649878642",
    "tehillah": "https://midreshettehillah.com/wp-content/uploads/2024/09/MT_Logo_No-Neve-GOLD-300x81-1.png",
    "shaalvim-women": "https://shaalvimforwomen.org/wp-content/uploads/2026/01/Shaalvim-for-Women-blue-cranberry.png",
    "darchei-binah": "https://darcheibinah.org/wp-content/uploads/2021/01/db1.png",
    "machon-alte": "https://machonalte.com/wp-content/uploads/2025/11/Group-514-1.png",
    "shoshanat-yerushalayim": "https://www.msy.org.il/images/dddhre-min.jpg",
    "pninim": "https://pninimseminary.com/wp-content/uploads/2026/10/pninim-logo.png",
    "ki-tov": "https://kitovseminary.com/assets/logo.png",
    "bnos-sarah": "https://nevey.org/wp-content/uploads/2022/08/nevesitelogo-2.png",
    "darkaynu-women": "https://darkaynu.org.il/wp-content/uploads/2019/10/logo.png",
    "shvilim": "https://www.shvilim-gap-year.com/wp-content/uploads/2024/11/shvilim-logo-300x238.jpg",
    "kibbutz-ulpan": "https://kibbutzulpan.org/wp-content/uploads/2021/06/cropped-kibbutz-ulpan-logo-small-circle-1.png",
    "amichai": "https://static.wixstatic.com/media/9bb2de_a8e86e06da3f4010a0abd5449c0f30e9%7Emv2.webp/v1/fill/w_180%2Ch_180%2Clg_1%2Cusm_0.66_1.00_0.01/9bb2de_a8e86e06da3f4010a0abd5449c0f30e9%7Emv2.webp",
    "keshet-yehuda": "https://www.keshetyehuda.org/wp-content/uploads/2020/03/logo-01-1024x196-1.png",
    "beeri": "https://mechinat-beeri.com/wp-content/uploads/2020/11/cropped-\u05dc\u05d5\u05d2\u05d5-\u05d7\u05d3\u05e9-\u05de\u05db\u05d9\u05e0\u05ea-\u05d1\u05d0\u05e8\u05d9-1-180x180.png",
    "beit-yisrael-mechina": "https://reut.org.il/wp-content/uploads/2022/01/logo-25-200x76.png",
    "telem-jaffa": "https://www.hamechina.org.il/assets/img/logo.png",
    "aderet": "https://static.wixstatic.com/media/abc277_9893d448746740e29f1f2c0196048f7d~mv2.png/v1/fill/w_303,h_159,al_c,q_85,usm_0.66_1.00_0.01,enc_avif,quality_auto/%D7%9C%D7%95%D7%92%D7%95%20%D7%95%D7%A7%D7%98%D7%95%D7%A8_page-0001_edited.png",
    "nachshon": "https://m-nachshon.org/wp-content/uploads/2024/08/logo-1.png",
    "melach-haaretz": "https://melach.org.il/wp-content/uploads/2019/12/Melach-logo-trans-300x125.png",
    "mevaseret-zion": "https://static.wixstatic.com/media/b877de_01b1495a71144169a1d0b9186edea99a%7Emv2.jpeg/v1/fit/w_2500,h_1330,al_c,q_90/b877de_01b1495a71144169a1d0b9186edea99a%7Emv2.jpeg",
    "midreshet-ora": "https://static.wixstatic.com/media/10a9d7_5ffdfa028fc74c889041a1487e0e3f22%7Emv2.jpg/v1/fit/w_2500,h_1330,al_c/10a9d7_5ffdfa028fc74c889041a1487e0e3f22%7Emv2.jpg",
    "year-course": "https://cdn.prod.website-files.com/5f6a6806cad13d77e6ac1bb3/660545902721fece98fa0351_logo%20big.png",
    "aardvark": "https://aardvarkisrael.com/wp-content/uploads/2015/09/aardvark-bxl-logo.png",
    "kivunim": "https://images.squarespace-cdn.com/content/v1/664b714f81d4b81c4c14f51f/01b5a702-d2f1-4d4d-8783-9985952764c3/KIVUNIM+Logo.png?format=1500w#dark",
    "hevruta": "https://www.hartman.org.il/wp-content/uploads/terms-images/program/final-logo-ENG_square.jpg",
    "kol-ami": "https://static.wixstatic.com/media/71579b_3c2faba2b6914a2d9b0342aa47469f53%7Emv2.png/v1/fill/w_180%2Ch_180%2Clg_1%2Cusm_0.66_1.00_0.01/71579b_3c2faba2b6914a2d9b0342aa47469f53%7Emv2.png",
    "habonim-workshop": "https://static.wixstatic.com/media/c88b76_bcfe28e9a81040c9b6827acc1e1acdb0.png/v1/fill/w_39,h_38,al_c,q_85,usm_0.66_1.00_0.01,enc_avif,quality_auto/semel%20(no%20hebrew%20-%20best%20version%20-%20no%20bac.png",
    "tau-eli": "https://international.tau.ac.il/sites/english.register.tau.ac.il/files/209X110Lowy-logo-for-website.png",
    "huji-first-year": "https://overseas.huji.ac.il/wp-content/uploads/2017/03/RISlongLogo-e1490280907695.jpg",
    "bar-ilan-xp": "https://israelxp.com/wp-content/uploads/2022/09/logo-2022.png",
    "torah-tech": "https://torahtech.co/apple-touch-icon.png",
    "arevim": "https://i0.wp.com/www.hholamit.org.il/wp-content/uploads/2022/08/logo-Arevim.webp?resize=150%2C150&ssl=1",
    "har-etzion": "https://www.haretzion.org/templates/yeshivatharetzionenglishtemplate/images/logo.jpg",
    "hakotel": "https://www.hakotel.org.il/wp-content/uploads/2020/02/\u05dc\u05d5\u05d2\u05d5_60-removebg-preview.png",
    "orayta": "https://www.orayta.org/images/template/Orayta_Logo_Transparent.png",
    "migdal-hatorah": "https://static.wixstatic.com/media/190ac2_338cd373c4f84ce7bbf6c663d98373ee~mv2.png/v1/crop/x_0,y_76,w_2000,h_2076/fill/w_128,h_133,al_c,q_85,usm_0.66_1.00_0.01,enc_avif,quality_auto/Artboard%202.png",
    "kby": "https://www.kby.org/images/logo-eng.png",
    "ashreinu": "https://ashreinu.org.il/wp-content/uploads/2024/12/ya-logo-vertical.png",
    "nishmat": "https://nishmat.co.il/wp-content/uploads/2026/05/\u05dc\u05d5\u05d2\u05d5-en-\u05e9\u05e7\u05d5\u05e3-e1780311232841-1024x720.png",
    "ein-hanetziv": "https://www.midrasha.co.il/wp-content/uploads/2024/01/Group-1183.png",
    "michlalah": "https://static.wixstatic.com/media/0e1622_bcbb2ff3fa8342aaba073c26b416daf2%7Emv2.png/v1/fill/w_180%2Ch_180%2Clg_1%2Cusm_0.66_1.00_0.01/0e1622_bcbb2ff3fa8342aaba073c26b416daf2%7Emv2.png",
    "lindenbaum": "https://www.midreshet-lindenbaum.org.il/wp-content/themes/lind/assets/images/logo.png",
    "ytva": "https://ytvaisrael.org/images/logos/ytva-logo.svg",
    "mtva": "https://mtvaisrael.org/images/logo.png",
    "tzofim-sherut": "https://static.wixstatic.com/media/274f62_41d511a120c84d349f98a54d213235c7~mv2.png/v1/fill/w_227,h_89,al_c,q_85,usm_0.66_1.00_0.01,enc_avif,quality_auto/TNALogo_edited_edited_edited.png",
    "garin-tzabar": "https://garintzabar.org/wp-content/uploads/2024/03/logo_garin_tzabar.svg",
    "shnat-betar": "https://betar.org.il/wp-content/uploads/2023/08/logo-100-anos-PNG-1.png",
    "hanoar-hatzioni": "https://i0.wp.com/www.hholamit.org.il/wp-content/uploads/2022/08/Nuevo-logo-Shnat--e1659603565827.webp?fit=1024%2C1024&ssl=1",
    "hdoz-shnat": "https://static.wixstatic.com/media/9cf1a3_d996cdc140234f15bf7ba5a08da14d98~mv2.png/v1/fill/w_66,h_66,al_c,q_85,usm_0.66_1.00_0.01,enc_avif,quality_auto/Semel%20circle.png",
    "eretz-hatzvi": "https://eretzhatzvi.org/wp-content/uploads/2024/08/Eretz-Logo.svg",
    "torat-shraga": "https://toratshraga.com/wp-content/uploads/2025/12/cropped-Favicon-180x180.png",
    "tiferet-tj": "https://www.yeshivatiferet.com/uploads/1/1/9/2/119243265/published/new-logo.jpg?1574320794",
    "mayanot": "https://mayanot.edu/wp-content/uploads/2021/02/Mayanot_new_logo_gold-05.png",
    "machon-meir": "https://machonmeir.net/wp-content/uploads/2023/02/cropped-91821054_1464854707018960_8465128438720626688_n-768x768-1.png",
    "mercaz-hatorah": "https://mercazhatorah.org/wp-content/uploads/2021/10/mercaz-logo.png",
    "mitzpe-yericho": "https://ymy.org.il/wp-content/uploads/2023/09/\u05dc\u05d5\u05d2\u05d5-\u05ea\u05d5\u05db\u05e0\u05d9\u05ea-\u05d0\u05de\u05e8\u05d9\u05e7\u05d0\u05d9\u05dd-yeshivat-mitzpe-yericho-2.png",
    "ohr-yerushalayim": "https://static.wixstatic.com/media/3c3d01_96e6a5359f984e6187af477a7e256c89%7Emv2.png/v1/fill/w_180%2Ch_180%2Clg_1%2Cusm_0.66_1.00_0.01/3c3d01_96e6a5359f984e6187af477a7e256c89%7Emv2.png",
    "bircas-hatorah": "https://www.bircas.org/wp-content/uploads/2020/03/blue-logo.jpg",
    "ohr-david": "https://www.ohrdavid.org/wp-content/uploads/2025/11/Logo_Long_Color_edited_edited_edited-1.avif",
    "darkaynu-men": "https://darkaynu.org.il/wp-content/uploads/2019/10/logo-1.png",
    "zeev-hatorah": "https://zeevhatorah.org/img/logo.jpg",
    "nesiv-hatorah": "https://user-images.strikinglycdn.com/res/hrscywv4p/image/upload/c_limit,fl_lossy,h_64,w_64,f_auto,q_auto/351405/torah_crown_ptgg76.png",
    "torah-ore": "https://torahore.org/wp-content/uploads/2021/11/cropped-Logo-New-hd-264x60.png",
    "mmy": "https://mevaseret.org/wp-content/uploads/2020/02/cropped-site-icon-180x180.jpeg",
    "harova": "https://www.harova.org/media/m0yi20vf/logo-rova.png?height=64",
    "machon-maayan": "https://machonmaayan.org/wp-content/uploads/2020/09/cropped-logo-500x500-1-180x180.png",
    "midreshet-amit": "https://static.wixstatic.com/media/10a9d7_6865d81b51ea46fbbb533a83ead8dc7b~mv2.webp/v1/fill/w_93,h_80,al_c,q_80,usm_0.66_1.00_0.01,enc_avif,quality_auto/logo.webp",
    "tiferet-center": "https://www.tiferetcenter.com/wp-content/uploads/2023/09/cropped-TiferetLogo-favicon-180x180.png",
    "midreshet-lev": "https://midreshetlev.org/wp-content/uploads/2025/10/Group-2222.png",
    "torat-chessed": "https://toratchessed.com/wp-content/uploads/2020/12/MTC-logo-350x100-1.png",
    "amudim": "https://images.squarespace-cdn.com/content/v1/576c2a7de4fcb5bcdb38afbd/65240e5d-36bd-4f13-957e-af58276fd8d1/Logo+Hi+Res.png?format=1500w",
    "bnot-torah": "https://bnottorah.com/wp-content/uploads/2017/09/cropped-Favicon-180x180.jpg",
    "eshel": "https://sephardicseminary.org/wp-content/uploads/2026/06/MidreshetEshel-Logo-2026.png",
    "drisha": "https://yeshivat.drisha.org/wp-content/uploads/2018/12/\u05dc\u05d5\u05d2\u05d5-\u05db\u05d7\u05d5\u05dc-\u05d7\u05d3\u05e9-\u05e9\u05d5\u05e8\u05d4-\u05d0\u05d7\u05ea.svg",
    "baer-miriam": "https://static.wixstatic.com/media/65eb4d_d938ff3eac9340278fd136ed84f669d6~mv2.png/v1/fill/w_79,h_79,al_c,q_85,usm_0.66_1.00_0.01,enc_avif,quality_auto/NEW%20COLOR%20circle%20logo.png",
    "meorot": "https://gomeorot.com/wp-content/uploads/2020/12/meorot-logo-2x.jpg",
    "yeud": "https://static.wixstatic.com/media/cea767_9e9f915f33154d05adfb296ddb367db3.png/v1/fill/w_203,h_202,al_c,q_85,usm_0.66_1.00_0.01,enc_avif,quality_auto/cea767_9e9f915f33154d05adfb296ddb367db3.png",
    "aardvark-atid": "https://aardvarkisrael.com/wp-content/uploads/2015/09/aardvark-bxl-logo.png",
    "galil": "https://gap-year-israel.org/wp-content/uploads/2025/05/Maga_LogoDescriptor_Green.svg",
    "galil-plus": "https://gap-year-israel.org/wp-content/uploads/2025/05/Maga_LogoDescriptor_Green.svg",
    "ohrsom": "https://ohrsomstudent.com/logo.png",
    "ruach-hanegev": "https://static.wixstatic.com/media/08ca06_d9415fa82c6846dc924b67e79e133afe~mv2.png/v1/fill/w_211,h_68,al_c,q_85,usm_0.66_1.00_0.01,enc_avif,quality_auto/%D7%A8%D7%95%D7%97%20%D7%94%D7%A0%D7%92%D7%91%20(1).png",
    "hannaton": "https://echannaton.org/wp-content/uploads/logo_m.png",
    "lachish": "https://mlachish.org/wp-content/uploads/2020/02/\u05dc\u05d5\u05d2\u05d5-\u05d9\u05e9\u05df.png",
    "meitzar": "https://meitzar.org.il/wp-content/uploads/2025/08/Copy-of-\u05d4\u05de\u05d3\u05e8\u05e9\u05d4-\u05dc\u05de\u05e0\u05d4\u05d9\u05d2\u05d5\u05ea-\u05d5\u05d0\u05d7\u05e8\u05d9\u05d5\u05ea-\u05d7\u05d1\u05e8\u05ea\u05d9\u05ea-\u05de\u05d9\u05e6\u05e8-\u05dc\u05d5\u05d2\u05d5-e1764679863931.jpg",
    "haviva-reik": "https://static.wixstatic.com/media/d1020f_b88480c4c2b847bba66f44e558855bb6~mv2.png/v1/fill/w_175,h_173,al_c,q_85,enc_avif,quality_auto/d1020f_b88480c4c2b847bba66f44e558855bb6~mv2.png",
    "aish-gesher-women": "https://aishgesherwomen.com/wp-content/uploads/2023/08/efg-at-aish-logo.png",
    "moreshet-yerushalayim": "https://www.moreshetyerushalayim.com/media/rd/logo.webp",
    "aish-gesher": "https://aishgesherwomen.com/wp-content/uploads/2023/08/efg-at-aish-logo.png",
    "fzy-year-course": "https://images.squarespace-cdn.com/content/v1/67e169506690c76d7d9e1ebd/ffd332f1-8e2f-4e3c-854b-445c725a0cd4/Untitled+design.png?format=1500w",
    "derech-institute": "https://derechyeshiva.org/wp-content/uploads/2024/03/Derech-horizontal-logo.svg#dark",
    "nativ": "https://aardvarkisrael-media.nyc3.digitaloceanspaces.com/Aardvark-_Logo-Variation-Round-Blue.png",
    "lev-hatorah": "https://levhatorah.org/wp-content/uploads/2025/09/Combined-Logos-white-1.png",
    "bnei-akiva-mechina": "https://static.wixstatic.com/media/0c7b77_450a0b25374943cfa8f7d7abd7d86de9~mv2.png/v1/fill/w_300,h_300,al_c,q_85,usm_0.66_1.00_0.01,enc_avif,quality_auto/world%20bnei%20akiva%20logo%20-%20official.png",
    "bnei-akiva-kadima": "https://static.wixstatic.com/media/0c7b77_450a0b25374943cfa8f7d7abd7d86de9~mv2.png/v1/fill/w_300,h_300,al_c,q_85,usm_0.66_1.00_0.01,enc_avif,quality_auto/world%20bnei%20akiva%20logo%20-%20official.png",
    "ba-torani": "https://static.wixstatic.com/media/0c7b77_450a0b25374943cfa8f7d7abd7d86de9~mv2.png/v1/fill/w_300,h_300,al_c,q_85,usm_0.66_1.00_0.01,enc_avif,quality_auto/world%20bnei%20akiva%20logo%20-%20official.png",
    "ba-mta": "https://static.wixstatic.com/media/0c7b77_450a0b25374943cfa8f7d7abd7d86de9~mv2.png/v1/fill/w_300,h_300,al_c,q_85,usm_0.66_1.00_0.01,enc_avif,quality_auto/world%20bnei%20akiva%20logo%20-%20official.png",
    "limmud": "https://static.wixstatic.com/media/0c7b77_450a0b25374943cfa8f7d7abd7d86de9~mv2.png/v1/fill/w_300,h_300,al_c,q_85,usm_0.66_1.00_0.01,enc_avif,quality_auto/world%20bnei%20akiva%20logo%20-%20official.png",
    "shnat-netzer": "https://wupj.org/wp-content/themes/wupj2023/theme/images/logo-w.png#dark",
    "reishit": "https://static.wixstatic.com/media/dc6ab4_f7b5617eb1444f2684578197feec5bf9~mv2.png/v1/fill/w_190,h_120,al_c,q_85,usm_0.66_1.00_0.01,enc_avif,quality_auto/Reishit%20Logo%20OFFICIAL_wesbite.png#dark",
    "shapells": "https://images.squarespace-cdn.com/content/v1/6a26e3055159b035dec216ba/1780933407377-9RYH1DMD1T45OQW7XROG/Primary+-+White+%282%29.png?format=1500w#dark",
    "tomer-devorah": "https://www.tomerdevorah.net/wp-content/uploads/2015/11/TD_logo_w_shadow.png#dark",
    "rakia": "https://rakia.org.il/wp-content/uploads/2022/09/Rakia-logo_Transperent__White-text-EN-.png#dark",
  };
  programs.forEach(function (p) {
    p.profile = PROFILES[p.id] || prof("- - - - - - - - - - - -", "light");
    p.learning = p.profile.learning;
    p.type = TYPES[p.id] || "gap";
    p.fields = FIELDS[p.id] || (p.type === "yeshiva" || p.type === "seminary" ? { jewish: TEXT.jewish } : {});
    if (PHOTOS[p.id]) p.sitePhoto = PHOTOS[p.id];
    if (LOGOS[p.id]) p.logo = LOGOS[p.id];
    else if (PHOTOS[p.id]) p.photo = PHOTOS[p.id]; // the logo wins; the photo shows only when there's no logo
  });

  // ---- Jewish learning (1–5): how much of the year is Torah / Jewish text study ----
  // Yeshivot and seminaries are full-time text study (5). Others are rated from what they publish about their
  // Jewish learning (see FIELDS.jewish and each blurb); "p" = they publish it, "e" = our estimate.
  // Programs with no other ratings stay Unknown.
  const JEWISH_LEARNING = {
    "year-course": "2e", aardvark: "1e", nativ: "3p", kivunim: "3p", hevruta: "4p", "kol-ami": "3e",
    "bnei-akiva-mechina": "4e", "bnei-akiva-kadima": "3e", "habonim-workshop": "1e", "tau-eli": "2e",
    "huji-first-year": "1e", "bar-ilan-xp": "2e", maccabi: "1e", "torah-tech": "4p", arevim: "1e",
    "shnat-netzer": "3e", "fzy-year-course": "3p", "ba-torani": "5p", "ba-mta": "5p", "yachad-mechinot": "3e",
    "tzofim-sherut": "1e", "garin-tzabar": "1e", "shnat-betar": "2e", "hanoar-hatzioni": "2e", "hdoz-shnat": "1e",
    "keshet-yehuda": "4e", aderet: "3p",
  };
  programs.forEach(function (p) {
    const set = JEWISH_LEARNING[p.id];
    let r = null;
    if (set) r = { v: +set[0], est: set[1] === "e" };
    else if ((p.type === "yeshiva" || p.type === "seminary") && p.learning === "text") r = { v: 5, est: false };
    else if (p.type === "mechina" && p.profile.academics) r = { v: 3, est: true }; // Israeli mechinot teach Jewish and Zionist identity
    p.profile.jewishLearning = r;
  });

  // ---- International peers (1–5): how many classmates come from outside North America (and aren't Israeli) ----
  // 1 = almost all Americans, 5 = mostly from the UK, Europe, Australia, South Africa, Latin America...
  // "p" = the program says where its students come from (blurb / audience); "e" = our estimate.
  // Yeshivot and seminaries are mostly North American with some from the UK and elsewhere (2e) unless listed.
  const INTL = {
    "fzy-year-course": "5p", "ba-torani": "5p", "ba-mta": "5p", limmud: "5p", ohrsom: "5p", "hdoz-shnat": "5p",
    "shnat-netzer": "5p", "bnei-akiva-kadima": "4p", "bnei-akiva-mechina": "4p", "ki-tov": "4p", "bnos-sarah": "3p",
    "lev-aryeh": "2p", meorot: "2p", hevruta: "1p", "tzofim-sherut": "1p",
    "year-course": "2e", aardvark: "2e", kivunim: "1e", nativ: "1e", "kol-ami": "2e", "habonim-workshop": "1e",
    "tau-eli": "3e", "huji-first-year": "3e", "bar-ilan-xp": "2e", maccabi: "4e", "torah-tech": "1e", arevim: "3e",
    "yachad-mechinot": "3e", "garin-tzabar": "1e", "shnat-betar": "3e", "hanoar-hatzioni": "4e", "ziv-sherut": "3e",
  };
  programs.forEach(function (p) {
    const set = INTL[p.id];
    let r = null;
    if (set) r = { v: +set[0], est: set[1] === "e" };
    else if ((p.type === "yeshiva" || p.type === "seminary") && p.profile.academics) r = { v: 2, est: true };
    else if (p.type === "mechina" && p.profile.academics) r = { v: 2, est: true }; // mostly Israelis, a few from abroad
    p.profile.intl = r;
  });

  // ---- Swipe-card highlights: three quick bullets per program, taken from the facts above and in details.js ----
  const HIGHLIGHTS = {
    "year-course": ["A semester in Jerusalem, a semester in Tel Aviv", "Tracks: internships, MDA, IDF, kibbutz", "Europe heritage trip included"],
    aardvark: ["Your own apartment in Jerusalem or Tel Aviv", "Internship or volunteering, about 16–20 hours a week", "Classic, Tech, Service or Culinary track"],
    nativ: ["Conservative/Masorti movement's gap year", "Egalitarian, Shomer Shabbat community", "Ulpan, accredited courses, volunteering or internships"],
    kivunim: ["Based in Jerusalem, travel to up to 12 countries", "Arabic, Hebrew and Middle East studies", "Up to 30 college credits"],
    hevruta: ["Live and learn with Israeli pre-army peers", "Talmud at your level, plus a Yeshiva track", "Weekly volunteering and a nonprofit internship"],
    "kol-ami": ["Pre-army mechina, half the group Israeli", "Fitness, Krav Maga and hiking Israel", "From $13,000, the lowest-cost serious option"],
    "bnei-akiva-mechina": ["Religious-Zionist mechina with Israeli peers", "Army prep, fitness 3x a week, desert weeks", "English for 3 months, then all Hebrew"],
    "bnei-akiva-kadima": ["Modern Orthodox co-ed year in modules", "Kibbutz, work placement, MDA or Marva", "Two-week Shvil Yisrael hike"],
    "habonim-workshop": ["Labor Zionist youth movement year", "Kibbutz, then your own place in Tel Aviv", "Camp counselor in South Africa"],
    "tau-eli": ["Tel Aviv University courses for credit", "Workshops in AI, cyber and startups", "On-campus dorms"],
    "huji-first-year": ["A real first year of university", "Transferable credits", "Mount Scopus dorms with Israeli students"],
    "bar-ilan-xp": ["Bar-Ilan classes Monday–Thursday", "Judaic studies mornings, general studies afternoons", "Dorms in Ramat Ef'al, trips every other week"],
    maccabi: ["For Maccabi counselors and young leaders, 18–19", "Sports, leadership and Israeli participants", "Kibbutz, MDA ambulance and Marva stages"],
    "torah-tech": ["Men's program in Tel Aviv", "Tech internships 3 days a week", "Beit midrash the other 2 days"],
    arevim: ["Volunteer year, 4 days a week", "Hospitals, schools or welfare placements", "Apartment near Tel Aviv + monthly stipend"],
    "shnat-netzer": ["Reform/Progressive youth movement year", "Jerusalem Machon, kibbutz and Harduf", "Most participants from the UK and Australia"],
    "har-etzion": ["Hesder yeshiva in Gush Etzion", "Learn alongside Israeli students", "Joint Yeshiva Application"],
    hakotel: ["Hesder yeshiva in the Old City", "In-yeshiva Shabbat 2 of every 3 weeks", "Trips to the Galil, Eilat and the Golan"],
    orayta: ["Yeshiva steps from the Kotel", "Six Gemara shiur levels", "Shabbatot in communities around Israel"],
    "migdal-hatorah": ["Yeshiva in Modi'in", "Apartments, not dorms, with a madrich", "Three meals a day"],
    kby: ["Hesder yeshiva in Yavne", "Rooms shared with older Israeli talmidim", "Tiyulim to the north and the Negev"],
    ashreinu: ["Yeshiva in Beit Shemesh", "Classes average 7 students", "Weekly tiyul day and chessed"],
    "migdal-oz": ["Women's beit midrash in Gush Etzion", "Live with Israeli students (5 per unit)", "Flexible schedule, Gemara 3–4 mornings"],
    nishmat: ["Women's Torah learning in Jerusalem", "English-speaking rakezet and mentors", "Tiyulim with Israeli students"],
    "ein-hanetziv": ["Midrasha on a religious kibbutz in the north", "Rooms for three with a private bathroom", "Tanach, Talmud, Halacha and Chassidut"],
    michlalah: ["Seminary for overseas students in Jerusalem", "Classes in Tanach, Halacha and Machshava", "Own application, entrance exam and interview"],
    lindenbaum: ["Midrasha in Arnona, Jerusalem", "Choose a Gemara or Tanach track", "Dorm never closes, even on Shabbat"],
    "fzy-year-course": ["UK version of Year Course, London flights", "Jerusalem semester, then Tel Aviv", "Internship or Magen David Adom track"],
    "ba-torani": ["For the UK, Europe and Canada", "Learn at a partner yeshiva or midrasha", "Bnei Akiva seminars, kibbutz and volunteering"],
    "ba-mta": ["For Australia, NZ and South Africa", "Runs February to December", "Partner yeshivot and midrashot + Poland"],
    ytva: ["Bnei Akiva Hesder yeshiva in Baka", "Three sedarim a day", "Seder Bayit at the rebbeim's homes"],
    mtva: ["Bnei Akiva women's midrasha", "Apartments in central Jerusalem", "Service learning, internships and kibbutz"],
    "yachad-mechinot": ["Join an Israeli mechina", "Learn in Hebrew with Israeli peers", "Volunteering and a self-run group"],
    "tzofim-sherut": ["Year of service with the Israel Scouts", "Live in a commune with Israeli Tzofim", "Work in schools and community centers"],
    "garin-tzabar": ["For those making aliyah and joining the IDF", "Live with a host kibbutz or community", "Support through your army service"],
    "shnat-betar": ["Runs March to November", "Four-month leadership course", "Marva, Poland and a camp in Rome"],
    "hanoar-hatzioni": ["Hanoar Hatzioni's movement year", "Based in Jerusalem, 8–10 months", "$18,200 (Masa listing)"],
    "hdoz-shnat": ["Habonim Dror Australia's year", "Runs January to November", "Leadership course and kibbutz living"],
  };
  programs.forEach(function (p) { p.highlights = HIGHLIGHTS[p.id] || []; });
  programs.forEach(function (p) { if (p._hl) { if (!p.highlights.length) p.highlights = p._hl; delete p._hl; } });

  // ---- Program replies (Nov 28–29, 2026) ----
  // Official info programs sent us in reply to outreach. Each one changes only the fields they gave us.
  // No personal contact details (personal Gmail, cell or WhatsApp numbers) go on the site.
  const REPLY = function (id, fn) {
    const p = programs.find(function (x) { return x.id === id; });
    if (!p) throw new Error("Program reply for an unknown id: " + id);
    p.app = JSON.parse(JSON.stringify(p.app)); // templates (JOINT_SEM, JOINT_YESHIVA) are shared between programs
    fn(p);
  };
  // The joint seminary application (applytosem.org), per MMY (Nov 28, 2026).
  const SEM_APP = function (p) {
    const a = JSON.parse(JSON.stringify(JOINT_SEM));
    a.deadlines = [{ label: "Joint Seminary Application", date: "2026-12-06", type: "regular", note: "Sunday, Dec 6, 2026. Confirmed by the seminaries (Nov 2026)." }];
    a.portal = { url: "https://www.applytosem.org/", label: "Joint Seminary Application (applytosem.org)", parts: ["Joint Seminary Application", "Personal statement", "Essay", "Seminary interview", "Masa registration (masaisrael.org)"] };
    a.essays = { verified: false, items: [], note: "A personal statement and an essay, both in the joint seminary application. The prompts are in the application." };
    a.fees = { application: "$125 per school, plus a one-time $10 fee to use the app", deposit: null, depositDeadline: null, note: null };
    p.app = a;
    if (p.sources.indexOf("https://www.applytosem.org/") < 0) p.sources.push("https://www.applytosem.org/");
  };
  REPLY("mmy", SEM_APP);
  REPLY("moriah", SEM_APP);
  REPLY("tomer-devorah", function (p) {
    SEM_APP(p);
    p.base = "Beit Olot Campus, Sanhedria HaMurchevet, Jerusalem";
  });

  REPLY("torat-shraga", function (p) {
    p.app.portal.url = "https://www.yeshivaapplication.org/";
    p.app.deadlines[0].note = "Torat Shraga takes applications through the Joint Yeshiva Application; fees, deadlines and requirements are listed at yeshivaapplication.org.";
    p.sources.push("https://www.yeshivaapplication.org/");
  });

  REPLY("lev-hatorah", function (p) {
    p.base = "Ramat Shilo, Ramat Beit Shemesh";
    p.blurb = "Hesder yeshiva in Ramat Shilo, Ramat Beit Shemesh, that blends the support of an Anglo yeshiva with an Israeli hesder experience. Five levels of morning seder, rebbeim who mostly live within walking distance, and Lev LaChayal, its lone-soldier center for students who draft into the IDF.";
    p.app.portal.url = "https://www.yeshivaapplication.org/";
    p.sources.push("https://levhatorah.org/wp-content/uploads/2026/11/brochure-5787.pdf", "https://levhatorah.org/student-life/");
  });

  // Torah Tech asked to be listed as "The Opportunity Year"; shown as "The Opportunity Year (Torah Tech)". The id (and so every link) stays torah-tech,
  // and the operator stays Torah Tech so searches for it still find the program.
  REPLY("torah-tech", function (p) {
    p.name = "The Opportunity Year (Torah Tech)";
    p.operator = "Torah Tech";
    p.blurb = "For young men: a beit midrash in Tel Aviv with Torah learning at the center of every day, plus internships at Israeli startups.";
    p.length = "Sep 16, 2027 - Jun 4, 2028 (Sukkot break Oct 12–22, 2027; Pesach break Mar 30 - Apr 20, 2028)";
    p.endDate = "2028-06-04";
    p.costText = "Not published: families email office@torahtech.co for tuition. (Masa's 2025–26 listing showed $38,000.)";
    p.app.portal = { url: "https://torahtech.co/apply", label: "The Opportunity Year application", parts: ["Online application + application fee", "Follow-up application", "Transcripts", "Letters of recommendation", "Interview", "Masa registration (masaisrael.org)"] };
    p.app.interview = { required: true, format: null, note: "An interview is the last step, after the follow-up application, transcripts and recommendations." };
    p.app.recs = { count: null, from: null, note: "Letters of recommendation are part of the application; how many isn't stated." };
    p.app.fees.note = "The application is online only (no PDF form). An application fee comes with the first step; the amount isn't stated.";
    p.sources.push("https://torahtech.co/apply", "https://torahtech.co/faq");
  });

  // From torahtech.co/apply and /faq (Nov 29, 2026): the 5-step process and what the application needs.
  REPLY("torah-tech", function (p) {
    p.app.portal.parts = ["Short application (transcripts and a photo; résumé optional)", "Registration fee (credit card)", "Long application", "Letters of recommendation", "Interview", "Decision", "Masa registration (masaisrael.org)"];
    p.app.essays.note = "The short application asks about your dream internship and how you heard about Torah Tech. More questions come in the long application, after the registration fee.";
    p.app.fees.note = "A registration fee, paid by credit card, comes after the short application; the amount isn't stated. Online only (no PDF form).";
    p.app.interview.note = "The interview comes after the long application; then a decision.";
  });

  // Aish Gesher Women (efg@aish), from aishgesherwomen.com (home, FAQ and faculty pages, Nov 29, 2026).
  REPLY("aish-gesher-women", function (p) {
    SEM_APP(p);
    p.app.deadlines[0].note = "Aish Gesher Women applies through the joint seminary application (its site links to applytosem.org). Dec 6, 2026 is the joint application's deadline.";
    p.base = "Rechavya, central Jerusalem";
    p.blurb = "efg@aish: a post-high-school seminary in Rechavya, central Jerusalem, powered by Aish. High-level foundational classes, an emphasis on personal and spiritual growth, and leadership development, plus access to the Aish World Center. Transcripts are available for college credit.";
    p.credit = true;
    p.highlights = ["Seminary in Rechavya, central Jerusalem", "Tuesdays at the Aish World Center", "Weekly check-ins with your own staff member"];
    p.sources = ["https://aishgesherwomen.com/", "https://aishgesherwomen.com/faq/", "https://aishgesherwomen.com/meet-your-faculty/", "https://www.applytosem.org/"];
  });

  // Darkaynu: admissions work differently from other programs and no details were sent.
  ["darkaynu-men", "darkaynu-women"].forEach(function (id) {
    REPLY(id, function (p) {
      p.app.portal = { url: null, label: "Darkaynu admissions", parts: ["Contact Darkaynu to start: darkaynu@ots.org.il, or call the school at 02-671-0043", "Masa registration (masaisrael.org)"] };
      p.app.essays.note = "Darkaynu's admissions process is different from typical programs. Ask the office what they need.";
    });
  });

  REPLY("aderet", function (p) {
    p.blurb = "Pluralistic pre-army leadership program for religious and secular Israelis and students from abroad: Jewish and Zionist studies, leadership, community engagement and outdoor challenges. Four campuses, each inside a youth village, where students help educate the younger kids. International students join through the JCM Yachad framework.";
  });

  REPLY("beit-yisrael-mechina", function (p) {
    p.base = "Gilo, Jerusalem (the Gilo Aleph public housing neighborhood)";
    p.costUSD = 19000;
    p.costText = "$19,000 tuition (JCM Yachad listing). Intake year not stated.";
    p.blurb = "Founded in 1997 by Kvutzat Reut in Gilo, Jerusalem: about 70 high-school graduates a year from all over Israel, from religious, secular, Haredi, traditional and other backgrounds. The year stands on Jewish learning, social action (at least 10 hours a week of volunteering in the neighborhood) and communal living, in preparation for IDF service. Taught in Hebrew; international students join through the JCM Yachad framework.";
    p.website = "https://reut.org.il/en/mechinat-beit-yisrael/";
    delete p.websiteLabel;
    p.sources = ["https://reut.org.il/en/mechinat-beit-yisrael/", "https://mechinot.org.il/en/yachad/m/beit-yisrael"];
    // Beit Yisrael confirmed (email, Nov 29, 2026) that both pages can be used for the listing.
    p.app.portal = { url: "https://mechinot.org.il/en/register", label: "Yachad Gap Year registration (JCM)", parts: ["Yachad registration form", "Open house day (optional, register at reg.mechinot.org.il)", "Masa registration (masaisrael.org)"] };
    p.app.essays.note = "Questions about applying: the mechina office, beitisrael@reut.org.il.";
  });

  REPLY("hevruta", function (p) {
    p.costText = "$39,000 for 2027–28 (confirmed by Hevruta, Nov 2026)";
    p.app.decision.note = "Acceptance and rejection letters go out around mid-January (per Hevruta, Nov 2026). Applications are also reviewed on a rolling basis.";
    p.app.interview.format = "Format not stated. You are interviewed only after every part of the form is complete. Interviews for American applicants began in late November 2026.";
  });

  REPLY("kivunim", function (p) {
    p.blurb = p.blurb + " Founded in 2005 by Peter Geffen, it welcomes students from every background.";
    p.sources.push("https://drive.google.com/file/d/11VhSMfr3QRjs2aR00bEp6O1tcZEht_Lz/view");
  });

  // World Bnei Akiva (Israel Programs office, reply of Nov 29, 2026): one application for all its programs,
  // the official logo for all of them, and the descriptions it prefers for Kadima and Mechina Olamit.
  const WBA_SOURCE = "World Bnei Akiva Israel Programs office (email, Nov 29, 2026)";
  const WBA_APP = function (p) {
    const a = p.app;
    a.rolling = true;
    a.portal.parts = ["One World Bnei Akiva application (the same one for all its programs)", "₪200 application fee", "Short answers and a personal statement", "Three references", "Zoom interview", "Masa registration (masaisrael.org)"];
    a.essays = {
      verified: true,
      note: "World Bnei Akiva uses one application for all its programs (per World Bnei Akiva, Nov 2026). Five short answers about your Jewish and Israel experience, then a personal statement on one of three subjects.",
      items: [
        { prompt: "Briefly outline your involvement with your Jewish community.", limit: "Short answer" },
        { prompt: "Why do you want to come on a World Bnei Akiva program?", limit: "Short answer" },
        { prompt: "Why do you think World Bnei Akiva's program is most suitable for you?", limit: "Short answer" },
        { prompt: "What are your general plans after your year in Israel?", limit: "Short answer" },
        { prompt: "Please list all summer programs, tours, school trips or family visits in Israel that you have attended.", limit: "Short answer" },
        { prompt: "Personal statement, on one of: Why is my Jewish identity important to me? What does the Land of Israel / State of Israel mean to me? How do I think the State of Israel can be more of a light unto the nations?", limit: "Essay: choose one of the three" },
      ],
    };
    a.interview = { required: true, format: "On Zoom.", note: null };
    a.recs = { count: 3, from: "Three people who aren't family: first, your school guidance counselor, a teacher or a school leader; the other two can be your shaliach, rabbi or rebbetzin, a community leader, a Bnei Akiva madrich or boger, or anyone active in your Jewish community.", note: null };
    a.fees = Object.assign({}, a.fees, { application: "₪200" });
    a.aid = { program: ["World Bnei Akiva scholarship: each program has its own scholarship fund, which is limited and given out by need"], outside: (a.aid && a.aid.outside) || [MASA_GRANT] };
    a.decision = Object.assign({}, a.decision, { note: "Rolling: applications are accepted all year. Once a program is full, new applicants go on a waitlist." });
    p.logo = "programs/world-bnei-akiva/logo.png";
    if (p.sources.indexOf(WBA_SOURCE) < 0) p.sources.push(WBA_SOURCE);
  };
  // The early-bird discount: a full application plus the ₪15,000 deposit by Dec 15, 2026 (Kadima and Mechina Olamit).
  const WBA_EARLY = { label: "Early bird: full application + ₪15,000 deposit", date: "2026-12-15", type: "priority", note: "Apply and pay the ₪15,000 deposit by Dec 15, 2026 for the early-bird discount. After that, applications stay open on a rolling basis." };
  REPLY("bnei-akiva-kadima", function (p) {
    WBA_APP(p);
    p.app.deadlines = [Object.assign({}, WBA_EARLY, { note: WBA_EARLY.note + " (₪3,000 off.)" })];
    p.blurb = "A co-ed, nine-month gap year in Jerusalem run by World Bnei Akiva, for young Jews from the UK, Europe, the USA, Canada and Mexico. A close-knit group lives, cooks, travels and takes on new experiences together in a welcoming, non-judgemental Modern Orthodox environment.";
    p.about = [
      "Run by World Bnei Akiva, Kadima is a co-ed, nine-month gap year program based in Jerusalem, bringing together young Jews from the UK, Europe, USA, Canada and Mexico for a year of Jewish growth, adventure and fun.",
      "At the heart of Kadima is a close-knit group that lives, cooks, travels and takes on new experiences together. In a welcoming, non-judgemental Modern Orthodox environment, you'll build lasting friendships while discovering Israel and growing in independence.",
      "The program is based around experiential modules lasting from one week to a month, including living and working on a kibbutz, work experience, MDA ambulance volunteering, the Marva IDF experience, seminars on Judaism and Zionism, hiking and camping along the Israel National Trail, community volunteering, Israel discovery and more.",
      "Shabbat is central to the experience: one week you'll spend Shabbat together as a group, and the next you're free to visit friends and family. The program fee covers food, transport, activities, medical insurance and the Pesach program. The only optional extra is a week-long journey to Poland.",
      "Kadima is your opportunity to experience Israel from the inside, build your Jewish identity and create friendships that last a lifetime.",
    ];
    p.aboutSource = "World Bnei Akiva";
  });
  REPLY("bnei-akiva-mechina", function (p) {
    WBA_APP(p);
    p.app.deadlines = [Object.assign({}, WBA_EARLY, { note: WBA_EARLY.note + " (Locks in last year's price: ₪90,000 full / ₪60,000 six months.)" })];
    p.blurb = "A co-ed, 9.5-month leadership year in Jerusalem run by World Bnei Akiva with Kol Ami: young Jews from around the world live and learn alongside Israelis preparing for the IDF, alternating 'in' weeks of Torah, discussion, volunteering and fitness with themed 'out' weeks.";
    p.about = [
      "Mechina Olamit is a co-ed, 9.5-month leadership program run by World Bnei Akiva in partnership with Kol Ami. Based in Jerusalem, it brings together young Jews from around the world and Israelis of a similar age for a challenging year of learning, new experiences and personal growth.",
      "Living and learning alongside Israelis preparing for the IDF, you'll experience Israeli society from the inside, build lasting friendships and deepen your connection to Am Yisrael, Torat Yisrael and Eretz Yisrael.",
      "The program alternates between \"in\" weeks, combining Torah learning, classroom discussions, volunteering, fitness and communal responsibilities, and \"out\" weeks, each with a distinct focus. Activities include navigation, combat fitness, desert survival, agriculture, seminars on Jewish Peoplehood and Zionism, hikes and exploring Israel. Through shared experiences that challenge you physically, intellectually and personally, you'll develop resilience, independence and leadership skills.",
      "In a supportive Modern Orthodox environment, Mechina Olamit prepares you for the next stage of life, whether that means IDF service, university, aliyah or leadership in your community.",
      "Mechina Olamit is an opportunity to grow alongside Israelis and become an active part of the Jewish future.",
    ];
    p.aboutSource = "World Bnei Akiva";
  });
  // Torani (its reply, Nov 30, 2026): for applicants from Europe only, and the partner yeshivot and midrashot
  // set the application dates and details, so World Bnei Akiva's shared application dates don't apply.
  REPLY("ba-torani", function (p) {
    WBA_APP(p);
    const a = p.app;
    a.rolling = null;
    a.deadlines = [{ label: "Application", date: null, type: "other", note: "Dates and details are set by the partner yeshiva or midrasha, not World Bnei Akiva. Check with the one you want." }];
    a.essays = { verified: false, items: [], note: "Set by the partner yeshiva or midrasha." };
    a.decision = Object.assign({}, a.decision, { note: "The partner yeshiva or midrasha sets its own dates." });
    p.audience = "For applicants from Europe only. Men learn at a partner yeshiva and women at a partner midrasha, with Bnei Akiva seminars together.";
    p.audienceTag = "Europe only";
    p.sources.push("Bnei Akiva Torani (email, Nov 30, 2026)");
  });
  REPLY("ba-mta", WBA_APP);

  // Yachad (Joint Council of Mechinot), read from its site Nov 30, 2026: every mechina below takes international
  // students through one shared Yachad application and a matching round, so these answers are the same for all.
  // (Its December dates are newer than an older Yachad page that says November to April.)
  const YACHAD_SRC = "https://mechinot.org.il/en/register";
  const YACHAD_APP = function (p) {
    const a = p.app;
    a.rolling = false;
    a.deadlines = [
      { label: "Rank the mechinot you applied to", date: "2026-12-04", type: "regular", note: "Applications for 2027–28 are open now through Yachad. By this date you rank the mechinot you applied to." },
      { label: "Matching results", date: "2026-12-14", type: "other", note: "Yachad sends out the matches." },
      { label: "Accept or turn down your placement", date: "2026-12-23", type: "other", note: "Last day to answer your match." },
    ];
    a.portal = { url: YACHAD_SRC, label: "Yachad application (one form for every mechina)", parts: [
      "One Yachad form: pick any of the mechinot (Yachad's pages suggest between 3 and 6). Yachad runs two registration sites, one for religious (torani) mechinot and one for secular and mixed ones",
      "Page 1: your own email (not a parent's) and mobile, home address, citizenship, passport number and expiry, school, graduation date, youth movements, and a parent's contact details and job",
      "Each mechina you pick then contacts you, usually within a few days, often with its own questionnaire",
      "Interviews (most mechinot: two, on Zoom)",
      "Rank the mechinot that you applied to",
      "Masa registration (masaisrael.org), once accepted",
    ] };
    // (label: the badge on the Essays section, in place of "No essay")
    a.essays = { verified: true, items: [], label: "Questionnaire (varies)", note: "The Yachad form has no essays. Each mechina usually sends its own personal questionnaire, and the questions differ." };
    a.interview = { required: true, format: "Most mechinot hold two interviews on Zoom; the format can vary.", note: null };
    a.fees = Object.assign({}, a.fees, { application: "None listed", note: "Tuition only; each mechina sets its own." });
    a.aid = { program: ["Yachad itself offers no loans or credit"], outside: [MASA_GRANT, FEDERATION] };
    a.decision = Object.assign({}, a.decision, { release: "2026-12-14", commit: "2026-12-23", note: "Each mechina decides on its own whether to accept you. Yachad then matches you to the one you ranked highest among those that accepted you. If none accepts you, there is no match. Israeli citizens living abroad have special rules about the draft: Yachad asks them to get in touch (yachad@mechinot.org.il)." });
    if (!/basic Hebrew/.test(p.audience || "")) p.audience = (p.audience ? p.audience.replace(/\.?$/, ". ") : "") + "Through Yachad: for 18-year-old high school graduates, and basic Hebrew is required.";
    if (p.sources.indexOf(YACHAD_SRC) < 0) p.sources.push(YACHAD_SRC);
  };
  ["yachad-mechinot", "aderet", "arava", "beeri", "beit-yisrael-mechina", "dror", "five-fingers", "haemek", "hannaton", "haviva-reik", "lachish", "meitzar", "melach-haaretz", "nachshon", "rabin", "rakia", "tavor", "telem-jaffa"].forEach(function (id) {
    REPLY(id, function (p) {
      const keep = id === "beit-yisrael-mechina" ? p.app.portal.parts.filter(function (x) { return /Open house/.test(x); }) : [];
      YACHAD_APP(p);
      p.app.portal.parts = p.app.portal.parts.concat(keep);
    });
  });
  // Tuition and places from each mechina's Yachad profile, where they differ from what the site had.
  REPLY("meitzar", function (p) { p.costUSD = 19600; p.costText = "$19,600 tuition (Yachad profile, Nov 2026)."; });
  REPLY("telem-jaffa", function (p) {
    p.costUSD = 18000; p.costText = "$18,000 tuition (Yachad profile, Nov 2026).";
    p.app.deadlines.unshift({ label: "Telem online info session", date: "2026-12-13", type: "other", note: "5 PM Israel time. The last of Yachad's online info sessions this year." });
  });
  REPLY("tavor", function (p) { p.costUSD = 22000; p.costText = "$22,000 tuition (Yachad profile, Nov 2026)."; });
  REPLY("haemek", function (p) { p.costUSD = null; p.costText = "₪58,000 tuition (Yachad profile, Nov 2026)."; p.base = "Kfar Ruppin, Gilboa and Menahamia"; });
  REPLY("rabin", function (p) { p.costUSD = null; p.costText = "₪53,000 tuition (Yachad profile, Nov 2026)."; });
  // Nachshon: its Yachad profile (Nov 30, 2026).
  REPLY("nachshon", function (p) {
    p.base = "3 campuses: Lehavim and Sderot in the northern Negev, Mikveh Israel in central Israel";
    p.costText = "₪60,000 tuition (Yachad profile, Nov 2026).";
    p.website = "https://m-nachshon.org.il/"; delete p.websiteLabel;
    p.blurb = "The first non-Orthodox mechina, and the first to take international students. Pluralistic and co-ed, all in Hebrew. 'In' weeks on campus (lectures, and volunteering every week) alternate with 'out' weeks of bus tours and hikes around Israel. Classes cover education, philosophy, politics, economics, Bible and Israeli society, with a focus on leadership, Zionism and Jewish identity. Committees run almost everything, and the group decides together.";
    p.highlights = ["The first non-Orthodox mechina", "In weeks on campus, out weeks hiking Israel", "Students plan weeks and teach the group"];
    if (p.sources.indexOf("https://m-nachshon.org.il/") < 0) p.sources.push("https://m-nachshon.org.il/");
  });

  // ---------- Israel Central Station check, 2026-11-30 ----------
  // Every program's ICS page, compared with the site. Only used where the site had no figure, or ICS shows a
  // newer year; a program's own word (email, application form) or Yachad's profiles still win. Each change
  // adds its ICS page as a source.
  const ICS = "https://www.israelcentralstation.com/program/";
  const ICS_FIX = function (id, slug, fn) {
    REPLY(id, function (p) {
      fn(p, p.app);
      const u = ICS + slug;
      if (p.sources.indexOf(u) < 0) p.sources.push(u);
    });
  };
  ICS_FIX("aardvark", "aardvark-israel-classic", function (p, a) {
    p.costText = "Classic: $26,990 year / $14,990 semester (2027–28). Tech and Culinary: $31,990 year / $19,490 semester. Service: $21,990 year / $12,990 semester. Meals and flights not included.";
    a.fees.application = "$100";
    ["aardvark-israel-tech", "aardvark-israel-culinary", "aardvark-israel-service"].forEach(function (x) { if (p.sources.indexOf(ICS + x) < 0) p.sources.push(ICS + x); });
  });
  ICS_FIX("ashreinu", "yeshivat-ashreinu", function (p) { p.costUSD = 38000; p.costText = "$38,000 before Masa grants (2026–27 price)."; });
  ICS_FIX("hakotel", "yeshivat-hakotel", function (p) { p.costUSD = 34500; p.costText = "$34,500 before Masa grants (2026–27, northern-hemisphere session). Confirm other fees with the yeshiva."; });
  ICS_FIX("kby", "yeshivat-kerem-b-yavneh", function (p) { p.costUSD = 30000; p.costText = "$30,000 before Masa grants (2026–27 price)."; });
  ICS_FIX("lindenbaum", "midreshet-lindenbaum-overseas-program", function (p) { p.costUSD = 42500; p.costText = "$42,500 before Masa grants (2026–27 price)."; });
  ICS_FIX("migdal-oz", "midreshet-migdal-oz-overseas-program", function (p) { p.costUSD = 36000; p.costText = "$36,000 before Masa grants (2026–27 price)."; });
  ICS_FIX("migdal-hatorah", "yeshivat-migdal-hatorah", function (p) { p.costUSD = 35500; p.costText = "$35,500 for 2026–27, including room, board, trips and seminars."; });
  ICS_FIX("michlalah", "michlalah-yerushalayim-machal", function (p, a) {
    p.costUSD = 35000;
    p.costText = "$35,000 for 2027–28, including library fees, field trips, school shabbatonim, the dorm, one main meal on school days and all Shabbat meals on campus.";
    a.fees.application = "$150 (non-refundable)";
  });
  ICS_FIX("nativ", "nativ-college-leadership-program", function (p) { p.costUSD = 29990; p.costText = "$29,990 for 2026–27 before the Masa grant: housing, medical insurance, trips, ulpan and classes. Meals and airfare not included."; });
  ICS_FIX("ytva", "yeshivat-torah-v-avodah-ytva", function (p) { p.costUSD = 39500; p.costText = "$39,500 before Masa grants (2026–27 price) · $4,000 non-refundable registration fee after acceptance"; });
  ICS_FIX("bar-ilan-xp", "israel-xp-at-bar-ilan-university", function (p) { p.costUSD = 29500; p.costText = "$29,500 for 2026–27. Airfare, health insurance and the optional meal plan are extra."; });
  ICS_FIX("shnat-netzer", "netzer-shnat", function (p) { p.costUSD = 21500; p.costText = "Full Shnat $21,500 · Half Shnat $17,500 · Short Program $5,500"; });
  ICS_FIX("shnat-betar", "shnat-betar", function (p) { p.costUSD = 16700; p.costText = "English track $16,700 (Jan–Aug 2027) · Amlat track $19,000 (Mar–Nov 2027), before Masa grants. Paid through your country's Shnat coordinator."; });
  ICS_FIX("hanoar-hatzioni", "hanoar-hatzioni-shnat-hachshara", function (p) { p.costText = "$18,200–$18,900 before Masa grants or scholarships (2027 sessions)"; });
  ICS_FIX("habonim-workshop", "habonim-dror-workshop", function (p) { p.costUSD = 24750; p.costText = "$24,750 for Workshop 76 (2026–27). The Workshop 77 price (Sep 2027 – May 2028) was due in fall 2026 but isn't posted yet. Includes food and housing; subsidies and scholarships are available."; });
  ICS_FIX("kol-ami", "kol-ami-kibbutz-bachan", function (p) {
    p.costUSD = 13000;
    p.costText = "$13,000 at the Bachan and Kiryat Yearim campuses, $15,000 at Kibbutz Amir (Kol Ami's prices, before Masa), including room, board, tuition and activities. Beit Rimon and Afikim fees aren't published.";
  });
  ICS_FIX("ba-torani", "torani", function (p) { p.costText = "Bnei Akiva UK programme and flight fee: £3,100 with the group flight, or £2,350 if you book your own (5787 payment form; the WBA Torani page says £3,000 / £2,300). The yeshiva or midrasha's own tuition is separate and paid to it directly."; });
  ICS_FIX("ba-mta", "mta", function (p) { p.costText = p.costText + " · the 2027 session (Feb 2, 2027 – Jan 2, 2028) is listed at $35,385 before Masa grants"; });
  ICS_FIX("ein-hanetziv", "midreshet-ein-hanetziv-gap-year", function (p, a) { p.costText = "Full tuition not published. $1,000 enrollment fee."; a.fees.deposit = "$1,000 enrollment fee"; });
  ICS_FIX("mtva", "mtva-midreshet-torah-v-avodah", function (p, a) { p.costText = "Total tuition not published. Its refund policy lists a $5,000 non-refundable registration fee."; a.fees.deposit = "$5,000 registration fee (non-refundable)"; });
  ICS_FIX("torah-tech", "masa-torah-tech", function (p) { p.costText = "Not published: families email office@torahtech.co for tuition. (Listed at $40,000 for 2026–27 before Masa grants; Masa's 2025–26 listing showed $38,000.)"; });
  ICS_FIX("mmy", "mmy-michlelet-mevaseret-yerushalayim", function (p, a) {
    a.decision = Object.assign({}, a.decision, { release: "2027-02-20", commit: "2027-02-25", note: "A written entrance exercise runs Dec 14–24, 2026. Acceptances go out Feb 20–21, 2027; register and pay the non-refundable deposit by Feb 25, 2027 at 23:59 Israel time. Dates can change." });
  });

  // Arevim: the full program page on the Hanoar Hatzioni site (read Nov 30, 2026). Staff contacts are left out.
  REPLY("arevim", function (p) {
    const a = p.app;
    p.blurb = "A nine-month Masa Year of Service from Tel Aviv for ages 18–20. You volunteer four days a week in health, education or welfare, for example as a nurse's aide at Ichilov or Sheba hospital or a teacher's assistant at King Solomon School in Herzliya, alongside seminars on Israel, the Middle East and leadership. Applicants need to be self-sufficient and speak good English or Hebrew.";
    a.portal = Object.assign({}, a.portal, { parts: [
      "Online application form (have your passport and COVID vaccination card ready)",
      "Apply for the Masa scholarship, then upload a screenshot of the confirmation email",
      "Physical and mental health evaluation, signed by a doctor",
      "Health insurance form",
      "Rules and Regulations, signed by you and a guardian",
      "Payment scheme form and a deposit",
    ] });
    a.essays = { verified: false, items: [], note: "The published steps don't list any essays." };
    a.aid = { program: ["Local scholarships are also available (ask Hanoar Hatzioni)"], outside: [Object.assign({}, MASA_GRANT, { amount: "$2,000 for Arevim, per Hanoar Hatzioni. Confirm 2027–28 amounts with Masa." }), FEDERATION] };
    a.fees = Object.assign({}, a.fees, { deposit: "A deposit with the payment scheme form (amount not stated)" });
    if (p.sources.indexOf("https://www.hholamit.org.il/en/arevim/") < 0) p.sources.push("https://www.hholamit.org.il/en/arevim/");
  });

  // Mechinat Galil Elyon: its 2027-28 application form for international participants (read Nov 30, 2026).
  // One form covers its year-long Hebrew mechina, the six-month Gal.il track, Shvilim and its short programs.
  const GALIL_ELYON_APP = function (p) {
    const a = p.app;
    p.operator = "Mechinat Galil Elyon";
    a.portal = { url: a.portal.url, label: "Galil Elyon application for international participants (2027–28)", parts: [
      "One online form for international participants only, for 2027–28",
      "Your details: name, gender, phone, ID or passport number, date of birth, country, city and street address, and a parent's name and email",
      "Confirm you aren't required to enlist in the IDF (a child of immigrants, not an Israeli citizen, or exempt for another reason; explain if \"Other\")",
      "Confirm you're applying as an international participant, which means applying from outside Israel and paying international tuition",
      "Pick the programs you're interested in: the year-long mechina (in Hebrew), the six-month Gal.il track (English and Hebrew), Shvilim (10 months), Heznek (2 months), the Hagshama-Hamatzpen summer camp, or just general info",
      "How you heard about Galil Elyon, your youth movement, and whether you've spoken to anyone at Yachad, Kol Ami or Galil Elyon",
      "Masa registration (masaisrael.org)",
    ] };
    a.essays = { verified: true, note: "On the application form. No word limit is given.", items: [
      { prompt: "Tell us about yourself and why you want to do a Mechina.", limit: "Required" },
    ] };
  };
  ["galil-plus", "galil", "shvilim"].forEach(function (id) { REPLY(id, GALIL_ELYON_APP); });

  // Habonim Dror Workshop: its Workshop page (read Nov 30, 2026).
  REPLY("habonim-workshop", function (p) {
    const a = p.app;
    p.blurb = "A Labor Zionist youth movement year in three parts: Shorashim at Kibbutz Ein HaShofet in the north, Anafim living on your own in Tel Aviv while volunteering with Israeli youth, and Adama as camp counselors in South Africa followed by farm work on Kibbutz Ravid. Includes a week in Poland, a World Habonim Dror gathering and a conflict seminar week in Jerusalem. Many alumni go on to work at Habonim Dror's six North American camps.";
    a.portal = { url: "https://form.jotform.com/262104123377146", label: "Workshop 77 application", parts: ["Online application (Jotform)", "Masa registration (masaisrael.org)"] };
    a.aid = { program: ["Habonim Dror subsidies and scholarships (ask through hdnaisrael.org/contact)"], outside: a.aid.outside };
    if (p.sources.indexOf("https://form.jotform.com/262104123377146") < 0) p.sources.push("https://form.jotform.com/262104123377146");
  });

  // Habonim Dror Australia's Shnat page (read Nov 30, 2026).
  REPLY("hdoz-shnat", function (p) {
    p.blurb = "Habonim Dror Australia's Socialist-Zionist movement year, about 40 participants, training leaders for the movement. You live day to day in small groups (kvutzot) that set their own culture and norms, with leadership training at the Machon LeMadrichei Chul, kibbutz living, volunteering and immersion in Israeli society.";
    p.length = "10 months (Jan 27 – Nov 26, 2027); one line on its page says 9, so confirm";
    p.app.deadlines = p.app.deadlines.concat([{ label: "Shnat info seminar", date: "2027-01-11", type: "other", note: "Jan 11–15, 2027." }]);
    p.app.portal.parts = ["Register through Masa and choose \"Shnat Hachshara – HDOZ/HDAO 2027\" from the list", "$50 Masa registration deposit (returned when you finish the program)"];
  });
  // Diaspora Yeshiva's gap year page, About, Contact and application form (read Nov 30, 2026).
  REPLY("diaspora-yeshiva", function (p) {
    const a = p.app;
    p.name = "Diaspora Yeshiva Toras Yisrael (Yeshiva-B.A. Gap Year)";
    p.base = "Mount Zion, just outside Zion Gate by the Old City, a few minutes' walk to the Kotel";
    p.blurb = "Founded in 1965 by Rabbi Mordechai Goldstein and on Mount Zion since 1967, the first yeshiva for baalei teshuva. The gap year is for male high school graduates with no Torah background up to intermediate: 2–3 learning sessions a day fitted to you, one or two of them in-depth Talmud, and one period a day can go toward an accredited B.A., at your own pace, in a year or less. Language: English.";
    p.credit = true;
    p.costText = "Yeshiva: 5,600 NIS (about $1,800) a month, including learning, a shared room and three meals a day; subsidies if needed. The B.A. adds about $12,000.";
    a.rolling = true;
    a.portal = { url: p.website, label: "Diaspora Yeshiva application (its own; not the Joint Yeshiva Application)", parts: ["Online form: passport number, Jewish birth date, your Torah background, a rabbi reference, start date, who pays tuition, and whether you need an IDF exemption", "A meeting with a rabbi"] };
    a.essays = { verified: true, items: [{ prompt: "Your Torah background.", limit: "1,000 characters max" }], note: "On the online form." };
    a.recs = { count: 1, from: "A rabbi.", note: null };
    a.interview = { required: true, format: "A meeting with a rabbi, after the online form.", note: null };
    a.deadlines = [{ label: "Rolling admissions", date: null, type: "rolling", note: "No deadline is posted. The current start is fall 2026." }];
    a.aid = { program: ["Yeshiva subsidies, if needed"], outside: a.aid.outside };
    a.decision = Object.assign({}, a.decision, { note: "If you already know which college you'll attend, ask it about the B.A. before you enroll." });
  });

  // Hashomer Hatzair's Shnat, pieced together from the movement's sites (HH Olami, Camp Shomria, Masa, the
  // Australian branch), Nov 30, 2026. No official cost or dates.
  REPLY("hashomer-shnat", function (p) {
    p.length = "8–10 months (confirm dates with the program)";
    p.blurb = "Hashomer Hatzair's movement year for its alumni after high school. It aims to let you choose, consciously, whether and how to continue in the movement, and to prepare you to lead your chapter back home. You live in a collective group (the Shnat Kvutza) with peer support and guides, studying critical thinking, Israel, politics, Judaism, group functioning and self-care, plus Hebrew, volunteering, and kibbutz and urban commune life. The movement is secular and humanistic, built on Zionism, socialism and Judaism.";
    ["https://campshomria.com/", "https://hashomerhatzair.org/"].forEach(function (u) { if (p.sources.indexOf(u) < 0) p.sources.push(u); });
  });
  // Hanoar Hatzioni's long-term programs page (read Nov 30, 2026).
  REPLY("hanoar-hatzioni", function (p) {
    p.length = "11 months";
    p.blurb = "Hanoar Hatzioni's 11-month leadership training year, only for members of the youth movement, who are picked by their local branches.";
  });

  // Aardvark (its Early Bird mailing, Nov 30, 2026): the 2027-28 Early Bird offer and the deposit terms.
  REPLY("aardvark", function (p) {
    const a = p.app;
    a.deadlines = [
      { label: "Early Bird: start the application + $5,000 deposit", date: "2026-12-15", type: "priority", note: "Start your 2027–28 application and pay the standard $5,000 deposit by Dec 15, 2026 to get a free 5–7 day international trip during the program (Italy, UAE, Ethiopia or China). For programs starting in August. Service Track: no trip; the bonus is a linens package and a SIM card with monthly data." },
      { label: "Rolling admissions", date: null, type: "rolling", note: "After the Early Bird, spots still fill on a first-come basis. Apply early." },
    ];
    a.portal = Object.assign({}, a.portal, { url: "https://aardvarkisrael.com/applynow/", label: "Aardvark application (2027–28)", parts: ["Basic information and your track first (the other forms can wait)", "Track & add-on selection", "$5,000 deposit (refundable until June 1, 2027)", "Masa registration (masaisrael.org)"] });
    a.fees = Object.assign({}, a.fees, { deposit: "$5,000 (every student pays it), 100% refundable until June 1, 2027" });
    // Per Adam (Nov 30, 2026): Aardvark's application has no essay.
    a.essays = { verified: true, items: [], note: "Aardvark's application has no essay." };
    ["https://aardvarkisrael.com/applynow/", "Aardvark Israel (Early Bird offer, Nov 30, 2026)"].forEach(function (s) { if (p.sources.indexOf(s) < 0) p.sources.push(s); });
  });

  // Derech Institute: what Derech told us in a call (Nov 2026), plus its own site's FAQ and application page.
  // Derech says no written letter is needed, only a reference it can call (its site still says "letters").
  const DERECH_SOURCE = "Derech Institute (call with the program, Nov 2026)";
  REPLY("derech-institute", function (p) {
    const a = p.app;
    p.blurb = "A Jerusalem yeshiva for motivated, wholesome students (often from NCSY) who want to grow but may not have the background for a regular yeshiva. Founded by Rabbi Brickman in the late 1990s, it builds learning skills, teaches the hows and whys of Judaism in a warm, non-judgmental atmosphere, and sets goals around each student's strengths. About 20 students a year, from public schools, day schools and yeshiva high schools, on the Ohr Somayach campus. Language: English.";
    a.portal = { url: "https://ohr.edu/forms/start.php?progid=3", label: "Derech application (on the Ohr Somayach site)", parts: ["Free application on Derech's own site (not the joint yeshiva application)", "Passport-style photo", "Passport copy (all your passports, if more than one)", "Family, Jewish background, school and medical information", "An essay of at least 300 words", "Two references Derech can call (no written letters)", "Interview: in person, or on Zoom from out of town", "Registration form and $1,500 deposit once accepted", "Masa registration (masaisrael.org)"] };
    a.essays = { verified: true, items: [{ prompt: "My Jewish educational background and how I relate to Judaism.", limit: "At least 300 words" }], note: "One essay, inside Derech's application form." };
    a.interview = { required: true, format: "In person if you can; on Zoom if you're out of town.", note: "Derech reads your application for red flags, calls your reference, then interviews you. Interviews usually run from late January to early February." };
    a.recs = { count: 2, from: "Two references, such as rabbis, NCSY directors or community leaders (not family or friends). Derech calls them; no written letters are needed.", note: "Give each one's name, address, phone and how they know you." };
    a.fees = Object.assign({}, a.fees, { application: "Free", deposit: "$1,500, nonrefundable; counts as your first tuition payment", note: "Sent to Derech's New York office with the signed registration form, after you're accepted." });
    a.aid = { program: ["Derech works with NCSY, Olami Launch, Oorah and the Jeff Seidel Student Center scholarships", "FAFSA, through Derech's joint programs with Yeshiva University and Hebrew Theological College"], outside: [MASA_GRANT, FEDERATION] };
    a.deadlines = [{ label: "Interviews", date: null, type: "other", note: "Usually late January to early February. Derech hasn't set a fixed application deadline; apply before interview season." }];
    a.decision = Object.assign({}, a.decision, { note: "Derech's admissions committee reviews your application. If you're accepted, you get a welcome email with the registration form. If you don't get an email confirming your application within a week, write to derech@ohr.edu." });
    p.costUSD = 32500;
    p.highlights = ["For NCSY and public-school students ready to grow", "About 20 students, with a tutor for each first-year", "On the Ohr Somayach campus in Jerusalem"];
    p.costText = "$32,500 tuition for the school year, per Derech's current application form, before Masa grants. Medical insurance is extra and required, and private tutoring, if Derech and your parents agree you need it, is about $2,500 more. (The FAQ on Derech's site still lists $28,500 for 2025-26.)";
    ["https://derechyeshiva.org/faqs/", "https://ohr.edu/forms/start.php?progid=3", DERECH_SOURCE].forEach(function (s) { if (p.sources.indexOf(s) < 0) p.sources.push(s); });
  });

  // ---------- Fact check, 2026-11-30 ----------
  // Each program's own site, Instagram and 2025-26 news, searched with Firecrawl. Only facts a newer
  // source contradicts are changed here; each change adds the source that shows it.
  const FIX = function (id, f) {
    REPLY(id, function (p) {
      ["base", "cities", "blurb", "costText", "costUSD", "highlights", "name", "length"].forEach(function (k) {
        if (f[k] !== undefined) p[k] = f[k];
      });
      if (f.website) {
        p.website = f.website; // an official site replaces a listing page, so the "Program listing" label goes too
        if (f.websiteLabel) p.websiteLabel = f.websiteLabel; else delete p.websiteLabel;
      }
      (f.website ? [f.website] : []).concat(f.sources || []).forEach(function (s) { if (p.sources.indexOf(s) < 0) p.sources.push(s); });
    });
  };
  // Moves
  FIX("mayanot", {
    base: "Mayanot World Center, 7 Ben Zvi Blvd., central Jerusalem (new campus, 2025)",
    blurb: "Yeshiva and Jewish study in Jerusalem. Since 2025 it has been in the new Mayanot World Center, which holds the beit midrash, library, classrooms and student dorms. Language: English with Hebrew/Torah study.",
    highlights: ["Men's yeshiva · new campus in central Jerusalem (2025)", "English with Hebrew/Torah study", "$18,000 for the South 2027 session, before Masa…"],
    sources: ["https://mayanotworldcenter.blog/contact-us/", "https://www.lubavitch.com/jerusalems-mayanot-yeshiva-opens-state-of-the-art-new-building/"],
  });
  FIX("meorot", {
    base: "Ramat Beit Shemesh (Nachal Kidron 4)",
    cities: ["beit-shemesh"],
    blurb: "Students from public school, day school and youth-movement backgrounds (NCSY, Chabad, Tribe, Batya, Oorah); beginner and advanced tracks; video interview with the co-director after applying; students come from the US, Canada and the UK. Meorot is now based in Ramat Beit Shemesh (it used to be in Har Nof). Housing: Apartments with madrichot living with the students; ask where they are now. Language: English.",
    highlights: ["Women's seminary · Ramat Beit Shemesh", "English", "Tuition not yet verified - check with the…"],
    sources: ["https://gomeorot.com/contact/", "https://gomeorot.com/faqs/"],
  });
  FIX("shaalvim-women", {
    base: "Malcha, Jerusalem (Ella Residence, 21 Hadishon St.)",
    cities: ["jerusalem"],
    blurb: "Midrasha now based at the Ella Residence in Malcha, Jerusalem (it used to be on Kibbutz Sha'alvim). Housing: Hotel-style residence. Language: English support with Hebrew Torah study.",
    website: "https://shaalvimforwomen.org/",
    highlights: ["Women's seminary · Malcha, Jerusalem", "English support with Hebrew Torah study", "$42,000 before Masa grants (2026-27 published…"],
  });
  FIX("darkaynu-men", {
    base: "Alon Shvut, on Yeshivat Har Etzion's campus (Gush Etzion)",
    highlights: ["Men's yeshiva · Alon Shvut, Gush Etzion", "English", "$45,000 before Masa grants (2026-27 published…"],
    sources: ["https://darkaynu.org.il/yeshivat-darkaynu/campus-location-men/"],
  });
  // Prices and program details
  FIX("arevim", {
    length: "9 months, September to May (current cohort: Sep 2026 – May 2027; next year's dates aren't posted)",
    costUSD: 16500,
    costText: "$16,500 before the Masa grant (Hanoar Hatzioni)",
    base: "Apartments in Tel Aviv's suburbs",
    highlights: ["Volunteer year, 4 days a week", "Hospitals, schools or welfare placements", "Apartment near Tel Aviv + ₪1,100 monthly stipend"],
    sources: ["https://www.hholamit.org.il/en/arevim/"],
  });
  FIX("maccabi", {
    base: "Rented apartments in Tel Aviv and Jerusalem",
    cities: ["tel-aviv", "jerusalem"],
    costText: "Masa now shows $19,000 for the Mar 4 – Oct 31, 2027 (southern-hemisphere) cohort; the September–June cohort's price isn't shown. Masa's 2025–26 listing was $28,500.",
  });
  FIX("eshel", {
    base: "Jewish Quarter, Old City of Jerusalem (two minutes from the Kotel)",
    blurb: "Sephardic midrasha and seminary in the Old City's Jewish Quarter. Housing: Renovated dorm rooms overlooking the Jewish Quarter. Language: English with Hebrew/Torah study.",
    costUSD: 34000,
    costText: "$34,000 for the full year, September to June ($5,000 non-refundable deposit)",
    highlights: ["Women's seminary · Old City, Jerusalem", "English with Hebrew/Torah study", "$34,000 for the full year"],
    sources: ["https://sephardicseminary.org/application/tuition-and-credits/", "https://sephardicseminary.org/about/location/"],
  });
  FIX("tlalim", {
    costText: "Masa Connect: Jerusalem cohort (Ulpan Etzion) $5,900 for 5 months from Jan 17, 2027; Tel Aviv cohort (Beit Brodetsky) $7,900 for 5 months from May 9, 2027. Ages 18-35, before the Masa grant, flights extra.",
    highlights: ["Gap year · Jerusalem for the first five months…", "English with Hebrew exposure", "5-month Hebrew cohorts from $5,900"],
    sources: ["https://masatlalim.com/connect-israel-tel-aviv/"],
  });
  FIX("amudim", {
    costText: "Previously published 2026-27 tuition: $32,850 including registration. Covers room and board (3 meals a day), all tiyulim, activities and seminars; excludes airfare, mandatory health insurance and personal expenses.",
    base: "City Center, Jerusalem (17 Hillel St.); students live in apartments in Rechavia",
    highlights: ["Women's seminary · central Jerusalem", "English", "Apartments in Rechavia, not dorms"],
    sources: ["https://www.amudimisrael.org/campus/", "https://www.amudimisrael.org/contact-us"],
  });
  FIX("ashreinu", {
    base: "Ramat Beit Shemesh Alef",
    highlights: ["Yeshiva in Ramat Beit Shemesh", "Classes average 6 students", "Tiyul every Tuesday, plus weekly chessed"],
  });
  FIX("shnat-betar", { base: "Jerusalem (Kiryat Moriah), Ariel and Tel Aviv, plus a seminar in Poland and a week at Betar's camp in Rome" });
  FIX("nativ", {
    base: "Downtown Jerusalem by Machane Yehuda (fall) → Florentin, Tel Aviv (spring)",
    website: "https://aardvarkisrael.com/nativ/",
    sources: ["https://uscj.org/usy-partners-with-aardvark-israel-for-a-gap-year-program-like-no-other/"],
  });
  FIX("torat-shraga", { base: "Yeshiva University's Israel campus, Jerusalem" });
  FIX("pninim", { name: "Pninim Bais Yaakov (PBY)", base: "Neve Yerushalayim campus, Har Nof, Jerusalem" });
  FIX("bnot-torah", { base: "27 Yam Suf St., Ramat Eshkol, Jerusalem", sources: ["https://bnottorah.com/connect/contact-us/"] });
  FIX("mercaz-hatorah", { base: "Ein Tzurim St. 17, south Jerusalem", sources: ["https://mercazhatorah.org/contact/"] });
  FIX("ateret-yerushalayim", { base: "Ramot, Jerusalem (13 Mishol Hadekalim St.)", website: "https://www.ateret.org/" });
  FIX("matisyahu", { name: "Yeshiva Matisyahu (Fischer's)" });
  // Official websites in place of listing pages (each checked live, 2026-11-30)
  FIX("aish-hatorah", { website: "https://yeshiva.aish.com/" });
  FIX("aish-gesher", { website: "https://efgmen.aish.com/" }); // aishgesher.com now forwards here
  FIX("maayanot", { website: "https://maayanotsem.com/" });
  FIX("havineini", { website: "https://havineinibaisyaakov.com/" });
  FIX("hashomer-shnat", { website: "https://www.hholami.com/shnat-hachshara" });
  FIX("dvar-yerushalayim", { website: "https://dvar.org.il/" });
  FIX("lev-aharon", { website: "https://levaharon.com/" });
  FIX("tiferes-chaim", { website: "https://www.tifereschaim.org/" });
  FIX("midrash-shmuel", { website: "https://www.midrashshmuel.org/" });
  FIX("orayta", {
    base: "Coresh St., central Jerusalem (moved from the Old City in 2026)",
    blurb: "Yeshiva for overseas students. In 2026 it moved from the Old City to a new campus on Coresh St. in central Jerusalem, near City Hall and Ben Yehuda Street. Uses the Joint Yeshiva Application.",
    highlights: ["New campus in central Jerusalem (2026)", "Six Gemara shiur levels", "Shabbatot in communities around Israel"],
    sources: ["https://www.orayta.org/contact-us.html", "https://www.instagram.com/p/DezFZcvO1UQ/"],
  });

  // ---------- The two joint applications, read page by page (Nov 30, 2026) ----------
  // These run after every reply above, so they apply to each school on the joint application.
  const docs = function (list) { return list.map(function (d) { return { name: d[0], note: d[1], isPassport: !!d[2] }; }); };
  // (Yeud is left out: it isn't on applytosem.org's current list. Audit, Nov 30, 2026.)
  const onSem = function (p) { return ["michlalah", "yeud"].indexOf(p.id) < 0 && /Joint Sem/i.test(p.app.portal.label + " " + JSON.stringify(p.app.deadlines)); };
  const JSA_APPLY = function (p) {
    p.app = JSON.parse(JSON.stringify(p.app));
    const a = p.app;
    a.rolling = false;
    a.deadlines = [{ label: "Joint Seminary Application", date: "2026-12-06", type: "regular", note: "Sunday, Dec 6, 2026. You can edit a submitted application until then, and the seminaries see the changes. Applying late: ask the seminary first; if it agrees, you can still apply through the site." }];
    a.portal = { url: "https://www.applytosem.org/", label: "Joint Seminary Application (applytosem.org)", parts: [
      "One application for 21 seminaries: apply to as many as you like, and add more later (each one sees your other schools)",
      "Fill it in yourself, in your own name, after verifying a personal email (not a school one)",
      "Personal info, picture, passport scan, birth certificate, family details, education, extracurriculars, references, family in Israel, essay, medical info, signatures",
      "$10 site fee, then $125 to each seminary",
      "Each seminary's own interview",
      "Masa registration (masaisrael.org)",
    ] };
    a.essays = { verified: true, note: "Both are written inside the Joint Seminary Application. A resume is optional.", items: [
      { prompt: "Personal statement: a short autobiographical sketch (your family, community, fun facts, anything not covered elsewhere).", limit: "Up to 250 words" },
      { prompt: "Personal essay, in English or Hebrew, on one of: A crucial moment in your life: would you go back and change it? Why or why not, and how? · A time your religious identity was challenged: how did you respond, and would you respond the same way today? · A quotation that captures the \"essential you,\" and why. · The person or event that most influenced your Jewish development.", limit: "Choose one; no word limit listed" },
    ] };
    a.recs = { count: 2, from: "At least two referees (a third is optional). You give each one's name, position, phone, email and relationship, and the site emails them to write the letter online.", note: "You choose once, for every school, whether to waive your right to read the letters. You can add your guidance counselor's email so they hear when letters arrive." };
    a.fees = Object.assign({}, a.fees, { application: "$125 per seminary, paid to each school, plus a one-time $10 site fee (non-refundable)", note: "The site fee doesn't take Amex or Diners. Disputing the charge cancels the application, and reopening it costs $50." });
    a.documents = docs([
      ["High school transcript (and college, if any)", "Your high school usually uploads it straight into the system. UK students: GCSE results or predicted A-levels."],
      ["Medical form", "Download it from the site, have a doctor fill it in, then upload it. Some seminaries won't review an application without it."],
      ["Medical questionnaire", "In the application: diet, allergies, chronic conditions, mental health history, medications and hospitalizations."],
      ["Passport scan (the 2 main pages)", "Not needed for the first submission; enter N/A for the number until you have it. Masa: valid at least 6 months after entry and throughout your stay.", true],
      ["Birth certificate", "Uploaded in the application. Also needed for the A/2 visa."],
      ["Recent photo", "Uploaded in the application."],
      ["Signatures from you and a parent or guardian", "In the application."],
      ["Masa registration confirmation", "Needed to receive the Masa grant."],
    ]);
    if (p.sources.indexOf("https://www.applytosem.org/") < 0) p.sources.push("https://www.applytosem.org/");
  };
  programs.filter(onSem).forEach(JSA_APPLY);

  // The Joint Yeshiva Application (yeshivaapplication.org): 24 men's yeshivot.
  const JYA_FEE = { reishit: "$0", "torat-shraga": "$110", "yishrei-lev": "$125", orayta: "$150", "mevaseret-zion": "$175" };
  const JYA_EXTRA = {
    "eretz-hatzvi": ["Which colleges you're applying to."],
    "har-etzion": ["Details of your past trips to Israel.", "Which colleges you're applying to."],
    hakotel: ["What interests you about Hakotel? (required)", "Optional: alumni you know, friends you'd like to room with, and friends you'd like as a chavrusa."],
    kby: ["Family members who attended KBY, and their years.", "Why KBY?", "The name of your 12th-grade Rebbe."],
    ashreinu: ["One paragraph: why Ashreinu?", "Also required: other yeshivot you're applying to, colleges, plans for this summer and after Israel, medical or personal issues, any neurological or neurodevelopmental diagnosis or ASD, past Israel visits, whether you'll apply for financial aid, and how you heard about Ashreinu.", "Optional: your Jewish background (schools, camps, youth groups, trips), achievements, and interest in the Pre-Army Mechina Track."],
  };
  // (Ohr David isn't on the joint application's school list; Mevaseret Zion is. Audit, Nov 30, 2026.)
  const onJya = function (p) { return ["derech-institute", "ohr-david"].indexOf(p.id) < 0 && (p.id === "mevaseret-zion" || /Joint Yeshiva Application|yeshivaapplication\.org/i.test(p.app.portal.label + " " + p.app.portal.url)); };
  const JYA_APPLY = function (p) {
    p.app = JSON.parse(JSON.stringify(p.app));
    const a = p.app;
    a.rolling = false;
    a.deadlines = [{ label: "Joint Yeshiva Application", date: "2027-01-10", type: "regular", note: "The site's home page says Sunday, Jan 10, 2027 at 23:59 Pacific (Jan 11, 9:59 Israel time); its instructions page says Jan 11 and its school list says Jan 15, 2027. Plan on Jan 10, and ask admin@yeshivaApplication.org which is right. After the deadline, you can still apply if the yeshiva agrees." }];
    a.portal = { url: "https://www.yeshivaapplication.org/", label: "Joint Yeshiva Application (yeshivaapplication.org)", parts: [
      "One application for 24 yeshivot: apply to as many as you like",
      "Fill it in yourself, in your own name, after verifying a personal email (not a school one)",
      "The main essay, uploaded in Document Uploads, plus any questions this yeshiva adds",
      "At least 2 references, emailed by the system",
      "Each yeshiva's own application fee (it won't review you until you pay)",
      "Masa registration (masaisrael.org)",
    ] };
    a.essays = { verified: true, note: "The main essay is the same for every yeshiva on the joint application." + (JYA_EXTRA[p.id] ? " This yeshiva adds its own questions." : ""),
      items: [{ prompt: "Why do you want to learn in Israel?", limit: "Uploaded as a document" }].concat((JYA_EXTRA[p.id] || []).map(function (q) { return { prompt: q, limit: "Yeshiva's own question" }; })) };
    a.recs = { count: 2, from: "At least two references (up to four): you give each one's name, position, phone and email, and the system emails them.", note: "You get an email as each one arrives, and your main page shows the count. There's an optional field for an Israel guidance counselor." };
    a.fees = Object.assign({}, a.fees, { application: (JYA_FEE[p.id] || "$100") + " (paid to the yeshiva" + (JYA_FEE[p.id] ? ")" : "; $100 at most yeshivot on the joint application)"), note: "By card or check; some yeshivot take only one. Payments can take a few days to show, especially near the deadline." + (p.id === "hakotel" ? " To pay by check, or as a UK student, email office@hakotel.org.il." : "") });
    a.documents = docs([
      ["High school transcript", "Your school usually uploads it through its own access; ask your guidance counselor."],
      ["Medical form", "Download it from the site and have a doctor sign it. Due by the deadline."],
      ["Passport scan", "You can submit without it and enter N/A for the number until you have one. Masa: valid at least 6 months after entry and throughout your stay.", true],
      ["Birth certificate scan", "Uploaded in the application. Also needed for the A/2 visa."],
      ["Passport or yearbook photo", "Uploaded in the application."],
      ["Masa registration confirmation", "Needed to receive the Masa grant."],
    ]);
    if (p.id === "lev-hatorah") a.decision = Object.assign({}, a.decision, { note: "Lev HaTorah follows the MIPAC guidelines: once it accepts you, it holds your place until an agreed date in March (its page still shows a 2017 date, so ask)." });
    if (p.sources.indexOf("https://www.yeshivaapplication.org/") < 0) p.sources.push("https://www.yeshivaapplication.org/");
  };
  programs.filter(onJya).forEach(JYA_APPLY);

  // Israel XP at Bar-Ilan: its 2027-28 application form (read Nov 30, 2026).
  (function (p) {
    const a = p.app;
    a.portal = { url: p.website, label: "Israel XP application (2027–28 school year form)", parts: ["Personal and family information (including passport number and Social Security number; enter 0 if you don't have them yet)", "Academic information: schools, GPA and SAT/ACT scores (0 if not taken yet)", "Two references", "Optional attachments (resume, test scores, anything helpful)", "$180 application fee (Visa or MasterCard)", "Masa registration (masaisrael.org)"] };
    a.essays = { verified: true, items: [], note: "The form has no essay. It asks how you heard about Israel XP, what other gap year programs you're considering, and about NCSY and summer camp." };
    a.recs = { count: 2, from: "At least one rabbi or youth advisor and one Israel advisor or teacher. You give their name and email.", note: "Israel XP contacts them for a short online survey, or they can send a letter instead." };
    a.fees = Object.assign({}, a.fees, { application: "$180" });
  })(programs.find(function (p) { return p.id === "bar-ilan-xp"; }));

  // ---------- Program audit, Nov 30, 2026 (Kibbutz Ulpan to Ziv) ----------
  // From myisraelgapyear-data-update.md: each program's official site, application forms read in a browser,
  // and the joint applications. Directory-only facts (israelcentralstation.com, masaisrael.org,
  // mechinot.org.il) only fill empty fields. "Not found" never replaces a value.
  const AUD = function (id, urls, fn) {
    REPLY(id, function (p) {
      fn(p, p.app);
      (urls || []).forEach(function (u) { if (p.sources.indexOf(u) < 0) p.sources.push(u); });
    });
  };
  const site = function (p, url) { p.website = url; delete p.websiteLabel; };
  const essays = function (a, items, note) { a.essays = { verified: true, items: items, note: note || null }; };
  const fees = function (a, f) { a.fees = Object.assign({}, a.fees, f); };
  const dl = function (label, date, type, note) { return { label: label, date: date, type: type, note: note || null }; };

  // Joint applications the audit confirmed (run first, so the fixes below win).
  ["maayanot", "machon-maayan", "midreshet-amit", "harova", "tehillah", "torat-chessed", "eshel", "shaalvim-women", "tiferet-center"].forEach(function (id) {
    AUD(id, [], function (p) { JSA_APPLY(p); });
  });
  ["mitzpe-yericho", "moreshet-yerushalayim"].forEach(function (id) { AUD(id, ["https://www.yeshivaapplication.org/school-list.asp"], function (p) { JYA_APPLY(p); }); });

  // ---- Part 1: application route and deadline fixes ----
  AUD("michlalah", ["https://www.michlalahmachal.com/apply", "https://machal.michlala.edu/machal/regMachal/Application/MachalRegister/ReadMe"], function (p, a) {
    a.deadlines = [
      dl("Application and all documents", "2026-12-01", "regular", "Tuesday, Dec 1, 2026. Documents are due a week before your interview or by Dec 1, whichever is earlier."),
      dl("Entrance exam", "2026-12-02", "other", "Wednesday, Dec 2, 2026, given internationally."),
    ];
    a.portal = { url: "https://machal.michlala.edu/machal/regMachal/Application/MachalRegister/ReadMe", label: "Michlalah online application", parts: [
      "Online application with an account (tabbed forms)",
      "Uploads: personal statement, passport copy, passport-style photo, SAT/ACT or O/A-Level record (optional), medical form, immunization record, mental/emotional/social health form, medical affirmation",
      "Sent by others to michlalahusa@aol.com as PDFs: a principal recommendation, a second recommendation from a teacher, Hebrew and English transcripts",
      "$150 non-refundable application fee, paid on the first tab",
      "Entrance exam (Dec 2, 2026) and an in-person interview",
    ] };
    essays(a, [{ prompt: "Personal statement (put your name and school on the first page).", limit: "Upload" }], "The form gives no topic or word limit.");
    a.recs = { count: 2, from: "Your principal (a chart plus a Hebrew form) and one teacher. They email them to michlalahusa@aol.com.", note: null };
    a.interview = { required: true, format: "In person in the US, Canada or England, from mid-December. Zoom only if in person is impossible.", note: null };
    fees(a, { application: "$150, non-refundable" });
    p.base = "Bayit Vegan, Jerusalem (Michlalah campus)";
  });
  AUD("drisha", ["https://learn.drisha.org/yeshivat-drisha-application/", "https://yeshivat.drisha.org/en/programs/overseas/"], function (p, a) {
    a.rolling = false;
    a.deadlines = [dl("Application", "2026-12-06", "regular", "The 2027-28 form says Dec 6; the program page still says Dec 1. Apply by Dec 1 to be safe.")];
    a.portal = { url: "https://learn.drisha.org/yeshivat-drisha-application/", label: "Yeshivat Drisha application (its own form)", parts: [
      "Its own online form (not the joint seminary application); you can save and come back",
      "Schools, SAT/ACT scores, Israel trips, summers, activities, jobs, and the colleges and Israel programs you're applying to",
      "Required photo and high school transcript",
      "2 recommendations, at least one from a teacher or administrator at your school",
      "Interview, on Zoom or in person, with a chavruta part",
      "$50 application fee",
    ] };
    essays(a, [
      { prompt: "Why Drisha?", limit: "150-200 words" },
      { prompt: "Your goals for the year, and the challenges you expect.", limit: "150-200 words" },
      { prompt: "Choose one: Torah learning you've done outside school, or your most meaningful tefillah.", limit: "150-200 words" },
      { prompt: "An essay on the Pirkei Avot 6:2 prompt or a Torah text meaningful to you (or attach your Joint Seminary Application essay).", limit: "450-600 words" },
    ], "Copied from the 2027-28 application form.");
    a.recs = { count: 2, from: "At least one from a teacher or administrator at your current school, through Drisha's recommendation form.", note: null };
    a.interview = { required: true, format: "On Zoom or in person with Rabbanit Yael Shimoni; includes a chavruta part.", note: "Scheduled late December or early January." };
    fees(a, { application: "$50", deposit: "$3,500 non-refundable registration fee, due Feb 16 (part of the $25,000 total)" });
    a.decision = Object.assign({}, a.decision, { release: "2027-02-15", note: "Acceptance letters go out Feb 15; you have one week to respond and register." });
  });
  AUD("midreshet-ora", ["https://www.midreshetora.com/apply", "https://www.midreshetora.com/location"], function (p, a) {
    a.rolling = false;
    a.deadlines = [dl("Application", "2026-12-06", "regular", "Sunday, Dec 6, 2026.")];
    a.portal = { url: "https://forms.zohopublic.com/sabrinamidres1/form/MidreshetOraApplicationForm/formperma/iXeofEtIW7EM2uiFta8WUrJVgiF4XaMXod3zgOeZDfU", label: "Midreshet Ora application (2027-28)", parts: [
      "Its own 10-page online form",
      "Uploads: passport photo, birth certificate, high school transcript, color photo, physician-signed medical exam form",
      "Schools, GPA, SAT/ACT/GCSE (optional), activities, work, colleges, summers and Israel visits",
      "2 references (the system emails them after you submit)",
      "Student and parent signed declarations",
      "$125 application fee, paid separately by link",
    ] };
    essays(a, [{ prompt: "Autobiographical sketch.", limit: "Required" }, { prompt: "An extra essay.", limit: "Optional" }], "From the 2027-28 form.");
    a.recs = { count: 2, from: "Two references; the system emails each one a form.", note: null };
    fees(a, { application: "$125, non-refundable (paid by a separate Airwallex link)", note: "Deposits are generally non-refundable unless stated otherwise in writing." });
    p.base = "15 Agrippas St., Jerusalem (by the Machane Yehuda shuk)";
  });
  AUD("pninim", ["https://pninimseminary.com/wp-content/uploads/2026/11/PBY-Application-2027-2028.pdf"], function (p, a) {
    a.rolling = false;
    a.deadlines = [dl("Application", "2026-12-21", "regular", "Dec 21, 2026. Mailed after that, the fee is $250.")];
    a.portal = { url: "https://pninimseminary.com/wp-content/uploads/2026/11/PBY-Application-2027-2028.pdf", label: "Pninim paper application (2027-28 PDF)", parts: [
      "Paper PDF application: email it to pninimoffice@gmail.com AND mail a paper copy to Pninim Application Office, 1439 Read Place, Lakewood, NJ 08701 (it's processed once the mail arrives)",
      "2 recent photos with your name on the back",
      "2 recommendation letters from school (a teacher or the principal)",
      "Most recent report card or transcript",
      "Application fee: $150 ($250 if mailed after Dec 21, 2026)",
    ] };
    essays(a, [{ prompt: "Your reasons for wanting to learn in Pninim, and your goals.", limit: "On the form" }, { prompt: "A brief personal biography.", limit: "On the form" }], "From the 2027-28 application PDF.");
    a.recs = { count: 2, from: "Teacher or principal at your school.", note: null };
    fees(a, { application: "$150 ($250 if mailed after Dec 21, 2026)" });
  });
  AUD("toras-chaim", ["https://www.ytchaim.com/application.html", "https://www.ytchaim.com/faq.html"], function (p, a) {
    a.rolling = false;
    a.deadlines = [dl("Application", "2027-01-15", "regular", "Jan 15, 2027. Later applicants aren't guaranteed a farher.")];
    a.portal = { url: "https://www.ytchaim.com/application.html", label: "Toras Chaim application (2027-28)", parts: [
      "Online form, for first-year beis medrash applicants only",
      "Passport details, family, shul and Rav, medical information, an emergency contact (preferably in Israel)",
      "Up to 3 previous yeshivos, 2 Rebbeim as references, camp positions for the past 2 summers",
      "Uploads: passport-style photo (required), your Rebbe's letter of recommendation, 11th and 12th grade transcripts",
      "$175 application fee, paid by card in the form",
      "Farher at the end of January or early February",
    ] };
    a.interview = { required: true, format: "A farher at the end of January or early February.", note: null };
    a.recs = { count: 2, from: "Two Rebbeim as references, plus a letter from your Rebbe.", note: null };
    fees(a, { application: "$175", deposit: "$500 registration fee, non-refundable" });
    // Its FAQ: the yeshiva does not qualify for Masa, so no Masa grant.
    a.aid = { program: ["Local shul discretionary funds, your 12th-grade Rebbi, the Alisa Fund (per the yeshiva)"], outside: [FEDERATION] };
    a.documents = DOCS_STANDARD.filter(function (d) { return !/Masa/.test(d.name); }).map(function (d) { return Object.assign({}, d); });
  });
  AUD("ohr-david", ["https://www.ohrdavid.org/"], function (p, a) {
    a.rolling = null;
    a.deadlines = [dl("Application", null, "other", "Ohr David uses its own form, not the Joint Yeshiva Application. No deadline is posted.")];
    a.portal = { url: "https://app.givesuite.com/v2/preview/hYZqK6PU2v9gVuhVM8ay", label: "Ohr David application (its own form)", parts: [
      "One-page online form: school year, your details and a current photo",
      "Family details, family shul and its Rav",
      "Current yeshiva and magid shiur, schools, self-rated Gemara/Tanach/Hebrew, what you've learned in the last 2 years",
      "Activities, camps, hobbies, youth groups",
      "2 references (name, position, email, phone)",
    ] };
    a.essays = { verified: true, items: [], note: "The form has no essay." };
    a.recs = { count: 2, from: "Two references.", note: null };
    fees(a, { application: null });
  });
  AUD("tiferet-tj", ["https://www.yeshivatiferet.com/apply.html", "https://www.jotform.com/form/262866475060463"], function (p, a) {
    a.deadlines[0].note = a.deadlines[0].note + " Tiferet's own 2027-28 form (jotform.com/form/262866475060463) lists a $75 fee and a March 20 deadline, so ask the office which applies.";
  });
  AUD("mtva", ["https://mtvaisrael.org/apply/", "https://app.tvaisrael.org/intro.asp"], function (p, a) {
    a.rolling = false;
    a.deadlines = [
      dl("Early deadline", "2026-11-01", "priority", "Applying by Nov 1 took $25 off the fee."),
      dl("Applications close", "2026-12-06", "regular", "Interviews are scheduled in December, after the deadline."),
    ];
    a.portal = Object.assign({}, a.portal, { label: "MTVA application (2027-28, its own portal)", parts: [
      "Own online form, about 20 minutes, in your own name with your personal email",
      "Recent photo and school transcript",
      "Names and emails of 2 teachers or mentors who will recommend you",
      "Your Israel guidance advisor's name and email",
      "Medical form completed with your doctor, and a parent signature",
      "Application fee: $100 through Oct 31, $125 after",
      "Interview in December",
    ] });
    a.recs = { count: 2, from: "Two teachers or mentors (names and emails).", note: null };
    a.interview = { required: true, format: "In December; the office contacts you to schedule it.", note: null };
    fees(a, { application: "$100 through Oct 31, $125 after", note: "Tuition refund: full before June 1; 75% after June 1; 50% from the second week of the semester to Jan 1; after that at the administration's discretion." });
    p.length = "10 months: group flight Aug 24, 2026; banquet Jun 14, 2027 (dorms close Jun 15)";
  });
  AUD("tomer-devorah", ["https://www.tomerdevorah.net/apply/"], function (p, a) {
    a.essays.note = a.essays.note + " (The joint application's instructions page lists one essay; Tomer Devorah's own page, which still shows Dec 1, 2024, asks a $100 fee by check.)";
    a.interview = { required: true, format: "The office contacts your school to arrange it after your application is processed.", note: null };
  });
  AUD("mercaz-hatorah", ["https://mercazhatorah.org/apply-to-mercaz-hatorah/", "https://mercazhatorah.org/faqs/"], function (p, a) {
    a.portal = { url: "https://mercazhatorah.org/apply-to-mercaz-hatorah/", label: "Mercaz HaTorah application", parts: [
      "Online form (no login): your details, parents, current and previous yeshivos and Rebbeim, camps, shul and Rav",
      "Recent photo and official yeshiva high school transcript",
      "Recommendation letters (optional upload)",
      "$250 non-refundable application fee, by card",
      "Second- and third-year students email the Jerusalem office first",
    ] };
    a.essays = { verified: true, items: [], note: "The form has no essay." };
    fees(a, { application: "$250, non-refundable" });
    p.costText = "$250 non-refundable application fee. No tuition is listed; it comes with the registration form after acceptance.";
    p.length = "A three-year program; new talmidim start each Elul";
  });
  AUD("aderes-hatorah", ["https://www.adereshatorah.com/application"], function (p, a) {
    p.costUSD = 32000;
    p.costText = "$32,000 for 2027-28 (official application) · $150 non-refundable application fee";
    a.portal = { url: "https://www.adereshatorah.com/application", label: "Aderes HaTorah application", parts: [
      "Online form: First Year or Second/Third Year Beis Medrash, parents, siblings, shul and Rav, schools with grades, summers 2024-2026, health questions",
      "Current photo and passport scan",
      "1 required reference (preferably a Rebbe or Mechanech; up to 3) and 1 uploaded recommendation letter",
      "$150 non-refundable application fee",
    ] };
    essays(a, [{ prompt: "Why are you interested in attending Yeshiva Aderes Hatorah?", limit: "Short answer, required" }], "From the application form.");
    a.recs = { count: 1, from: "One reference (preferably a Rebbe or Mechanech) plus one uploaded letter of recommendation.", note: null };
    fees(a, { application: "$150, non-refundable" });
    p.base = "26 Shmuel Hanavi, Jerusalem";
  });
  AUD("year-course", ["https://www.youngjudaea.org/tuition", "https://www.youngjudaea.org/yc-faq"], function (p, a) {
    a.rolling = true;
    a.deadlines = [
      dl("Early Action", "2026-12-15", "priority", "Apply by Dec 15, 2026 for the lower tuition ($32,100). The first $5,000 payment is due Jan 1, 2027."),
      dl("Financial aid application", "2027-02-15", "other", "Young Judaea's need-based aid; your Year Course application must be complete first."),
      dl("Standard admission", "2027-06-01", "regular", "Rolling until Jun 1, 2027 ($33,600)."),
    ];
    essays(a, [{ prompt: "An autobiographical essay.", limit: "No limit listed" }], null);
    a.recs = { count: 2, from: "Two references.", note: null };
    a.interview = { required: true, format: "Completed applications are interviewed.", note: null };
    fees(a, { deposit: "No deposit as such: payments are $5,000 by Jan 1, 2027, $6,000 by Mar 1, $8,000 by Jun 1 and the balance by Aug 1", note: "If you aren't accepted, everything but the $100 fee is refunded. Cancel before Jun 1, 2027 and you lose only the $100." });
    p.costText = "$32,100 early action / $33,600 standard (2027-28) · semester $16,900. The tuition page doesn't say whether this is before or after Masa.";
    a.decision = Object.assign({}, a.decision, { note: "Section placements usually come out in June. College credit (Hebrew College, up to 30 credits) is opt-in on the application and needs a 2.0+ GPA." });
  });

  // ---- Part 1: cost and length fixes ----
  AUD("mayanot", ["https://mayanot.chabadsuite.net/application", "https://mayanot.edu/mens-campus/"], function (p, a) {
    p.costUSD = 29000;
    p.costText = "Post-High School Program 2026-27: $29,000 including tuition, room and board ($18,000 is the adult Year Program; a semester is $9,000).";
    p.length = "Post-High School Program: Aug 25, 2026 - Jun 13, 2027";
    a.rolling = true;
    a.deadlines = [dl("Rolling admissions", null, "rolling", "Apply at least two weeks before the program starts; decisions within 14 business days of a complete application.")];
    a.portal = { url: "https://mayanot.edu/application/", label: "Mayanot application", parts: [
      "Online application: program and semester, parents, Jewish background, health questions, Hebrew self-rating, housing choice",
      "Recent digital photo and your most recent report card",
      "Two non-parent references (each emailed a form) plus a recommendation from your principal or head of Jewish Studies",
      "$75 application fee",
    ] };
    essays(a, [
      { prompt: "Your current occupation, passions and interests.", limit: "Short answer" },
      { prompt: "Setbacks you have faced.", limit: "Short answer" },
      { prompt: "Your motivations and goals for studying at Mayanot.", limit: "300-400 words" },
    ], "From the application form.");
    a.recs = { count: 3, from: "Two non-parent references plus your principal or head of Jewish Studies.", note: null };
    fees(a, { application: "$75" });
    p.credit = true;
  });
  AUD("tau-eli", ["https://international.tau.ac.il/eli-gap-year", "https://international.tau.ac.il/refund_policy"], function (p, a) {
    p.costUSD = 28000;
    p.costText = "$14,000 per semester or $28,000 for the full year, including housing, insurance, tours, activities and academic credit.";
    a.rolling = true;
    a.deadlines = [dl("Spring 2027", null, "rolling", "Registration is open for Spring 2027 only, on a rolling basis.")];
    a.portal = { url: "https://international.tau.ac.il/apply-to-international-programs-at-tel-aviv-university", label: "TAU Applications Portal", parts: [
      "Inquiry form, then the TAU Applications Portal",
      "Official final (or interim) transcript sent by your school, and a copy of your diploma",
      "One-page CV with activities",
      "2 letters of recommendation (at least 1 academic)",
      "Valid passport; English proof for non-native speakers; SAT/ACT optional",
      "Application fee (amount not shown); interview by invitation",
    ] };
    essays(a, [{ prompt: "A leader who inspires you.", limit: "300-350 words" }], "From the Application Requirements tab.");
    a.recs = { count: 2, from: "At least one academic.", note: null };
    a.interview = { required: null, format: "By invitation.", note: null };
    fees(a, { note: "Cancelling costs $500, plus the confirmation fee." });
  });
  AUD("harova", ["https://en.harova.org/tuition-and-financial-aid/", "https://en.harova.org/how-to-apply-1/", "https://en.harova.org/timetable/"], function (p, a) {
    p.costUSD = null;
    p.costText = "Tuition 2026-27: 130,500 NIS. Financial aid on request for accepted students.";
    p.israeliPeers = "some";
    fees(a, { deposit: "Non-refundable deposit (amount not stated)", note: "Refunds (minus the deposit): full before the start, 75% by end of September, 50% through the first semester, 25% through February, none from March 1." });
  });
  AUD("lindenbaum", ["https://www.midreshet-lindenbaum.org.il/tuition-and-scholarships/", "https://www.midreshet-lindenbaum.org.il/the-application-process/", "https://www.midreshet-lindenbaum.org.il/israeli-integration/"], function (p, a) {
    p.costUSD = null;
    p.costText = "128,000 NIS for 2026-27, including medical insurance, 3 meals a day in session, shabbatot and all trips except the optional Poland trip. Need-based scholarships.";
    p.israeliPeers = "integrated";
    a.interview = { required: true, format: "At your school or on Zoom, after you apply. No preparation needed; you learn a topic together.", note: null };
    a.decision = Object.assign({}, a.decision, { release: "2027-02-21", commit: "2027-02-25", note: "Decisions go out Sunday, Feb 21, 2027; register by Thursday, Feb 25, 11:59pm Israel time." });
  });
  AUD("machon-meir", ["https://machonmeir.net/learn-live-connect/", "https://machonmeir.net/"], function (p, a) {
    p.costText = p.costText + ". Unverified: Machon Meir's own page lists 'Full Studies, Room & Board - $850' and '$500 without dorm', with no time unit, and no $12,500 figure.";
    p.israeliPeers = "some";
    p.base = "Sderot HaMe'iri 2-4, Kiryat Moshe, Jerusalem (dorms next to the main building)";
  });
  AUD("toras-simcha", ["https://torassimcha.org/apply-now/", "https://torassimcha.org/wp-content/uploads/2026/06/Application-2026.pdf"], function (p, a) {
    p.costText = "$18,000 per year on the apply page; the 2026 application PDF says $21,000. Limited scholarships. Confirm with the yeshiva.";
    a.portal = { url: "https://torassimcha.org/apply-now/", label: "Toras Simcha application", parts: ["Online form, or the PDF emailed to ytsenrollment@gmail.com", "Student and parent details, schools, Rebbeim as references, medical questions, signatures"] };
    essays(a, [{ prompt: "Why you want to learn at Toras Simcha.", limit: "Short answer" }, { prompt: "What you learned last year in Iyun and Bekius.", limit: "Short answer" }], "From the 2026 application.");
  });
  AUD("shnat-netzer", ["https://www.netzer.org.au/shnat", "https://wupj.org/shnat-netzer/application/"], function (p, a) {
    p.length = "6-10 months, January to October (Long maslul adds summer at URJ camps; Short maslul is January to June)";
    a.portal = { url: "https://wupj.org/shnat-netzer/application/", label: "Shnat Netzer application (WUPJ)", parts: [
      "Online form (create an account; you can save and return)",
      "A personal essay, uploaded",
      "References (download the form; letters sent back by email or post)",
      "Signed Code of Conduct and Mental Health Policy, and a medical exam form from your doctor",
      "Masa registration, then a Statement of Participation",
      "Online interview after the application is complete",
    ] };
    essays(a, [{ prompt: "A personal essay.", limit: "No limit listed" }], null);
    a.interview = { required: true, format: "Online, after the application is complete.", note: null };
  });

  // ---- Part 1: gender, orientation and location fixes ----
  AUD("ruach-hanegev", ["https://www.ruachhanegev.org/gap-year", "https://form.jotform.com/213396272520453"], function (p, a) {
    p.gender = "men";
    a.portal = { url: "https://www.ruachhanegev.org/apply", label: "Ruach HaNegev application", parts: ["Online form: personal, passport and family details; schools, GPA, plans after the year; activities and camps; medical history; 2 emergency contacts in Israel", "2 references (up to 4)", "Uploads: photo, high school transcripts, personal essay"] };
    essays(a, [{ prompt: "What do I want to gain from my year in Israel?", limit: "Upload" }], "From the application form (its title still says 2021/22).");
    a.recs = { count: 2, from: "Two references (up to four).", note: null };
    a.deadlines = [dl("Scholarship deadline", null, "other", "Up to $2,500 in scholarships for applications in before February 25.")];
  });
  AUD("ohrsom", ["https://ohrsomstudent.com/gap-year"], function (p, a) {
    p.blurb = p.blurb + " Men and women are in separate cohorts.";
    a.portal = { url: "https://wa.me/27795249617", label: "Start on WhatsApp (no forms)", parts: ["Ohrsom has no online application: you start with a WhatsApp conversation and ask for the brochure and fee sheet"] };
  });
  AUD("telem-jaffa", ["https://www.hamechina.org.il/en.html", "https://www.hamechina.org.il/faq.html"], function (p, a) {
    p.orientation = "reform";
    p.base = "Jaffa: one building between the markets, Florentin and the beach (rooms of 4-6)";
    p.length = "Mid-August to June (about 10 months)";
  });
  AUD("tiferes-chaim", ["https://www.tifereschaim.org/contact-us", "https://www.tifereschaim.org/application"], function (p, a) {
    p.base = "18 King David St., Jerusalem";
    a.portal = { url: "https://www.tifereschaim.org/application", label: "Tiferes Chaim application", parts: ["Online form: contact details, birth details, health questions, parents, shul, summers", "Clear recent photo", "1 reference required, 2 more optional; also your local rabbi"] };
    a.recs = { count: 1, from: "One reference required (two more optional), plus your local rabbi's name and phone.", note: null };
    p.length = "Year; you can start in Elul, Cheshvan or Iyar";
  });
  AUD("darkaynu-women", ["https://darkaynu.org.il/campus-location/", "https://darkaynu.org.il/apply/"], function (p, a) {
    p.base = "Arnona, Jerusalem (51 Leib Yaffe)";
  });
  AUD("kol-ami", ["https://www.kolami.org.il/faq", "https://www.kolami.org.il/our-campuses", "https://www.kolami.org.il/payments"], function (p, a) {
    p.base = "Branches: Kiryat Ye'arim Youth Village, Kibbutz Bachan (all English), Ibim near Sderot, Kibbutz Afikim (all English), Beit Rimon and Migdal Oz";
    p.length = "6-month core, end of August to end of February, plus an optional internship of 3+ months (Perek Bet)";
    a.portal = Object.assign({}, a.portal, { url: "https://lln.tfaforms.net/1252/?tfa_8872=0011r00002GcOHL", parts: ["Choose a campus first, then the online form", "Headshot with a white background", "Your Jewish background, Hebrew level and observance", "Interview with the campus you choose", "US$1,000 non-refundable deposit at registration"] });
    a.interview = { required: true, format: "With the campus you choose.", note: null };
    fees(a, { deposit: "US$1,000 at registration, non-refundable" });
  });
  AUD("orayta", ["https://www.orayta.org/about/faqs.html"], function (p, a) {
    p.base = p.base + ". (Orayta's FAQ still places it in the Old City overlooking the Kotel; confirm.)";
    p.credit = true;
  });

  // ---- Part 1: website links ----
  [["shapells", "https://www.shapells.org/"], ["tavor", "https://www.tavor.org.il/programs/mechina"], ["matisyahu", "https://fischersyeshiva.com/"],
   ["toras-moshe", "https://nermichoel.org/contact/index"], ["bais-dovid", "https://beisdovid.com/"], ["bais-yisrael", "https://yeshivasbaisyisroel.org/"],
   ["chosein-yehoshua", "https://yeshivascy.org/"], ["nesivos-ahron", "https://nesivosyeshiva.com/"], ["birkat-moshe", "https://www.ybm.org.il"],
   ["hakotel", "https://hakotel.org.il/english/"], ["mikdash-melech", "https://yeshivatmikdashmelech.shulcloud.com/about.html"], ["shaalvim", "https://yeshivatshaalvim.org/"],
   ["ziv-sherut", "https://sherut-leumi.co.il/national-service-in-israel-from-the-diaspora/"]].forEach(function (x) {
    AUD(x[0], [x[1]], function (p) { site(p, x[1]); });
  });

  // ---- Part 1: living with Israelis (official sources) ----
  [["machon-maayan", "some", "https://machonmaayan.org/campus-2/"], ["midreshet-amit", "some", "https://www.midreshetamit.org/about"],
   ["migdal-oz", "integrated", "https://skamigdaloz.org/en/accommodations-and-security/"], ["torat-chessed", "some", "https://toratchessed.com/about-mtc/"],
   ["nishmat", "integrated", "https://nishmat.co.il/en/program/shana-baaretz/"], ["shvilim", "integrated", "https://www.shvilim-gap-year.com/program"],
   ["eretz-hatzvi", "some", "https://eretzhatzvi.org/learning-outside-the-beit-midrash/"], ["hakotel", "integrated", "https://hakotel.org.il/english/student-life/faq/"],
   ["kby", "integrated", "https://www.kby.org/english/students/?id=38"], ["netiv-aryeh", "some", "https://yna.edu/tracks"], ["shaalvim", "some", "https://yeshivatshaalvim.org/about/"]].forEach(function (x) {
    AUD(x[0], [x[2]], function (p) { p.israeliPeers = x[1]; });
  });
  // (Ein HaNetziv: only a directory says it is integrated, and the field isn't empty, so it stays.)

  // ---- Joint applications the audit confirmed ----
  AUD("tiferet-center", ["https://www.tiferetcenter.com/application/"], function (p, a) {
    a.deadlines[0].note = a.deadlines[0].note + " (Tiferet's own page still says Dec 1.)";
    a.interview = { required: true, format: "With a Tiferet administrator, arranged after the deadline.", note: null };
  });
  AUD("eshel", ["https://sephardicseminary.org/application/"], function (p, a) {
    fees(a, { application: "$125 (by Zelle to nyoffice@midresheteshel.org)", deposit: "$5,000 initial deposit, non-refundable", note: "The rest of tuition is refunded pro rata: 100% before the first class, 75% week 1, 50% week 2, 25% week 3, none after." });
  });
  AUD("harova", [], function (p, a) { a.portal.parts.push("Bnei Akiva Hachshara and MTA students apply through World Bnei Akiva instead"); });
  AUD("moreshet-yerushalayim", ["https://www.moreshetyerushalayim.com/application"], function (p, a) {
    fees(a, { deposit: "Billed after you sign the Commitment to Attend; your place is confirmed only once it's paid (amount not stated)" });
    p.base = "22 Korazin St., Jerusalem (across from Gan Sacher)";
  });
  AUD("yeud", ["https://www.applytosem.org/school-list.asp", "https://new-midreshet-yeud.wixsite.com/yeud/admissions"], function (p, a) {
    a.rolling = null;
    a.deadlines = [dl("Application", null, "other", "Yeud isn't on the joint seminary application's current list, and its own site dates from 2015. Contact office@yeud.org.il to check it still runs.")];
    a.portal = { url: null, label: "Program application", parts: ["Contact Yeud first; its admissions page is from 2015"] };
    a.essays = { verified: false, items: [], note: "Not published." };
    a.recs = { count: null, from: null, note: null };
    fees(a, { application: null });
  });

  // ---- Part 2: filling gaps from official sources ----
  AUD("kibbutz-ulpan", ["https://form.jotform.me/193610793437464", "https://kibbutzulpan.org/how-to-apply/"], function (p, a) {
    a.rolling = true;
    a.deadlines = [dl("Register by session", null, "rolling", "Several start dates a year. Finish registration and payment at least 4 weeks before your session; file Masa before the start (it can take 30 days).")];
    a.portal = { url: "https://form.jotform.me/193610793437464", label: "Kibbutz Ulpan application", parts: ["Online form: passport details, first and second choice of kibbutz and session, Hebrew and English self-ratings", "Passport-style photo", "Medical form stamped by a physician", "Masa grant application, filed at the same time", "Deposit: program price minus your Masa grant, at least US$2,500, a month before you start"] };
    essays(a, [{ prompt: "Please tell us a little bit about yourself.", limit: "Short essay" }], null);
    a.recs = { count: 0, from: "None requested.", note: null };
    fees(a, { application: "None listed", deposit: "At least US$2,500 (price minus your Masa grant), due a month before you start; without Masa, the full price before you start" });
  });
  AUD("kivunim", ["https://www.kivunim.org/admissions"], function (p, a) {
    essays(a, [{ prompt: "Why Kivunim?", limit: "At least 500 words" }, { prompt: "An autobiographical essay: who you are, where you come from, where you're headed.", limit: "At least 500 words" }], null);
    a.recs = { count: 2, from: "At least two letters, uploaded by your college advisor with your transcript.", note: null };
    a.portal.parts = ["Regpack account and online application", "Application fee (amount not stated)", "Two essays", "Transcript and 2+ letters, uploaded by your college advisor", "SAT or ACT score copy"];
  });
  AUD("nativ", ["https://aardvarkisrael.com/nativ/nativ-tuition/", "https://aardvarkisrael.com/nativ/nativ-program-dates/"], function (p, a) {
    p.length = "9 months: Aug 24, 2027 - May 23, 2028";
    a.portal = Object.assign({}, a.portal, { url: "https://aardvarkisrael.com/applynow/", label: "Apply through Aardvark (Regpack)" });
    a.deadlines = [dl("Early bird: $5,000 deposit", "2026-12-15", "priority", "Pay the deposit by Dec 15 for a free international trip."), dl("Deposit", "2027-03-01", "regular", "$5,000; fully refundable before June 1."), dl("Balance due", "2027-07-15", "other", "$500 late fee after.")];
    fees(a, { application: "$100, non-refundable", deposit: "$5,000, due Mar 1 (fully refundable before June 1)" });
  });
  AUD("shapells", ["https://www.shapells.org/apply", "https://www.shapells.org/faq"], function (p, a) {
    a.rolling = true;
    a.portal = { url: "https://www.shapells.org/apply", label: "Shapell's pre-application", parts: ["Short pre-application form", "A chat with a rabbi", "Full application if it's a fit: essay, 2 references, medical form", "Sometimes an interview by phone or Zoom", "You need to be able to read Hebrew, at least slowly"] };
    essays(a, [{ prompt: "An essay (part of the full application).", limit: "No limit listed" }], null);
    a.recs = { count: 2, from: "Two references.", note: null };
    a.interview = { required: null, format: "Sometimes, by phone or Zoom.", note: null };
  });
  AUD("chosein-yehoshua", ["https://yeshivascy.org/apply/"], function (p, a) {
    a.portal = { url: "https://app.schoolset.io/public/forms/EZjf3Puw/p2vdniaf6IiUqcNz", label: "Chosein Yehoshua application", parts: ["Online form (all fields; N/A if not applicable)", "Recent photo", "$165 non-refundable application fee", "Farher: prepare 3 blatt of Gemara with Rashi and Tosfos and a shtikel Torah on them", "Only for bochurim 20+ who finished 3rd-year beis medrash"] };
    a.interview = { required: true, format: "A farher (oral exam) for every applicant.", note: null };
    fees(a, { application: "$165, non-refundable" });
  });
  AUD("imrei-binah", ["https://www.imreibinah.com/application-form"], function (p, a) {
    a.portal = { url: "https://www.imreibinah.com/application-form", label: "Imrei Binah application (2026-27 form)", parts: ["Online form with a photo", "3 references, preferably a Rebbe or Mechanech", "$115 non-refundable application fee"] };
    essays(a, [{ prompt: "Why did you choose to apply to Yeshivas Imrei Binah?", limit: "Short answer" }, { prompt: "What do you hope to accomplish during your year in Eretz Yisroel?", limit: "Short answer" }], null);
    a.recs = { count: 3, from: "Preferably a Rebbe or Mechanech.", note: null };
    fees(a, { application: "$115, non-refundable" });
  });
  AUD("nesiv-hatorah", ["https://www.nesivhatorah.com/application"], function (p, a) {
    a.portal = { url: "https://www.nesivhatorah.com/application", label: "Nesiv HaTorah application (PDF, emailed)", parts: ["PDF form emailed to office@nesivhatorah.com (labeled 5783, may be dated)", "3 references, preferably a Rebbe or Mechanech", "Registration and tuition arranged by phone"] };
    essays(a, [{ prompt: "Your reasons for wanting to learn in Eretz Yisroel, and why you prefer Nesiv Hatorah.", limit: "Short answer" }], null);
    a.recs = { count: 3, from: "Preferably a Rebbe or Mechanech (contact details only).", note: null };
    p.base = "6 Khazanovich St., Jerusalem (near Meah Shearim and Geulah)";
  });
  AUD("nesivos-ahron", ["https://nesivosyeshiva.com/apply/"], function (p, a) {
    a.portal = { url: "https://pci.jotform.com/form/263250809130450", label: "Nesivos application", parts: ["Online form: photo and passport copy (required), parents, education, medical history, emergency contacts in Israel", "Contacts for your Rosh Yeshiva, Rebbe and one more reference", "Pick Elul, Winter or Summer zman", "Farher, scheduled during the winter zman", "Application fee $120"] };
    a.interview = { required: true, format: "A farher, scheduled during the winter zman.", note: null };
    fees(a, { application: "$120" });
  });
  AUD("bais-yisrael", ["https://yeshivasbaisyisroel.org/application/", "https://yeshivasbaisyisroel.org/frequently-asked-questions/"], function (p, a) {
    a.portal = { url: "https://yeshivasbaisyisroel.org/application/", label: "Bais Yisroel application", parts: ["Online form (save and continue later): personal, Hebrew name, school history, current Rebbe, camps, family, medical, 2 emergency contacts in Israel", "Current photo", "Interview with a recruiting Rebbi (some on Zoom)"] };
    a.interview = { required: true, format: "With a recruiting Rebbi; some on Zoom.", note: "Acceptance is based on the interview and a report from your Rebbi." };
    p.base = "3 Harav Zevin St., Neve Yaakov Mizrach, Jerusalem";
  });
  AUD("bais-dovid", ["https://beisdovid.com/application-form/"], function (p, a) {
    a.portal = { url: "https://beisdovid.com/application-form/", label: "Beis Dovid application", parts: ["Online form (still the 2026/27 form; the 2027-28 form isn't posted yet)", "Application fee $100 (2026/27)"] };
  });
  AUD("lev-aharon", ["https://www.cognitoforms.com/LevAharon/RegistrationForm202728"], function (p, a) {
    a.portal = { url: "https://www.cognitoforms.com/LevAharon/RegistrationForm202728", label: "Lev Aharon registration (2027-28)", parts: ["Online form: your details and passport, parents, education, documents"] };
  });
  AUD("midrash-shmuel", ["https://forms.midrashshmuel.org/dl/d98a39"], function (p, a) {
    a.portal = { url: "https://forms.midrashshmuel.org/dl/d98a39", label: "Midrash Shmuel application", parts: ["Online form: your details and medical background, parents, education", "Recent photo and most recent report cards", "2 references"] };
    a.recs = { count: 2, from: "Two references.", note: null };
    p.length = "Year-round; new talmidim start each Elul";
  });
  AUD("torah-ore", ["https://torahore.org/admissions/", "https://torahore.org/wp-content/uploads/2026/04/Parent-Talmid-Handbook-2026-27.pdf"], function (p, a) {
    a.portal = { url: "https://torahore.org/application-form/", label: "Torah Ore application", parts: ["Contact the yeshiva, answer preliminary questions, then the online form", "Passport and birth certificate uploads", "Interview on what you learned recently", "Tuition discussed after an offer"] };
    a.interview = { required: true, format: "Assesses your learning on material you studied recently.", note: null };
    p.length = "2026-27: Elul Aug 18 - Sep 21; Winter from Oct 12; Summer May 11 - Jul 28, 2027";
    p.base = "3 Sorotzkin St., Mattersdorf, Jerusalem";
  });
  AUD("toras-moshe", ["https://torasmoshe.zite.so/"], function (p, a) {
    a.portal = { url: "https://torasmoshe.zite.so/", label: "Toras Moshe application (2027-28)", parts: ["One-page online form: recent photo, Hebrew name, zman, current yeshiva and Rebbe, shul and Rabbi, parents, camps and yeshivos for grades 9-12", "$100 non-refundable application fee"] };
    a.essays = { verified: true, items: [], note: "The form has no essay." };
    fees(a, { application: "$100, non-refundable" });
  });
  AUD("matisyahu", ["https://fischersyeshiva.com/faq"], function (p, a) {
    a.portal = { url: "https://fischers.mytalmid.com/application/", label: "Fischer's application (account required)", parts: ["Online application in your own name (behind a login)"] };
    p.length = "2026-27: dorms open Aug 23, zman begins Aug 24; ends Jun 16, 2027";
    p.credit = true;
  });
  AUD("zeev-hatorah", ["https://zeevhatorah.org/application/index"], function (p, a) {
    a.portal = { url: "https://zeevhatorah.org/application/form.php", label: "Zeev HaTorah application", parts: ["Online form: learning background, zman choice, family and medical coverage, the Talmid Agreement signed by you and both parents", "Optional photo", "Names and phones of 5 Rabbeim and your shul's Rav (no letters)", "$125 application fee by card", "Interview with the Mashgiach after you apply"] };
    essays(a, [{ prompt: "Why you chose Zeev Hatorah, and your learning and growth goals for the year.", limit: "Short answers" }, { prompt: "What you did the last two summers, your interests, and how you heard about the yeshiva.", limit: "Short answers" }], null);
    a.interview = { required: true, format: "With Mashgiach Rav Leiby Ritholtz, after you apply.", note: null };
    fees(a, { application: "$125" });
  });
  AUD("ateret-yerushalayim", ["https://www.ateret.org/apply/applyintro", "https://www.ateret.org/apply/applyonline"], function (p, a) {
    a.portal = { url: "https://www.ateret.org/apply/applyonline", label: "Ateret Yerushalayim application", parts: ["Online form (or printable PDF)", "Current photo and high school transcript", "Recommendation letters (the instructions say 2; the form says 3, at least 2 from Rabbis)", "$50 application fee"] };
    essays(a, [{ prompt: "What you hope to gain by studying in Yeshiva during the upcoming year.", limit: "Personal statement" }], null);
    a.recs = { count: 2, from: "At least two from Rabbis (the form asks for three).", note: null };
    fees(a, { application: "$50" });
  });
  AUD("bircas-hatorah", ["https://www.bircas.org/incoming-students/online-application/beis-medrash-application/", "https://www.bircas.org/beis-medrash/faqs/"], function (p, a) {
    a.portal = { url: "https://www.bircas.org/incoming-students/online-application/beis-medrash-application/", label: "Bircas HaTorah application", parts: ["Online form: passport, learning level, medical, parents", "Headshot and high school transcript", "2 references (ideally your rav first)", "Interview with a rebbi plus a farher", "NIS 8,000 non-refundable registration fee secures a place"] };
    essays(a, [{ prompt: "What interests you in Bircas, how you heard about it, your interests, and your past and coming summers.", limit: "Short answers" }], null);
    a.recs = { count: 2, from: "Two references, the first ideally your rav.", note: null };
    a.interview = { required: true, format: "With a rebbi or the hanhalah, plus a farher.", note: null };
    fees(a, { deposit: "NIS 8,000 registration fee, non-refundable" });
  });
  AUD("heichal-yerushalayim", ["https://heichalyerushalayim.com/faq"], function (p, a) {
    a.deadlines = [dl("Free spot hold", null, "other", "Hold a spot free until April 1; after April 1 it costs a $200 registration fee.")];
    a.portal = { url: "https://docs.google.com/forms/d/e/1FAIpQLSezKYFVzlMh8EoUlKSL2aAgiCuIB8j8hU921MxxFiU9WU9p4g/viewform", label: "Heichal Yerushalayim registration form", parts: ["Google Form: contact details, high school, allergies, passport, roommate suggestions, Israel visits", "No fee before April 1; $200 after"] };
    fees(a, { application: "None before April 1; $200 after" });
  });
  AUD("darchei-yonatan", ["https://www.darcheiyonatan.org/about"], function (p, a) {
    a.portal = { url: "https://www.darcheiyonatan.org/apply", label: "Darchei Yonatan inquiry form", parts: ["Short inquiry form; the yeshiva follows up"] };
    p.length = "A part-time degree track of about 3 years (B.A. from JCT)";
  });
  AUD("ohr-yerushalayim", ["https://www.ohryerushalayim.com/apply"], function (p, a) {
    a.portal = { url: "https://www.ohryerushalayim.com/apply", label: "Ohr Yerushalayim application", parts: ["Online form: photo, family, academic self-ratings, Gemaras learned, references, medical, emergency contacts in Israel"] };
  });
  AUD("migdal-oz", ["https://skamigdaloz.org/en/next-steps/"], function (p, a) {
    a.interview = { required: true, format: "Migdal Oz contacts you after you apply to set up a personal interview.", note: null };
  });
  AUD("moriah", ["https://www.midreshetmoriah.org/application/?id=410"], function (p, a) {
    a.essays.note = a.essays.note + " (Moriah's own page says one essay, two letters and a $100 fee, and lists a Dec 1 deadline 'most years'.)";
  });
  AUD("nishmat", ["https://nishmat.co.il/en/sba-registration/"], function (p, a) {
    fees(a, { deposit: "$3,000 to reserve your place for the fall, non-refundable" });
  });
  AUD("mmy", ["https://mevaseret.org/apply/", "https://mevaseret.org/finances/"], function (p, a) {
    a.interview = { required: true, format: "Mainly December or early January in NY/NJ, Chicago and the UK; elsewhere in November or on Zoom. You learn some Torah together.", note: null };
    fees(a, { deposit: "NIS 10,000 registration deposit, non-refundable" });
    a.portal.parts.push("A written Chumash-based entrance exercise, Dec 14-24, 2026");
  });
  AUD("kby", ["https://www.kby.org/uploads/files/Parent%20Guide2026_27.docx.pdf"], function (p, a) {
    p.credit = true;
    p.length = "10 months (2026-27: arrive Aug 13, finish Jun 13)";
  });
  AUD("hakotel", [], function (p) { p.credit = true; });
  AUD("har-etzion", ["https://www.haretzion.org/prospective-students"], function (p) { p.credit = true; });
  AUD("ytva", ["https://ytvaisrael.org/calendar/"], function (p) { p.length = "5787: arrive Aug 25, 2026; banquet Jun 13, 2027"; });
  AUD("yishrei-lev", ["https://yishrei.org/yearly-calendar/"], function (p) { p.length = "2026-27: Winter Zman Oct 12 - Apr 7; Summer Zman May 8 - Jun 13, 2027"; });
  AUD("garin-tzabar", ["https://garintzabar.org/join-us/"], function (p, a) {
    a.portal = Object.assign({}, a.portal, { url: "https://apply.garin-tzabar.zofim.org.il/register" });
  });
  AUD("meorot", ["https://forms.fillout.com/t/hqXFt8EtXAus", "https://gomeorot.com/faqs/"], function (p, a) {
    a.portal = { url: "https://forms.fillout.com/t/hqXFt8EtXAus", label: "Meorot application", parts: ["Online form: passport copy, parents, schools, color photo, transcript or latest report", "2 references (Rabbi, Rebbetzin, youth advisor or Jewish educator) plus 1 person who knows you well", "Video interview with the co-director", "$100 application fee"] };
    essays(a, [{ prompt: "What about Meorot excites you?", limit: "Short essay" }, { prompt: "Your most meaningful Jewish experience.", limit: "Short essay" }, { prompt: "What you hope to gain.", limit: "Short essay" }], "From the application form.");
    a.recs = { count: 3, from: "Two from a Rabbi, Rebbetzin, youth advisor or Jewish educator, and one from someone who knows you well.", note: null };
    a.interview = { required: true, format: "Video interview with the co-director.", note: null };
    fees(a, { application: "$100" });
  });
  AUD("machon-alte", ["https://forms.fillout.com/t/13Cef3N9DMus?program=Full%20year%20program", "https://machonalte.com/#programs"], function (p, a) {
    a.rolling = true;
    a.deadlines = [dl("Full Year 2027-28", null, "rolling", "Rolling admissions.")];
    p.length = "Full Year Program 2027-28: Sep 2, 2027 - Jun 15, 2028 (shorter winter, spring and summer sessions too)";
    a.portal = { url: "https://forms.fillout.com/t/13Cef3N9DMus?program=Full%20year%20program", label: "Machon Alte application", parts: ["Online form: photo, parents, education, Jewish background, observance, health", "3 recommendations (name, relation, contact)"] };
    essays(a, [{ prompt: "Your goals and motivation for Machon Alte.", limit: "200 words max" }, { prompt: "Your personal and Jewish background.", limit: "200 words max" }], "From the application form.");
    a.recs = { count: 3, from: "Three recommenders.", note: null };
  });
  AUD("shoshanat-yerushalayim", ["https://www.msy.org.il/"], function (p, a) {
    a.portal = { url: "https://form.fillout.com/t/n5YsMQKTRcus", label: "Shoshanat Yerushalayim application (closed right now)", parts: ["Online form (currently closed)", "A Reference Form and an educator (mechanechet) Form"] };
    a.recs = { count: 2, from: "A reference and your mechanechet, each on their own form.", note: null };
  });
  AUD("darkaynu-women", [], function (p, a) {
    a.portal = Object.assign({}, a.portal, { url: "https://darkaynu.org.il/apply/" });
    essays(a, [{ prompt: "What I hope to gain from my year at Darkaynu.", limit: "Essay or short video" }], "Email darkaynu@ots.org.il before applying.");
  });
  AUD("darkaynu-men", ["https://darkaynu.org.il/apply/"], function (p, a) {
    a.portal = Object.assign({}, a.portal, { url: "https://darkaynu.org.il/apply/" });
    essays(a, [{ prompt: "What I hope to gain from my year at Darkaynu.", limit: "Essay or short video" }], "Email darkaynu@ots.org.il before applying.");
  });
  AUD("shvilim", ["https://www.shvilim-gap-year.com/faq"], function (p, a) {
    p.costUSD = 22000;
    p.credit = true;
    a.interview = { required: true, format: "Personal interview, plus a video introduction, a personality test and a group activity.", note: null };
    fees(a, { deposit: "$1,000 after acceptance, to hold your place" });
  });
  AUD("torah-tech", ["https://torahtech.co/apply.html", "https://torahtech.co/faq.html"], function (p, a) {
    essays(a, [{ prompt: "Tell me about your dream internship.", limit: "Short answer" }, { prompt: "How did you hear about Torah Tech?", limit: "Short answer" }], "From the online form.");
  });
  AUD("ziv-sherut", ["https://lp.sherut-leumi.co.il/tfutzot/"], function (p, a) {
    a.portal = { url: "https://lp.sherut-leumi.co.il/tfutzot/", label: "Ziv inquiry form (non-binding)", parts: ["Short inquiry form; the team contacts you", "Help with the visa, aliyah questions and army exemption"] };
  });

  // ---------- Program audit, second pass (Nov 30, 2026) ----------
  // Everything else in the audit, applied even where it changes an existing value: contacts, costs and
  // cost conflicts, each mechina's own process, addresses, and the remaining application details.
  // "Not found" still never blanks a value; where a price isn't on the program's own site, a note says so.
  const more = function (p, t) { p.costText = p.costText.replace(/\s+$/, "") + (/[.!?)]$/.test(p.costText) ? " " : ". ") + t; };
  const aid = function (a, list) { a.aid = { program: list, outside: (a.aid && a.aid.outside) || [MASA_GRANT, FEDERATION] }; };

  // Contact emails: office and admissions mailboxes only (no personal addresses or phone numbers).
  const CONTACTS = {
    "kibbutz-ulpan": "info@kibbutzulpan.org", kivunim: "admissions@kivunim.org", maayanot: "office@maayanotsem.com", "machon-maayan": "office@machonmaayan.org",
    "shoshanat-yerushalayim": "msyapply@gmail.com", mayanot: "admin@mayanot.edu", "ruach-hanegev": "office@ruachhanegev.org", meitzar: "office@meizar.org.il",
    "melach-haaretz": "melach.aretz@gmail.com", meorot: "info@gomeorot.com", "mercaz-hatorah": "mercaz@mercazhatorah.org", michlalah: "machal@michlalah.edu",
    "midreshet-amit": "midreshetamit@amit.org.il", "darkaynu-women": "darkaynu@ots.org.il", "darkaynu-men": "darkaynu@ots.org.il", "ein-hanetziv": "office@midrasha.co.il",
    eshel: "office@midresheteshel.org", harova: "office@harova.org", "midreshet-lev": "office@midreshetlev.org", "migdal-oz": "officemigdaloz@gmail.com",
    moriah: "office@midreshetmoriah.org", tehillah: "MTehillah@nevey.org", mtva: "office@tvaisrael.org", "torat-chessed": "office@mtcstaff.com", yeud: "office@yeud.org.il",
    mmy: "office@mmy.org.il", nachshon: "office@m-nachshon.org", nishmat: "misrad@nishmat.net", pninim: "pninimoffice@gmail.com", rakia: "info@rakia.org.il",
    "shaalvim-women": "sfw@shaalvim.org", shapells: "office@darchenoam.org", "shnat-betar": "info@betar.org.il", "shnat-netzer": "shnat@wupj.org", shvilim: "info@mgalil.org",
    tavor: "info@tavor.org.il", "tau-eli": "gapintl@tauex.tau.ac.il", "torah-tech": "office@torahtech.co", "tiferet-center": "info@tiferetcenter.com",
    "tomer-devorah": "admissions@tomerdevorah.net", "garin-tzabar": "garininfo@israelscouts.org", "tzofim-sherut": "fois@israelscouts.org", "yachad-mechinot": "yachad@mechinot.org.il",
    matisyahu: "office@yeshivasmatisyahu.org", "bais-dovid": "office@beisdovid.com", "chosein-yehoshua": "admissions@yeshivascy.org", "imrei-binah": "yeshivaimreibina@gmail.com",
    "nesiv-hatorah": "office@nesivhatorah.com", "nesivos-ahron": "office@nesivosyeshiva.com", "tiferes-chaim": "office@tifereschaim.org", "torah-ore": "israeloffice@torahore.org",
    "toras-chaim": "office@ytchaim.com", "toras-simcha": "ytsenrollment@gmail.com", "zeev-hatorah": "zeevmainoffice@gmail.com", ashreinu: "info@ashreinu.org.il",
    "bircas-hatorah": "inquiries@bircas.org", "birkat-moshe": "bneichul@ybm.org.il", drisha: "yeshiva@drisha.org", "eretz-hatzvi": "admissions@eretzhatzvi.org",
    "har-etzion": "office@haretzion.org.il", "heichal-yerushalayim": "HeichalYerushalayim@gmail.com", kby: "il@kby.org.il", "lev-aharon": "office@levaharon.com",
    "lev-aryeh": "levaryehoffice@gmail.com", "midrash-shmuel": "office@midrashshmuel.org", "migdal-hatorah": "info@migdalhatorah.org", "mitzpe-yericho": "office@ymy.org.il",
    "moreshet-yerushalayim": "office@moreshetyerushalayim.com", "netiv-aryeh": "admissions@yna.edu", "ohr-david": "info@ohrdavid.org", "ohr-yerushalayim": "office@yoy.org.il",
    shaalvim: "office@shaalvim.org", "mevaseret-zion": "office@ysmz.org.il", ytva: "office@tvaisrael.org", "torat-shraga": "office@toratshraga.com", "yishrei-lev": "office@yishrei.org",
    "year-course": "yearcourse@youngjudaea.org", "ziv-sherut": "moked@sherut-leumi.co.il",
  };
  Object.keys(CONTACTS).forEach(function (id) { AUD(id, [], function (p) { p.contact = CONTACTS[id]; }); });

  // Prices the program's own site doesn't list (they came from Masa or a directory).
  ["machon-alte", "machon-maayan", "shoshanat-yerushalayim", "midreshet-amit", "midreshet-lev", "migdal-oz", "moriah", "tehillah", "torat-chessed", "mmy", "tiferet-center",
   "shaalvim-women", "ashreinu", "eretz-hatzvi", "hakotel", "lev-hatorah", "netiv-aryeh", "reishit", "shaalvim", "ytva", "torat-shraga", "darkaynu-women", "darkaynu-men",
   "maayanot", "shnat-betar"].forEach(function (id) {
    AUD(id, [], function (p) { more(p, "Its own site doesn't list tuition, so confirm the price."); });
  });

  // Addresses from the programs' own sites.
  const BASES = {
    maayanot: "31 Recanati St., Ramot, Jerusalem", "machon-alte": "33 Jerusalem St., Old City of Tzfat", "machon-maayan": "Givat Washington campus, near Yavne",
    "midreshet-amit": "9 Hashayish St., Gilo, Jerusalem", harova: "50 Chabad St., Jewish Quarter, Old City of Jerusalem", "midreshet-lev": "Lev Shamir, Neve Shamir, Ramat Beit Shemesh",
    lindenbaum: "51 Leib Yaffe St., Arnona, Jerusalem", "migdal-oz": "Kibbutz Migdal Oz, Gush Etzion", moriah: "Baka, Jerusalem", tehillah: "Neve Yerushalayim campus, Har Nof, Jerusalem",
    mmy: "60 Derech Chevron, Jerusalem", nishmat: "26a Berl Locker St., Pat, Jerusalem (Jeanie Schottenstein Center)", "torat-chessed": "Netanya, by the Emunah Bet Elazraki children's home",
    "tiferet-center": "2 Nachal Shimshon, Ramat Beit Shemesh", shapells: "5 Beit HaKerem St., Jerusalem", "mercaz-hatorah": "17 Ein Tzurim St., Arnona, Jerusalem",
    "toras-chaim": "7 HaRikma St., Romema, Jerusalem", "toras-simcha": "42 Sorotzkin St., Mattersdorf, Jerusalem", ashreinu: "15 Nachal Pulag, Ramat Beit Shemesh Alef",
    "eretz-hatzvi": "21 HaVaad HaLeumi St., Jerusalem, on the JCT (Machon Lev) campus", hakotel: "7 HaMekubalim St., Old City of Jerusalem", "lev-aharon": "34 Hakablan St., Har Nof, Jerusalem",
    "midrash-shmuel": "13 Shaarei Chessed St., Shaarei Chessed, Jerusalem", "mitzpe-yericho": "1 Dvir St., Mitzpe Yericho, in the Judean Desert",
    "netiv-aryeh": "1 HaKotel St., at the Western Wall Plaza, Old City of Jerusalem", "ohr-david": "59 Ma'agalei HaRim Levin St., Jerusalem", reishit: "21 Rashi St., Beit Shemesh",
    shaalvim: "Ayalon Valley, next to Nof Ayalon (about 30 minutes from Jerusalem)", "mevaseret-zion": "50 Oren St., Mevaseret Zion, outside Jerusalem", ytva: "8 Gad St., Baka, Jerusalem",
    "torat-shraga": "40 Duvdevani St., Bayit Vegan, Jerusalem (Yeshiva University's Israel campus)", kby: "Kerem B'Yavneh campus, near Givat Washington (Yavne area)",
    "tiferet-tj": "20 HaRav Frank St., Bayit Vegan, Jerusalem", "heichal-yerushalayim": "1 Nezer David St., Ramot, Jerusalem", "bircas-hatorah": "Jewish Quarter, Old City of Jerusalem (above the Cardo)",
    rabin: "Mizra, Haifa, Rosh Hanikra and Gesher HaZiv", tavor: "Four branches: Kiryat Shmona, Ramat HaShofet (may move to Afula), Nof HaGalil and Kibbutz Masada",
    nachshon: "Sderot and Mikveh Israel, plus Kibbutz Shoval or Lehavim (its own site lists both)", "kibbutz-ulpan": "Kibbutzim Ein HaShofet, Etzion Tzuba, Ma'agan Michael and Sde Eliyahu",
    maccabi: "Rented apartments in Jerusalem and Tel Aviv, plus a stay on a kibbutz", ohrsom: "Your own apartment in Jerusalem, with trips to Poland, India and Europe",
    "shnat-netzer": "Jerusalem (the Machon), Kibbutz Lotan, URJ camps in the US, then a shared Jewish-Arab setting",
  };
  Object.keys(BASES).forEach(function (id) { AUD(id, [], function (p) { p.base = BASES[id]; }); });

  // Names as the yeshivos spell them.
  AUD("bais-dovid", [], function (p) { p.name = "Yeshivas Beis Dovid"; });
  AUD("bais-yisrael", [], function (p) { p.name = "Yeshivas Bais Yisroel"; });

  // ---- Costs: new figures, what a price covers, and conflicts between sources ----
  AUD("kibbutz-ulpan", ["https://kibbutzulpan.org/about_program/", "https://kibbutzulpan.org/grants/"], function (p, a) {
    p.costUSD = 7000;
    p.costText = "$7,000 for the 5-month session ($7,500 at Etzion Tzuba, which has the internship option): ulpan classes, housing, meals or a meal allowance, and guided tours. Flights and spending money are extra.";
    p.length = "5 months (155 days), with several start dates a year at each kibbutz";
    p.credit = false;
    p.audience = (p.audience ? p.audience.replace(/\.?$/, ". ") : "") + "Ages 18–35 (22–35 with a degree at Etzion Tzuba). Sde Eliyahu is a religious, Modern Orthodox kibbutz; the others are general. You finish with a certificate from Israel's Ministry of Education.";
    aid(a, ["A Masa grant can cover up to 50% of the cost; it is paid to the program for you"]);
  });
  AUD("kivunim", [], function (p) { more(p, "The price includes five full-year courses, worth up to 30 Hebrew College credits; an official transcript is $1,700 extra. Need-based scholarships (FAFSA copy and a written request, after admission)."); });
  AUD("nativ", [], function (p, a) {
    more(p, "Also extra: visa costs, JTS credits ($1,000 a semester), the MADA track ($1,499) and trips abroad ($2,650–$2,950).");
    p.endDate = "2028-05-23";
  });
  AUD("nishmat", ["https://nishmat.co.il/en/financial-aid/"], function (p, a) {
    p.costText = "Not published. Fees cover tuition, the dormitory, two meals a day (including a hot lunch), basic medical insurance and all extracurricular activities.";
    aid(a, ["Extended or restructured payment plans (ask Nishmat)", "Nishmat is in the YU Joint Israel Program; NCSY, shuls, Federations and schools may also help"]);
  });
  AUD("kby", [], function (p, a) {
    p.costText = "$30,000 for 2026-27: tuition, meals, dormitory, laundry and field trips. Insurance is extra.";
    fees(a, { deposit: "A deposit (amount not stated); payment plans or reductions are considered only after it's paid" });
    aid(a, ["Reduced tuition: you must also apply for Masa's needs-based scholarship. Masa is paid in full only if you finish the 10 months"]);
  });
  AUD("bircas-hatorah", [], function (p) { more(p, "Families not paying full tuition also pay NIS 4,000 a year toward tiyulim."); });
  AUD("drisha", [], function (p) { more(p, "Payments: $3,500 by Feb 16, $11,597 two weeks before the start and $9,903 two weeks before the second semester. Extra: airfare, Maccabi health insurance and a phone. Needs-based aid and payment plans."); });
  AUD("toras-chaim", [], function (p) {
    p.costText = "$500 non-refundable registration fee; tuition isn't published. Extras: laundry rental $125, trips $30–$350 each, AIM insurance from $595, and Maalot college credits $1,400–$1,600 a year. The yeshiva doesn't qualify for Masa.";
  });
  AUD("hakotel", [], function (p) { p.costText = p.costText.replace(" Its own site doesn't list tuition, so confirm the price.", "") + " Its own site doesn't list tuition; it says tuition includes emergency medical insurance and laundry."; });
  AUD("tehillah", [], function (p) { more(p, "The optional Poland trip is extra (last year $1,650)."); });
  AUD("mmy", [], function (p) { more(p, "Tuition includes a NIS 2,500 health insurance premium; the dinner plan is a separate payment."); });
  AUD("ziv-sherut", [], function (p, a) {
    more(p, "Medical insurance for non-citizens isn't included (about $3 a day can be arranged). Volunteers get monthly pocket money, an end-of-year grant, and free train and bus travel.");
    a.portal.parts = ["Short inquiry form; the team contacts you", "Help with the B-4 visa, aliyah questions and army exemption"];
  });
  AUD("ohrsom", [], function (p) { p.costText = "Ohrsom's own site publishes no price (it says the year is highly subsidised; ask for the fee sheet on WhatsApp). " + p.costText; });
  AUD("shapells", ["https://darchenoam.org/admissions/"], function (p, a) {
    p.costText = "Not published: the yeshiva sets a tuition plan for each accepted student, based on how long you stay and what you can afford. Payment plans, scholarships and work-study. (Earlier listings showed $14,200 and $12,800 sessions; neither Shapell's nor Masa confirms them now.)";
    p.length = "Flexible: a full zman is recommended (minimum dorm stay 3 weeks), and the full curriculum takes about 2.5 years. Masa lists sessions of 4–6 months.";
    aid(a, ["Scholarships, payment plans and work-study (ask Shapell's)", "Jeff Seidel Flight Scholarship: $400 toward airfare, when available"]);
  });
  AUD("chosein-yehoshua", [], function (p, a) {
    more(p, "Its own site lists no tuition; it says $850,000 in scholarships are awarded each year.");
    a.rolling = true;
    a.deadlines = [dl("By zman", null, "rolling", "Applications are taken for the Elul, winter and summer zman. No dates are posted.")];
    p.length = "By zman: Elul, winter and summer";
  });
  AUD("lev-aharon", [], function (p) { more(p, "Its current pages give no amounts."); });
  AUD("shvilim", ["https://gap-year-israel.org/shvilim/"], function (p, a) {
    more(p, "Galil Elyon's own page lists ₪77,000, or ₪65,000 for Europeans, so confirm which applies. Includes housing, meals, flights between the program's countries, activities and insurance; flights to and from the program are extra.");
    p.length = "10 months: Aug 24, 2027 – Jun 15, 2028";
    p.endDate = "2028-06-15";
    a.rolling = true;
    a.deadlines = [dl("Recruitment", null, "rolling", "Usually October to March. Apply early; places are limited.")];
    a.portal.parts = a.portal.parts.concat(["A short video introduction", "A personality test with reflection questions", "A personal interview and a group activity"]);
  });
  AUD("machon-alte", [], function (p) { p.endDate = "2028-06-15"; });
  AUD("michlalah", [], function (p, a) { aid(a, ["$2,000 academic scholarship (SAT 1400+ or ACT 31+, and 90%+ on both parts of the entrance exam)", "Loan and scholarship details come with your acceptance"]); });
  AUD("moriah", ["https://www.midreshetmoriah.org/application/?id=704"], function (p, a) {
    aid(a, ["Need-based scholarships only, through TADS (deadline March 1)", "Alisa Flatow Scholarship for Greater MetroWest applicants (due Feb 23)"]);
    a.decision = Object.assign({}, a.decision, { note: "Decisions come in mid-January; you confirm by mid-February." });
  });
  AUD("meorot", [], function (p, a) { aid(a, ["Scholarships through Olami and NCSY, and from local Jewish organizations; talk to the Managing Director after you apply"]); });
  AUD("eshel", [], function (p, a) { aid(a, ["FAFSA and TAP may apply for US and New York students"]); });
  AUD("netiv-aryeh", ["https://yna.edu/admissions"], function (p, a) { aid(a, ["Students in the YU Israel Program can use state and federal financial aid"]); });
  AUD("ateret-yerushalayim", ["https://www.ateret.org/apply/programs"], function (p, a) { aid(a, ["Need-based scholarships, requested in writing"]); });
  AUD("har-etzion", [], function (p) { p.length = "Aug 14, 2026 – Jun 13, 2027 (Masa listing); many students stay a second year"; });
  AUD("mikdash-melech", ["https://www.masaisrael.org/program/mikdash-melech-jerusalem-a-taste-of-israel/"], function (p) { p.length = "At least 8–10 months (Masa listing)"; });
  AUD("tehillah", [], function (p) { p.length = "Aug 31, 2026 – Jun 14, 2027 (banquet Jun 8; the dorm closes Jun 14)"; });
  AUD("shaalvim-women", [], function (p) { p.length = "Aug 25, 2026 – Jun 13, 2027 (dorms close Jun 16)"; });
  AUD("tiferet-center", [], function (p) { p.length = "September to June (the 2026-27 dates aren't posted)"; });
  AUD("zeev-hatorah", ["https://zeevhatorah.org/program"], function (p) { p.length = "5787: dorms open Aug 13, 2026; Winter Zman from Oct 12; Pesach break from Apr 5; Summer Zman May 9 – Jul 19, 2027. You can come for the Winter Zman (with Elul), the Summer Zman or both"; });
  AUD("heichal-yerushalayim", [], function (p) { p.audienceTag = "Sephardic"; });
  AUD("shapells", [], function (p) { p.audienceTag = "Ages 20+"; p.audience = "For men 20 and up (most are 20–35), usually with a degree or some life experience." + (p.audience ? " " + p.audience : ""); });

  // ---- Directory-only facts (Yachad, Masa, Israel Next Year), now applied ----
  AUD("ein-hanetziv", ["https://israelnextyear.org/israel-programs/ein-hanatziv"], function (p, a) {
    p.israeliPeers = "integrated";
    p.audience = (p.audience ? p.audience.replace(/\.?$/, ". ") : "") + "Overseas students join 60–80 Israeli students, share rooms with them and learn in Hebrew, so you need enough Hebrew to follow lectures and read texts (there's an ulpan in the first month if needed).";
    a.interview = { required: true, format: "After you apply.", note: null };
    a.fees.note = (a.fees.note ? a.fees.note + " " : "") + "Ein HaNetziv's own brochure lists a $100 application fee, so confirm the amount.";
  });
  AUD("maccabi", ["https://www.masaisrael.org/program/masa-maccabi-gap-year/"], function (p, a) {
    p.length = "8–10 months: a North cohort (September–June) and a South cohort (March–November)";
    a.rolling = true;
    a.deadlines = [dl("Rolling admissions", null, "rolling", "Per BBYO's 2024-25 page: the earlier you apply, the better. Enrollment needs the organizer's approval.")];
  });
  AUD("rabin", ["https://mechinot.org.il/en/yachad/m/rabin"], function (p) {
    p.costText = "₪53,000 on its Yachad profile; another Yachad page lists $16,000 ($15,000 plus $1,000 registration in 2024-25). Confirm with the mechina.";
  });
  AUD("tavor", ["https://mechinot.org.il/en/yachad/m/item/2287-tavor"], function (p, a) {
    p.costText = "$22,000 on its Yachad profile; Yachad's directory page lists $20,000, and Tavor's own site lists no price. Confirm.";
    aid(a, ["Partial or full scholarships based on need, once you're accepted"]);
  });
  AUD("telem-jaffa", [], function (p) { p.costText = "$18,000 on its Yachad profile; Yachad's directory lists a Tel Aviv-Jaffa program at $16,000. Telem's own site lists ₪14,000 a year, likely the Israeli fee. Confirm."; });
  AUD("rakia", ["https://rakia.org.il/en/registration/"], function (p) { more(p, "(Yachad's list shows $18,000; Rakia's own site lists no price.)"); });
  AUD("meitzar", [], function (p) { more(p, "Meitzar's own site lists no price."); });
  AUD("lachish", [], function (p) { p.costText = "59,000 NIS tuition (Yachad). Lachish's own site gives no amount; fees are paid monthly."; });
  AUD("nachshon", ["https://m-nachshon.org/en/tuition-fees/"], function (p, a) {
    site(p, "https://m-nachshon.org/en/");
    more(p, "Nachshon's own site lists no amount, and says full or partial scholarships are available on request.");
    aid(a, ["Full or partial scholarships on request (Nachshon says money won't keep anyone out)"]);
  });
  AUD("melach-haaretz", ["https://melach.org.il/en/faq/"], function (p, a) {
    p.costText = "$18,500 tuition (Yachad). Its own site lists ILS 1,350 a month for the Israeli track, with need-based aid, and never mentions overseas participants, so check that it takes Yachad applicants.";
    aid(a, ["Need-based help, discounts and scholarships"]);
  });

  // ---- Each mechina's own process, where its site describes one (Yachad's dates stay) ----
  const ownProcess = function (id, urls, steps, interview, essayNote) {
    AUD(id, urls, function (p, a) {
      a.portal.parts = [a.portal.parts[0]].concat(steps).concat(["Rank the mechinot that accepted you (Yachad)", "Masa registration (masaisrael.org), once accepted"]);
      a.interview = { required: true, format: interview, note: null };
      if (essayNote) a.essays = { verified: true, items: [], label: "Questionnaire", note: essayNote };
    });
  };
  ownProcess("lachish", ["https://mlachish.org/"], ["A personal questionnaire by email", "A five-day selection game with an AI bot on WhatsApp", "An open day at a branch (the FAQ describes a two-day stay)", "One personal interview", "A decision: accepted, waitlisted or not. You can ask for two preferred branches", "A registration fee once accepted; the signed agreement and payment forms are due by the end of April"], "One personal interview, after the open day.", "A personal questionnaire; no essays.");
  ownProcess("meitzar", ["https://meitzar.org.il/mechina/"], ["A questionnaire and a position paper", "One recommendation", "A Shabbat or open day at the mechina", "One personal interview", "A registration fee after placement (amount not stated)"], "One personal interview, plus a Shabbat or open-day visit.", "A questionnaire and a position paper.");
  AUD("meitzar", [], function (p, a) {
    a.recs = { count: 1, from: "One recommendation.", note: null };
    a.essays = { verified: true, items: [{ prompt: "A position paper, with the mechina's questionnaire.", limit: "Sent by the mechina" }], note: "Meitzar sends a questionnaire and asks for a position paper." };
  });
  ownProcess("rakia", ["https://rakia.org.il/en/registration/"], ["An online questionnaire, with a personal video", "Group interviews on Zoom (group exercises)", "A personal Zoom interview with Air Force pilots from the association and the staff"], "Group interviews on Zoom, then a personal Zoom interview with Air Force pilots and staff.", "A personal questionnaire and a personal video.");
  AUD("rakia", [], function (p, a) { a.essays.label = "Questionnaire and video"; });
  ownProcess("nachshon", ["https://m-nachshon.org/en/recruitment/"], ["Nachshon calls within three weeks, then sends a personal questionnaire", "An intro session on Zoom", "A candidates' day at the mechina (a full day, Thursday–Friday, or a Shabbat) with a tour and a personal interview", "A decision by email within three weeks"], "In person, during the candidates' day.", "A personal questionnaire; no essays.");
  ownProcess("melach-haaretz", [], ["An open day at the mechina (strongly recommended)", "A personal interview"], "A personal interview, after an open day at the mechina.", null);
  ownProcess("tavor", ["https://www.tavor.org.il/faq"], ["Tavor's own process is written for Israelis: a getting-to-know questionnaire, a group screening day and a two-day screening conference with an interview"], "At the two-day screening conference (Tavor's process for Israelis); ask how it works from abroad.", null);
  ownProcess("telem-jaffa", [], ["Telem's own process is written for Israelis: a questionnaire, then a 24-hour screening event at the mechina with a personal interview and a fitness check"], "During a 24-hour screening event at the mechina (Telem's process for Israelis); ask how it works from abroad.", null);

  // ---- Remaining application details ----
  AUD("kol-ami", [], function (p, a) { fees(a, { application: "A registration fee (amount not stated)" }); });
  AUD("tzofim-sherut", [], function (p, a) { a.interview = { required: true, format: "A video interview after you apply, then two seminars.", note: null }; });
  AUD("garin-tzabar", ["https://garintzabar.org/preparation-process/north-america/"], function (p, a) {
    p.audience = (p.audience ? p.audience.replace(/\.?$/, ". ") : "") + "For ages 18–24 (25 for the academic garin): a high school graduate, eligible for aliyah, not already required to serve in the IDF, with at least two months in Israel in the past decade and no criminal record.";
    p.length = "Summer garin: seminars at home January–June, three months of absorption in Israel from September, then enlistment in November–December. Winter garin: seminars in the fall, absorption from January, enlistment in March–April. Support continues through your IDF service.";
    a.deadlines = [dl("First seminar, summer 2027 garin (East Coast)", "2027-02-05", "other", "Seminars Feb 5–7, Mar 26–28 and Jun 4–6 (Los Angeles: Jan 29–31, Apr 2–4, May 21–23). Absorption in Israel begins Sep 5, 2027.")];
  });
  AUD("eretz-hatzvi", ["https://eretzhatzvi.org/apply/"], function (p, a) {
    a.interview = { required: true, format: "Part of the process: interview, then acceptance.", note: null };
    a.portal.parts.push("Bnei Akiva Hachshara (UK and Europe) and MTA (Australia and South Africa) students apply through World Bnei Akiva instead");
  });
  AUD("torah-tech", [], function (p, a) { a.portal.parts = a.portal.parts.concat(["Photo and high school transcripts (a resume is optional)", "Medical form signed by a physician (can come later)", "Application fee by credit card"]); });
  AUD("tomer-devorah", [], function (p, a) { a.portal.parts.push("Tomer Devorah's own page also asks for two passport-style photos, a physician's medical form and transcripts sent by your school"); });
  AUD("migdal-oz", [], function (p, a) { a.fees.note = (a.fees.note ? a.fees.note + " " : "") + "Migdal Oz's own (older) pages list a $100 application fee."; });
  AUD("bais-dovid", [], function (p, a) {
    a.deadlines = [dl("Application", null, "other", "The 2026/27 form closed May 14, 2026. The 2027-28 deadline isn't posted.")];
    fees(a, { application: "$100 (on the 2026/27 form)" });
  });
  AUD("nesivos-ahron", [], function (p, a) { a.deadlines = [dl("Application", null, "other", "No deadline. You pick the Elul, Winter or Summer zman; farhers run through the winter zman.")]; });
  AUD("yeud", [], function (p, a) { a.interview = { required: null, format: "Its 2015-era page says staff schedule an interview at your school or online.", note: null }; });
  AUD("shnat-netzer", [], function (p, a) { a.recs = { count: null, from: "References: you download a form, and the letters come back by email or post.", note: null }; });
  ["darkaynu-women", "darkaynu-men"].forEach(function (id) {
    AUD(id, [], function (p, a) { a.portal.parts = ["Email darkaynu@ots.org.il before you apply", "Online form (7 steps) with a photo: family, schooling, activities, health history and detailed personal questions", "An essay or short video", "Signatures from you and a parent, and a copy of your insurance card", "A physician's medical exam form", "Masa registration (masaisrael.org)"]; });
  });
  AUD("ohrsom", [], function (p) { p.length = "8–10 months, August to May; exact dates come with each intake (Masa also lists an April–December 2027 session)"; });

  // Machon Meir English Department (email, Dec 1, 2026): price, rolling admissions and scholarships.
  AUD("machon-meir", ["Machon Meir English Department (email, Dec 1, 2026)"], function (p, a) {
    p.costText = "$850 a month, including full room and board (per Machon Meir, Dec 2026). Its website lists $500 without the dorm. Masa grants and Machon Meir's own scholarships for those in need.";
    p.length = "Open all year: you can start any time (a semester or a full year)";
    a.rolling = true;
    a.deadlines = [dl("Rolling admissions", null, "rolling", "Registration is open all year.")];
    a.aid = { program: ["Machon Meir's own scholarships, for those in need"], outside: [MASA_GRANT, FEDERATION] };
  });

  // ---- Program emails, Dec 1–3, 2026 ----
  // Young Judaea Year Course (Director of Israel Programs, Dec 3, 2026): the 70th-anniversary Year Course logo,
  // extended Early Bird and Early Action deadlines, and when Early Action decisions come out.
  AUD("year-course", ["Young Judaea Year Course (emails, Dec 3, 2026)"], function (p, a) {
    p.logo = "programs/year-course/logo-70.jpg";
    more(p, "Pay the $100 application fee by Dec 15, 2026 for $1,000 off tuition. More discounts for Jewish summer camp, youth group, RootOne and AMHSI alumni (ask Year Course). All discounts end Dec 31, 2026.");
    a.deadlines = [
      dl("Early Bird: $100 application fee", "2026-12-15", "priority", "Pay the $100 application fee by Dec 15, 2026 for $1,000 off tuition (extended)."),
      dl("Early Action: application + $5,000 deposit", "2026-12-31", "priority", "Finish your application and pay the $5,000 deposit by Dec 31, 2026 to save $1,500 on tuition (extended from Dec 15). Decisions come in mid-January."),
    ].concat(a.deadlines.filter(function (d) { return d.label !== "Early Action"; }));
    fees(a, { deposit: "$5,000 with Early Action (by Dec 31, 2026)", depositDeadline: "2026-12-31" });
    a.aid = Object.assign({}, a.aid, { program: (a.aid.program || []).concat(["Free flight raffle: everyone who has paid the $100 application fee is in the January 2027 drawing"]) });
    // No exact day was given, so the release is text (releaseText) rather than a date.
    a.decision = Object.assign({}, a.decision, { releaseText: "Mid-January for Early Action; rolling for everyone else", note: "Early Action applicants hear in mid-January. Everyone else hears on a rolling basis, as each application is completed. " + (a.decision.note || "") });
  });

  // Young Judaea Year Course (call with its staff, Dec 16, 2026). Prices are shown before Masa: the $32,100 and $33,600 on
  // its tuition page already have Masa's $800 taken off. Its staff said the semester price does not (the page's footnote says
  // it does; the staff's answer wins). Masa's $800 is for the full year; what a semester gets changes every year.
  AUD("year-course", ["Young Judaea Year Course (call, Dec 16, 2026)"], function (p, a) {
    p.costUSD = 32900;
    p.masaUSD = 800;
    p.costText = "Before Masa: $32,900 early action / $34,400 standard (2027-28) · semester $16,900. The full year qualifies for $800 off from Masa (Year Course's site shows $32,100 and $33,600, with the $800 already off). For a single semester, Masa eligibility varies, so check with Masa directly. Discounts for Jewish summer camp, youth group, RootOne and AMHSI alumni (ask Year Course) end Dec 31, 2026.";
    a.deadlines = a.deadlines.map(function (d) {
      if (d.label === "Financial aid application") return dl("Financial aid application", null, "rolling", "Open since Dec 1, 2026, and reviewed on a rolling basis, so apply early. Your Year Course application must be complete first.");
      if (d.label === "Standard admission") return dl(d.label, d.date, d.type, "Rolling until Jun 1, 2027 ($34,400 before Masa).");
      return d;
    });
    // (Same spot in the list: people's progress is saved by position.)
    a.portal.parts = a.portal.parts.map(function (x) { return x === "Regpack application" ? "Regpack application, with an essay or a 3 to 5 minute video" : x; });
    essays(a, [{ prompt: "An autobiographical essay, or a 3 to 5 minute video instead.", limit: "Your choice: essay or video" }], "The video is optional. You can upload one in place of the written essay.");
    a.interview = { required: "case", format: "Not everyone has one. Year Course may ask for a short follow-up, more often if you send an essay rather than a video.", note: null };
    a.deferral = [
      "Contact Year Course before you ask your college for a deferral. They'll give you a letter to send with your request, explaining that you aren't a matriculated student and asking for a religious exemption.",
      "If your college doesn't allow courses for credit, you can opt out of credit on Year Course.",
      "If your college says \"no deferrals\", ask anyway. Year Course says its students have gotten them with this letter, including at the University of Florida.",
      "If you do want the credit (through Hebrew College), ask your college how many credits you can bring in and still start as a first-year.",
    ];
  });

  // HaAguda LeHitnadvut, the Israeli Volunteer Association (email, Dec 1, 2026): it no longer uses the name Ziv.
  // Its flyer and both logos (English shown; Hebrew kept in the same folder).
  AUD("ziv-sherut", ["HaAguda LeHitnadvut (email and flyer, Dec 1, 2026)", "https://sherut-leumi.co.il/"], function (p, a) {
    p.name = "HaAguda LeHitnadvut";
    p.short = "IVA";
    p.operator = "HaAguda LeHitnadvut (Israeli Volunteer Association)";
    p.logo = "programs/ziv-sherut/mark.jpg"; // the logo's own mark; the full English and Hebrew logos are in the same folder
    p.highlights = ["National Service year · placements across Israel", "40 hours a week in education, health or welfare", "Free, with a monthly living stipend"];
    p.costUSD = 0;
    p.costText = "Free. Upgraded housing is an option, for an extra fee. Medical insurance for volunteers who aren't Israeli citizens (or are returning residents without new-immigrant status) is at their own expense, and the cost depends on the insurer. Volunteers get a monthly living stipend, an end-of-year grant, and free train and bus travel.";
    p.blurb = "A year of National Service (Sherut Leumi) in Israel for young Jewish women from the Diaspora, run by HaAguda LeHitnadvut, the Israeli Volunteer Association, which has run National Service since 1971. You serve 40 hours a week in education, healthcare or welfare and live in a furnished shared apartment with other international volunteers. The Association helps with aliyah and visa paperwork and army exemption (ptor), and gives a living stipend, a personal mentor, host families and skill-building workshops.";
    p.audience = "National service for women. Jewish young women from the Diaspora who have finished high school. National Service isn't possible, even for a single day, after age 24.";
    p.length = "12 months; 40 hours a week. Your schedule depends on your placement.";
    a.rolling = true;
    a.deadlines = [dl("Recruitment", null, "rolling", "Follows the Israeli timeline: it opens with the exploring period (Tekufat HaSayarot), around January or February. After that, volunteers join all year, one at a time, as placements open.")];
    a.portal.label = "Inquiry form (non-binding)";
  });

  // FZY Year Course: FZY's reply (Dec 3, 2026) points to its website; the 2027/28 payment schedule and refunds are from there.
  AUD("fzy-year-course", ["https://www.fzy.org.uk/about-1", "https://www.fzy.org.uk/s/FZY-Year-Course-2027-28-Cancellation-PolicyPaymentSchedule-1.pdf"], function (p, a) {
    more(p, "Prices are after Masa: they already count a $200 Masa grant, and if your grant is different, the price changes by the difference.");
    fees(a, {
      deposit: "£500 with the application form, by 23:59 on Dec 31, 2026",
      depositDeadline: "2026-12-31",
      note: "Then 25% of the price by Apr 1, 2027, 65% by the application form deadline (Apr 22, 2027) and the rest by Jul 1, 2027. Cancel within 48 hours of applying for a full refund; until Dec 31, 2026 you get everything back except a £150 admin fee.",
    });
  });

  // Every program gets the standard documents list and the dual-citizen visa note.
  programs.forEach(function (p) {
    p.app.documents = p.app.documents || DOCS_STANDARD.map(function (d) { return Object.assign({}, d); });
    p.app.visa = Object.assign({ dualCitizen: VISA_DUAL_CITIZEN_NOTE }, p.app.visa);
  });

  window.GYF_DATA = {
    asOf: "2026-11-30", // fact check of every program shown on the site (Firecrawl, 2026-11-30)
    cycle: "2027–28",
    programs: programs,
    // Kept in the data (and on the admin page) but not shown on the site, or to AI agents, for now.
    // Remove a type or an id to bring those programs back.
    // Hidden Nov 30, 2026 after the audit: Yeud (site from 2015, may no longer run), Kulanu (website down),
    // Chosein Yehoshua (20+ only) and Bircas HaTorah (says it isn't a gap-year program).
    // (Mechinot were off the site until Nov 30, 2026; put "mechina" back in types to hide them again.)
    offSite: { types: [], ids: ["kesher-gevuras-yitzchok", "yeud", "kulanu", "chosein-yehoshua", "bircas-hatorah"] },
    labels: {
      // The matching categories: what 1 and 5 mean for each.
      categories: {
        academics:    { icon: "", label: "Academics", low: "Light, mostly experiences", high: "Intense, lots of classes" },
        internships:  { icon: "", label: "Internships", low: "Not part of my year", high: "Real job placements" },
        service:      { icon: "", label: "Community service", low: "A little", high: "A lot, hands-on" },
        structure:    { icon: "", label: "Structure", low: "Lots of free time", high: "Full daily schedule" },
        social:       { icon: "", label: "Social scene", low: "Quiet, smaller, more rules", high: "Big, lively, lots of freedom" },
        independence: { icon: "", label: "Independence", low: "Dorm, meals and counselors", high: "Own apartment, cook, budget" },
        peers:        { icon: "", label: "Israeli peers", low: "Mostly Americans", high: "Live with Israelis" },
        intl:         { icon: "", label: "International peers", low: "Mostly Americans", high: "Mostly from other countries" },
        hebrew:       { icon: "", label: "Hebrew", low: "English-friendly, light ulpan", high: "Full immersion, aim for fluency" },
        mobility:     { icon: "", label: "Home base", low: "One home base", high: "Move around Israel and the world" },
        adventure:    { icon: "", label: "Adventure", low: "Chill", high: "Hiking, army-style, travel abroad" },
        credit:       { icon: "", label: "College credit", low: "Don't need it", high: "Want transferable credit" },
        observance:   { icon: "", label: "Religious observance", low: "Little expected", high: "Full observance and daily learning" },
        jewishLearning: { icon: "", label: "Jewish learning", low: "Little or none", high: "Most of the day, Torah and text study" },
      },
      learning: { text: "Jewish text study", academic: "Regular academics", both: "Both", light: "Light on classes" },
      field: {
        business: ["", "Business & entrepreneurship"],
        tech: ["", "Tech & coding"],
        medicine: ["", "Medicine & health"],
        science: ["", "Science & research"],
        education: ["", "Education & youth leadership"],
        social: ["", "Volunteering & social impact"],
        advocacy: ["", "Politics, advocacy & Israel studies"],
        global: ["", "Languages & Middle East studies"],
        jewish: ["", "Jewish studies & Torah"],
        arts: ["", "Arts & media"],
        sports: ["", "Sports & fitness"],
        culinary: ["", "Culinary"],
        military: ["", "Army prep & IDF experience"],
        agriculture: ["", "Kibbutz, farming & the environment"],
      },
      type: {
        yeshiva: ["", "Yeshiva"],
        seminary: ["", "Seminary"],
        mechina: ["", "Mechina · pre-army"],
        university: ["", "University program"],
        gap: ["", "Gap year program"],
        movement: ["", "Youth movement year"],
        service: ["", "Service year"],
        aliyah: ["", "Aliyah & IDF"],
      },
      orientation: {
        pluralistic: "Pluralistic",
        conservative: "Conservative / Masorti",
        reform: "Reform / Progressive",
        "mo-coed": "Modern Orthodox · co-ed",
        orthodox: "Orthodox",
        secular: "Secular / cultural",
      },
      gender: { coed: "Co-ed", men: "Men", women: "Women" },
      city: {
        jerusalem: "Jerusalem", "tel-aviv": "Tel Aviv", kibbutz: "Kibbutz", north: "North",
        "gush-etzion": "Gush Etzion", "beit-shemesh": "Beit Shemesh", central: "Central Israel", abroad: "Travel abroad",
      },
      focus: {
        "text-study": "Jewish text study", academics: "Academics", internships: "Internships", volunteering: "Volunteering",
        leadership: "Leadership", "army-prep": "Army prep", travel: "Global travel", outdoors: "Hiking & outdoors",
        tech: "Tech", sports: "Sports", culinary: "Culinary", kibbutz: "Kibbutz life",
      },
      israeliPeers: { none: "International group", some: "Some Israeli contact", integrated: "Live with Israelis" },
    },
    deferralGuidance: [
      "Most colleges let admitted students defer for a gap year, but usually only after you commit and pay the deposit (typically by May 1). The deferral request deadline is often between May 1 and June 1. Check each college.",
      "Many colleges do not allow a deferred student to take courses for credit elsewhere during the gap year. If your program gives college credit (Year Course, Kivunim, TAU, Hebrew U, Bar-Ilan, Aardvark/JTS), ask the college whether that affects your deferral or your first-year status. Some programs let you opt out of credit.",
      "Contact the college even if its site is unclear or says no deferrals. Policies change, and some students get exceptions.",
      "Get the deferral approval in writing, and note any requirements during the year (some colleges ask for a plan or a mid-year check-in).",
    ],
  };
})();
