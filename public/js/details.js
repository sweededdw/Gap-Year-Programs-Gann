/*
 * What the year is actually like: typical week, housing, meals, Shabbat, trips, staff,
 * internships and tracks. Researched 2026-11-25 from each program's official site
 * (Masa only as a backup). Only what a source states; anything not stated is left out.
 *
 * Fields (all optional): week, day, housing, meals, shabbat, trips, staff, included,
 * internships: { offered, how, hours, sectors: [] }, tracks: [{ name, desc }], sources: [].
 */
window.GYF_DETAILS = {
  asOf: "2026-11-25",
  programs: {
    "year-course": {
      week: "Jerusalem semester: small-group classes plus informal experiences around Israel. Tel Aviv semester: your chosen track four days a week, plus a professionally guided trip each week.",
      housing: "Jerusalem: dorm suites of four at the Machon Institute campus in Kiryat Moriah (Armon HaNatziv). Tel Aviv: two hostel buildings, usually two roommates and up to six suitemates. Every suite has its own bathroom.",
      meals: "Full meal plan in Jerusalem. In Tel Aviv you get groceries every two weeks and cook in your suite. All program food is kosher.",
      shabbat: "Mandatory Shabbat or holiday programming is rare and always Shabbat-friendly. Friday-night group meals are common; regular prayer isn't required.",
      trips: "Weekly guided trips in the Tel Aviv semester and a week in Vienna and Budapest in the Jerusalem semester (included). Zman Yachad, the month between semesters, has Israel trips and volunteering, plus optional global trips (past ones: Rwanda, Portugal, Lapland, Thailand).",
      staff: "An education team and Year Course education director (instructors can help with academic accommodations), plus a security officer and committee.",
      included: "Housing, the Jerusalem meal plan and Tel Aviv groceries, health insurance, college credits, a transportation stipend, weekly trips and the European trip. Some tracks and global trips cost extra; airfare isn't included.",
      internships: { offered: true, how: "Year Course staff run a personal placement process to match you with a company or organization you choose. It includes interviews and skills assessments, and a placement isn't guaranteed.", hours: "Four days a week in the Tel Aviv semester.", sectors: ["Technology", "Entrepreneurship", "Arts and culture"] },
      tracks: [
        { name: "Internship track", desc: "Hands-on work in tech, entrepreneurship or arts and culture." },
        { name: "MDA medical volunteer track", desc: "Train and ride on Magen David Adom ambulances, in eight-hour shifts with Israeli volunteers around Tel Aviv." },
        { name: "Marva (IDF) track", desc: "Eight weeks of army-style training, hikes and drills in real army conditions." },
        { name: "Kibbutz Ketura track", desc: "Two months living and volunteering on Kibbutz Ketura in the Arava." },
        { name: "Pardes Jewish learning", desc: "Optional Jerusalem-semester add-on: Talmud, Midrash, Halacha and Machshava." },
      ],
      sources: ["https://www.youngjudaea.org/tel-aviv", "https://www.youngjudaea.org/jerusalem", "https://www.youngjudaea.org/custom-tracks", "https://www.youngjudaea.org/yc-faq", "https://www.youngjudaea.org/tuition"],
    },
    aardvark: {
      week: "About 16–20 hours a week at your internship or volunteer placement, plus weekly field trips, educational activities and Hebrew ulpan. Most weekends are free, with optional activities.",
      housing: "Furnished apartments shared only with other Aardvark students: downtown Jerusalem next to the Machane Yehuda market, and the Florentin neighborhood in Tel Aviv. Kitchens are equipped and there's Wi-Fi.",
      meals: "Not included. Apartments are encouraged to shop and cook together; Aardvark suggests budgeting about ₪1,000 a month for food.",
      shabbat: "Most weekends are free. Shabbatonim and overnight trips are part of the program, and there are two breaks: winter and Pesach.",
      trips: "Weekly field trips on private buses, such as a Tel Aviv graffiti tour, Herodion, the Ein Mabua spring, the Temple Mount, and Masada and the Dead Sea, plus overnights in the Negev and Judean Desert.",
      staff: "Counselors teach cooking, cleaning, budgeting and laundry, hold weekly apartment meetings, visit regularly and are on call 24/7 for emergencies.",
      included: "Tuition, housing, medical insurance, trips and seminars, local transportation and your placement. Meals and airfare aren't included.",
      internships: { offered: true, how: "Placement coordinators match you to an internship or volunteer placement based on your interests and skills, and staff coach you through the semester or year.", hours: "About 16–20 hours a week.", sectors: ["Media outlets", "Startups", "Marketing", "Fashion", "Hospitals", "Non-profits", "English teaching", "Archaeological dig", "Community gardening", "Zoo"] },
      tracks: [
        { name: "Classic", desc: "Internships, weekly trips and educational enrichment." },
        { name: "Tech", desc: "Hi-tech training and internships." },
        { name: "Service", desc: "Community service placements." },
        { name: "Culinary", desc: "A culinary course plus internships." },
      ],
      sources: ["https://aardvarkisrael.com/aardvark-israel/", "https://aardvarkisrael.com/aardvark-israel/tuition/", "https://aardvarkisrael.com/aardvark-israel/frequently-asked-questions/", "https://aardvarkisrael.com/jerusalem-apt/", "https://aardvarkisrael.com/tel-aviv-apt/"],
    },
    nativ: {
      week: "Fall: study in Jerusalem plus a weekly Erev Nativ evening of learning. Spring: volunteer work while living in a youth village or development town. Seminars and hikes run all year.",
      housing: "Fall: Beit Nativ at the Fuchsberg Center on Agron Street (Rechavia), in rooms of 2–4 with bathrooms and a shared basic kitchen. Spring: 2–3-person dorm rooms in a youth village, or apartments in a development town.",
      meals: "Included. Youth-village students eat in the dining hall; development-town students learn to cook and keep a kosher apartment.",
      trips: "Three tiyulim: a three-day Sukkot hike in the Judean Desert, six days through Ein Gedi, the Negev and the Eilat Mountains, and five days in the Galil and Golan. Seminar weeks include Israel Experience Week (archaeology, Hashomer Hachadash, Poland or India; the last two cost extra), Israel Today, Leadership Week and Israel Activism.",
      staff: "A director, assistant director, social worker, rabbinic intern and madrichim.",
      included: "Tuition and fees, housing, meals, medical insurance (not mental health, pre-existing conditions or dental), required transportation and planned touring. Flights and personal expenses aren't included.",
      internships: { offered: true, how: "Spring-semester volunteer placements in your youth village or development town; you choose the setting when you apply.", sectors: ["Nursery schools", "Teaching English", "After-school programs", "Kitchen and laundry", "Gardening and maintenance", "Magen David Adom"] },
      tracks: [
        { name: "Hebrew University", desc: "Fall-semester study setting; up to 21 academic credits." },
        { name: "Conservative Yeshiva", desc: "Fall-semester study setting." },
        { name: "Ulpan", desc: "Fall-semester Hebrew study." },
      ],
      sources: ["https://www.nativ.org/program/fall-semester/", "https://www.nativ.org/program/spring-semester/", "https://www.nativ.org/program/seminars-tiyulim-other-programming/", "https://www.nativ.org/the-nativ-experience/housing/", "https://www.nativ.org/about2/faq/", "https://www.nativ.org/about2/staff/"],
    },
    kivunim: {
      week: "Classes in Jerusalem between trips, plus a weekly service project, a weekly field trip in Israel, a weekly film series, a weekly guest lecturer on social change, and one evening of extra study such as Talmud or Basic Judaism.",
      housing: "The Mishkenot Sha'ananim guest house in central Jerusalem, plus housing on the international trips. Not covered on free weekends or vacations away from Jerusalem.",
      meals: "All meals are included, at home and on the trips, except free weekends and vacations.",
      trips: "Up to four international trips (8–10 weeks in all, 14–21 days each) to as many as 12 countries from Morocco to India, meeting artists, journalists, academics, religious leaders and officials, plus weekly field trips in Israel.",
      staff: "Faculty and guest lecturers from many fields; senior faculty member Moki Schwartz leads the weekly Israel field trips and helps on international travel.",
      included: "Round-trip airfare from New York, flights for the international trips, travel in Israel, housing and meals, a five-course 30-credit academic program, admissions and medical insurance. An optional Hebrew College transcript costs $1,700.",
      sources: ["https://www.kivunim.org/israel", "https://www.kivunim.org/travel", "https://www.kivunim.org/study", "https://www.kivunim.org/social-responsibility", "https://www.kivunim.org/admissions"],
    },
    hevruta: {
      week: "Classroom and beit midrash learning with Israeli and North American students, one afternoon of volunteering around Jerusalem, one morning interning at a nonprofit, committee work, student-led evening workshops, and Shabbat together at the end of the week.",
      housing: "Shared apartments, grouped by gender, in a building in south Jerusalem within walking distance of the Hartman Institute and shops. Madrichim live in the building.",
      meals: "Lunch at the Hartman campus and Shabbat meals on 'in' Shabbatot. Otherwise you get a stipend and shop and cook in your apartment, with help from madrichim. Fully kosher.",
      shabbat: "Alternates 'in' Shabbatot together, with communal Kabbalat Shabbat, and 'out' Shabbatot where you choose: many North Americans stay with Israeli peers' families. Breaks for Sukkot, winter and Pesach.",
      trips: "Hikes, city tours, regional tours in the north and south, a desert journey, a seminar on conflict and narrative, and Shabbatonim. Independent travel on free weekends needs prior approval.",
      staff: "Madrichim live on site and help with budgeting and logistics; staff help with medical appointments, and a social worker meets students weekly.",
      included: "Tuition ($39,000) covers housing, meals, programming, trips and staff. Health insurance is billed separately; budget for personal spending and travel.",
      internships: { offered: true, how: "Every week you spend one morning interning at a Jerusalem nonprofit.", hours: "One morning a week.", sectors: ["Jerusalem nonprofits", "Civil society"] },
      tracks: [
        { name: "Israeli politics", desc: "Elective focus." },
        { name: "Ethics and society", desc: "Elective focus." },
        { name: "Traditional text study", desc: "Elective focus." },
        { name: "Yeshiva track", desc: "Extra Talmud classes and one tractate studied in hevruta and a faculty shiur." },
      ],
      sources: ["https://www.hartman.org.il/program/hevruta-gap-year-program/"],
    },
    "torah-tech": {
      week: "Internships on Sunday, Tuesday and Thursday; Monday and Wednesday are full learning days in the beit midrash. Every day starts with davening, mussar and learning and ends with dinner, Maariv and night seder.",
      day: "8:00 Shacharit · 8:45 mussar · 9:00 morning seder · 9:45 breakfast. Internship days: work 10:15–6:00 (lunch 1:00, Mincha 2:00). Learning days: classes at 10:30, 11:30, 5:00 and 6:00. 7:30 dinner · 8:15 Maariv · 8:30 night seder.",
      housing: "Several apartments in Tel Aviv with kitchens, multiple bathrooms and living areas, near public transportation, gyms, shuls and beaches.",
      meals: "Breakfast, lunch and dinner are included.",
      shabbat: "Shabbatonim such as Shabbat in Tzfat and weekends in Tiberias. Rosh Hashanah, Yom Kippur, Simchat Torah and Shavuot together; no official programming over Sukkot and Pesach breaks.",
      trips: "Masada, Ein Gedi, the Old City, Tzfat, the Dead Sea, kayaking on the Jordan, surfing, paintball, the Tel Aviv Marathon, the Knesset and more, plus volunteering with Leket, ADI, Kitchen 94 and Shield the IDF.",
      staff: "Administrators, rabbanim and mentors who are educators and talmidei chachamim with professional careers.",
      included: "Meals, classes, trips, rent, internships and activities. Tuition is available by contacting Torah Tech; airfare, city transport, phone, health insurance and spending money are extra.",
      internships: { offered: true, how: "Torah Tech learns what each company needs, hand-picks students whose strengths fit, the company interviews and chooses, and Torah Tech stays in the loop after you start.", hours: "Three days a week, 10:15–6:00 (partners are told 30 hours a week, on site).", sectors: ["Software engineering", "Cybersecurity", "Finance", "Biotech", "Data & analytics", "Marketing", "Product", "Research labs", "Powtoon", "AutoFleet", "Watchful", "TLV Tech"] },
      sources: ["https://torahtech.co/", "https://torahtech.co/faq.html", "https://torahtech.co/interns/"],
    },
    maccabi: {
      week: "Changes by stage. On the kibbutz there are weekly meetings on leadership, Israeli news and Jewish identity; during Marva you get three free weekends.",
      housing: "Kiryat Moriah in Jerusalem for the Machon stage, a kibbutz for the kibbutz stage, and shared apartments in central Tel Aviv for the MDA stage, where you handle your own cleaning, laundry and cooking.",
      meals: "Included, though in some stages you get a weekly allowance to buy your own food.",
      shabbat: "Free weekends during Marva (stay with relatives or use the travel allowance) and a Hanukkah break.",
      trips: "Guided study tours around Israel in the Machon stage; recent cohorts have finished with a Shabbat in Eilat and visited the Dead Sea.",
      staff: "A program director, coordinators and madrichim who travel with the group, run activities and are your main daily contact.",
      included: "Medical insurance, meals, accommodation, transport, activities and staff supervision, per the 2022–23 program document. Airfare isn't included.",
      internships: { offered: false },
      tracks: [
        { name: "Machon LeMadrichim", desc: "Jerusalem course on Israeli society, Middle East conflicts, leadership, public speaking and project planning, with study tours and NGO volunteering." },
        { name: "Kibbutz", desc: "Live and work on a kibbutz: dining room, stable, agriculture, gardening or kindergartens." },
        { name: "Magen David Adom", desc: "A 60-hour first-aid course over 10 days, then ambulance shifts at MDA stations for those who pass." },
        { name: "Marva", desc: "A non-combat taste of army life with commanders 24/7. Requires registration, a medical review and an interview." },
      ],
      sources: ["https://maccabiusa.com/wp-content/uploads/2022/02/Maccabi-Gap-Year-22-23-Program.pdf", "https://www.maccabi.org/blog/staying-strong,-giving-back"],
    },
    "kol-ami": {
      week: "Classes on Zionism, Jewish history, philosophy, Hebrew, politics and Israel advocacy, plus Talmud, gender, group dynamics and presentation skills. One to two volunteering days a week and fitness training three times a week; everyone serves on a committee.",
      day: "No fixed timetable: participants run the branch day to day through committees (Shabbat and culture, army prep, trips, community service and more), each with a staff member.",
      housing: "Rooms of three to five. Some campuses have shared bathrooms, others en-suite. At Kibbutz Bachan the mechina is a small village within the kibbutz.",
      meals: "Communal. Participants usually cook breakfast and dinner; lunch is in a dining hall or catered. Strictly kosher.",
      shabbat: "Shabbat is kept in public spaces with a group Kabbalat Shabbat; you can go to local services. On free weekends you make your own plans, and staff help if you have none.",
      trips: "Three six-day seminars that participants help plan (navigation week, Judea and Samaria, streams of Judaism, army prep, desert trip), ending with Chovek Israel: a two-week north-to-south trip planned by the group.",
      staff: "A staff member supports each committee; professional fitness instructors lead training.",
      included: "$13,000 (Bachan, Yearim) or $15,000 (Kibbutz Amir) before the Masa grant, covering room, board, tuition and activities.",
      internships: { offered: true, how: "After the six-month core program you can stay three or more months for the Perek Bet internship program. The placement process isn't described." },
      sources: ["https://www.kolami.org.il/about", "https://www.kolami.org.il/our-campuses", "https://www.kolami.org.il/faq", "https://www.kolami.org.il/payments"],
    },
    "bnei-akiva-mechina": {
      week: "Alternating 'in' weeks at Beit Bnei Akiva (Torah classes, discussions, fitness, volunteering, leadership) and themed 'out' weeks: Jerusalem, Peoplehood, desert survival, navigation, combat fitness and IDF prep. Fitness three times a week; international participants have ulpan twice a week.",
      housing: "The Beit Bnei Akiva campus in Jerusalem, living with Israeli peers in a boarding-school-style setting.",
      meals: "Included except on 'out' Shabbatot and vacation. Groups budget, shop and cook together.",
      shabbat: "Alternating 'in' Shabbatot at Beit Bnei Akiva and 'out' Shabbatot (Thursday afternoon to Sunday morning) with family, friends or Israeli peers; staff find a place for anyone who needs one.",
      trips: "Three- to six-day seminars (Gush Etzion, navigation, Israeli society, Shoah, Zionism, army prep, desert survival), the two-week participant-planned Chovek Israel trip, and a Poland journey.",
      staff: "Professional staff, a director of Israel programs and a program rabbi. Keshev provides group sessions, one-on-one mental-health meetings and on-call support.",
      included: "2026–27: ₪95,000 for 9.5 months or ₪65,000 for six months, covering accommodation, food, transport, seminars, Shabbatot, staff and medical insurance. Airfare isn't included.",
      internships: { offered: true, how: "In the third semester overseas participants choose an internship or the Beit Midrash track. Internships are in Jerusalem, matched to your skills and interests.", hours: "Three days a week in your chosen track; the other two days are sports, classes, seminars and trips." },
      tracks: [
        { name: "Beit Midrash", desc: "Torah learning at a yeshiva (boys) or midrasha (girls) in Gush Etzion or Jerusalem." },
        { name: "Internships", desc: "A Jerusalem workplace placement matched to your skills and interests." },
      ],
      sources: ["https://www.worldbneiakiva.org/mechina-more"],
    },
    "bnei-akiva-kadima": {
      week: "Built in modules rather than a fixed week: kibbutz, MDA or Marva electives, internships, seminars, the Shvil Yisrael hike, an eco-village and volunteering. Optional nightly chevruta with madrichim and a weekly session with the program rabbi.",
      day: "Busy days with daily breaks, and some Friday mornings free.",
      housing: "Jerusalem: Chavat Hanoar youth village (Katamon) and Beit Bnei Akiva (Givat Mordechai). On kibbutz you live together and are hosted by a kibbutz family.",
      meals: "The group plans and cooks on a shared budget with staff help, and a hot meal is provided daily. Shabbat meals on 'in' Shabbatot; dietary needs (vegetarian, vegan, gluten-free, lactose-free) can be accommodated.",
      shabbat: "Alternating 'in' Shabbatot (at the base or hosted by communities) and free 'out' Shabbatot. Pesach together, with a seder the group prepares; breaks on Sukkot, Chanukah and Pesach.",
      trips: "Seminars, hikes and tiyulim around Israel, a two-week Shvil Yisrael hike with camping, and an optional Poland journey (extra cost).",
      staff: "Madrichim and staff support cooking, Shabbat plans and learning. Keshev provides group sessions, one-on-one mental-health meetings and on-call support.",
      included: "2027–28: ₪118,000, covering accommodation, food, transport, seminars, MDA/Marva electives, tiyulim, special Shabbatot including Pesach, staff and medical insurance. Airfare and Poland are extra.",
      internships: { offered: true, how: "Work-experience placements tailored to your interests; Kadima aims to match your field, though some fields may not be available.", sectors: ["Ministry of Health (a past participant's placement)"] },
      tracks: [
        { name: "MDA ambulance", desc: "Elective module (January–February), included in the fee." },
        { name: "Marva (IDF)", desc: "Elective module (January–February), included in the fee." },
        { name: "Torah Enrichment", desc: "Extra Tanach, Halacha and Jewish Thought, plus Chagim and Beit Midrash seminar weeks." },
      ],
      sources: ["https://www.worldbneiakiva.org/kadima"],
    },
    "habonim-workshop": {
      week: "Shorashim (kibbutz): ulpan and Sipur Ami on Sunday and Wednesday, volunteering on Monday, a group day on Tuesday, city tours on Thursday, Shabbat or a seminar at the weekend. Anafim (Tel Aviv): volunteering Sunday to Wednesday (Monday is preparation day) and a group day or tour on Thursday.",
      housing: "Shorashim: communal living on a northern kibbutz. Anafim: a group apartment in Tel Aviv chosen for safety and transport. Adama: Kibbutz Ravid for the farm-work portion.",
      meals: "Included. On kibbutz most meals are in the dining hall with members.",
      shabbat: "Friday and Saturday are Shabbat, a free weekend or a seminar.",
      trips: "A week in Poland, a World Habonim Dror gathering, a week-long Jerusalem conflict seminar, tours around Israel, and several weeks in Cape Town counseling at Habonim Dror South Africa's camp. Included except airfare.",
      staff: "One to three madrichim working with Israeli coordinators and the Philadelphia office, 2–5 educators on site during Shorashim, regular visits during Anafim, and a 24-hour contact.",
      included: "2027–28 tuition was due in fall 2026 but isn't posted yet; subsidies and scholarships are available. It covers housing, meals, ground transport, local health insurance, the South Africa trip, Poland, Hebrew lessons and programming; airfare isn't included.",
      internships: { offered: true, how: "Educational volunteering (messimot) rather than internships: in Anafim you learn the placements at the start and are paired with at least one other member, with weekly guidance.", hours: "Sunday, Tuesday and Wednesday in Anafim; daily farm work on Kibbutz Ravid.", sectors: ["Israeli youth", "Schools", "Youth clubs", "Habonim Dror South Africa camp", "Kibbutz Ravid farm work", "Work in Arab villages"] },
      tracks: [
        { name: "Shorashim (2.5 months)", desc: "Northern kibbutz: Hebrew, Jewish and Zionist history, Sipur Ami, volunteering and travel." },
        { name: "Anafim (3.5 months)", desc: "Live independently in Tel Aviv, volunteer with Israeli youth and train as leaders." },
        { name: "Adama (2 months)", desc: "Counselor at Habonim Dror South Africa's camp, then farm work on Kibbutz Ravid." },
      ],
      sources: ["https://www.hdnaisrael.org/program", "https://www.hdnaisrael.org/messima", "https://www.hdnaisrael.org/workshop-faq-s", "https://www.hdnaisrael.org/payment", "https://www.hdnaisrael.org/workshop-info"],
    },
    arevim: {
      week: "Volunteering four days a week, a weekly Israel-update talk or trip, and seminars on Israel, the Middle East and leadership. The Jerusalem program adds Jewish studies at Pardes twice a week.",
      housing: "Shared apartments in the Tel Aviv suburbs. Free time is spent in Florentin, at the beach and around the city.",
      meals: "No meal plan: a monthly ₪1,100 stipend covers food and transportation.",
      shabbat: "Holidays as a local, such as Yom Ha'atzmaut street parties, a Pesach seder, Rosh Hashanah and Yom Kippur programming.",
      trips: "Travel around Israel and day trips to museums, holy sites, hikes, nature reserves and communities, such as the north, the desert and the Kotel.",
      included: "$16,500 before the Masa grant: apartment, health insurance, the monthly stipend, a six-class ulpan voucher (Tel Aviv), your placement and trips. Airfare isn't included.",
      internships: { offered: false },
      tracks: [
        { name: "Social service (Sherut Leumi)", desc: "Choose a placement in health, education or welfare, matched to your strengths, such as Ichilov or Sheba hospitals, King Solomon School (Herzliya), the Chime's Foundation, a WIZO daycare or a youth disability center. Roles include nurse's aide, teacher's assistant and helping local staff with daily tasks." },
        { name: "Israel update", desc: "Weekly talks or trips on the conflict, politics and current affairs." },
        { name: "Jewish identity", desc: "Holiday and memorial-day experiences; Pardes classes in the Jerusalem program." },
      ],
      sources: ["https://www.hholamit.org.il/en/arevim/", "https://www.hholamit.org.il/en/apply-now-arevim-masa-year-of-service/"],
    },
    "shnat-netzer": {
      housing: "Jerusalem, a kibbutz, and Kibbutz Harduf (Project Ten).",
      trips: "Trips and seminars from the Jerusalem Machon, an optional Poland trip, and in the Long Maslul two summer months as a counselor at Reform and Progressive camps in North America or Europe.",
      internships: { offered: false },
      tracks: [
        { name: "Short Maslul", desc: "January–June: Machon, kibbutz, Harduf and seminars." },
        { name: "Long Maslul", desc: "January–October: adds two summer months (mid-June to mid-August) as a counselor at URJ or Netzer camps." },
        { name: "Machon LeMadrichei Chul", desc: "International campus in Jerusalem: Israel, Judaism and contemporary issues, with trips." },
        { name: "Kibbutz (Chalutziyut)", desc: "Work and live on kibbutz, including the Reform kibbutzim Lotan and Yahel in the Arava." },
        { name: "Project Ten – Harduf", desc: "Two months of farm work, green studies and volunteering with Arab and Jewish children." },
      ],
      sources: ["https://wupj.org/shnat-netzer/the-program/", "https://wupj.org/shnat-netzer/shnat-overview/"],
    },
    ytva: {
      week: "Three sedarim a day (morning, afternoon, night). Each talmid learns regularly with his rebbe, Sunday night is Seder Bayit at the rebbeim's homes, and Thursday night is Mishmar.",
      day: "5:45 Chovat Hatalmidim · 7:30 Shacharit · 9:00 morning seder · 12:15 Passion Shiur · 2:00 Soul Street · 3:00 afternoon seder · 8:00 Maariv · 8:15 night seder.",
      staff: "For those staying on: Shana Bet, army preparation, and housing, Shabbat meals and base visits throughout Hesder service.",
      tracks: [
        { name: "Shana Aleph", desc: "The gap year: Gemara, plus Passion Shiurim in philosophy, history, Tanach, tefillah, Chassidut and Rav Kook." },
        { name: "Hesder", desc: "Continue into combined yeshiva study and IDF service, with the yeshiva as your home base." },
      ],
      sources: ["https://ytvaisrael.org/"],
    },
    mtva: {
      housing: "Apartments in central Jerusalem, plus a stint living and working on a historic religious kibbutz.",
      trips: "'Learn and Tour' days that take Tanach and Halacha into the field, tiyulim (such as a three-day trip in the Shomron), Shabbatot around Israel, service-learning trips (such as teaching English in schools in the south), and Poland or Masa Shivat Tzion.",
      staff: "More than 20 educators; Shabbat at teachers' and rakazot's homes.",
      internships: { offered: true, how: "Service learning, volunteering and internships with Israeli organizations and communities. Placement details aren't published." },
      tracks: [{ name: "Optional Magen David Adom course", desc: "MDA training during the year." }],
      sources: ["https://mtvaisrael.org/", "https://mtvaisrael.org/program/"],
    },
    "tau-eli": {
      week: "For-credit Tel Aviv University courses alongside workshops, group activities, field trips, volunteer or service-learning work, and free time in Tel Aviv.",
      housing: "On-campus TAU dorms (Einstein or Broshim), subject to availability, with kitchens.",
      meals: "Not included; you cook in the dorm kitchens.",
      shabbat: "Open to all levels of observance. Friday-night dinners at least monthly with JLIC and a monthly Shabbaton with Shabbat-appropriate activities; shuls within walking distance.",
      trips: "Trips and excursions across Israel all year, tied to what you're studying (included).",
      staff: "Pre-arrival briefings, security training at orientation, and 24/7 access to the Lowy International student life team.",
      included: "$14,000 a semester or $28,000 a year: housing, insurance, courses and credit, workshops, trips and activities. Food and flights are extra.",
      tracks: [
        { name: "Israel and the Middle East", desc: "Israeli society, politics, the Israeli-Palestinian conflict and the region, with service learning and tours." },
        { name: "Jewish Peoplehood", desc: "Jewish history and heritage, including service at the ANU Museum of the Jewish People." },
        { name: "Entrepreneurship and Innovation", desc: "Startup skills, Tel Aviv's tech scene, and workshops in cybersecurity and AI." },
        { name: "Science and Human Thought", desc: "STEM students work with TAU research labs (cancer research, robotics, neuroscience, astrophysics); humanities students focus on writing, philosophy and literature." },
      ],
      sources: ["https://international.tau.ac.il/eli-gap-year", "https://international.tau.ac.il/housing", "https://international.tau.ac.il/safety_and_wellbeing"],
    },
    "huji-first-year": {
      housing: "Mount Scopus Student Village apartments with Israeli and international students: furnished, air-conditioned bedrooms, kitchens and laundry.",
      meals: "No meal plan. You cook in the apartment; kosher cafeterias and small supermarkets are nearby.",
      trips: "Field trips, plus Office of Student Life trips such as an Old City tour, the Dead Sea and holiday outings.",
      staff: "An academic advisor, plus multilingual Israeli madrichim who live in the Student Village.",
      internships: { offered: false },
      tracks: [
        { name: "Pre-Med / Pre-Health (with Fordham)", desc: "Prepares for medicine, dentistry, PA, vet, nursing and other health fields, with transferable credits." },
        { name: "Information Technology (with Fordham)", desc: "Systems analysis, databases, web programming, cybersecurity and software development, toward transferable credits." },
      ],
      sources: ["https://overseas.huji.ac.il/academics/undergraduate-programs/gap-year-programs/first-year/", "https://overseas.huji.ac.il/student-life/university-housing/"],
    },
    "bar-ilan-xp": {
      week: "Classes Monday–Thursday: Judaic studies in the morning, general studies in the afternoon. A leadership afternoon on Wednesday, optional evening programs, and a day trip every other Sunday.",
      day: "8:00 minyan or tefilla workshop · 9:00–12:00 Judaic studies · lunch · 12:00–4:00 general studies · optional evening activities (speakers, Krav Maga, TorahPlus beit midrash, sports) · midnight curfew Sunday–Wednesday.",
      housing: "Israel XP dorms in Ramat Ef'al with private buses to Bar-Ilan. Two to three per room for women, two for men; dorm counselors and staff families live on site, with 24/7 security at the entrance.",
      meals: "Optional kosher meal plan (one to three meals a day, priced separately), plus kitchenettes and nearby kosher restaurants.",
      shabbat: "Destination and community Shabbatonim; about half of weekends are free (the dorms stay staffed). Chanukah, Purim and an all-night Shavuot together; dorms close for Pesach.",
      trips: "Day trips every other week (volunteering, border visits, culture) and a multi-day tiyul each semester in the Golan and the Negev.",
      staff: "Dorm counselors, staff families, a campus coordinator, a learning coordinator and a wellness coach.",
      included: "Classes and credits, trips, the dorm, volunteer options and night activities. Airfare, health insurance, the meal plan and the optional Poland trip are extra.",
      internships: { offered: true, how: "Internships are available to XP students; selection is competitive.", sectors: ["Nanotechnology", "Psychology", "Marketing", "Social media", "Political science"] },
      tracks: [{ name: "TorahPlus", desc: "More learning: a weekly one-on-one with a staff member, a weekly small-group beit midrash night and a weekly guest lecture." }],
      sources: ["https://israelxp.com/academics/sample-schedule/", "https://israelxp.com/campus/dorms/", "https://israelxp.com/campus/meal-plan/", "https://israelxp.com/spirituality/shabbatonim-holidays/", "https://israelxp.com/experiences/internships/", "https://israelxp.com/admissions/tuition/"],
    },
    hakotel: {
      week: "Daily Torah learning and tefillah with shiurim, sedarim and chavruta learning, plus Thursday-night Mishmar.",
      day: "7:15 Shacharit, Halacha seder with an older chavruta, breakfast · 9:00 morning seder and shiur · 1:05 lunch · 3:00 Mincha · 3:15 afternoon learning · 6:15 ulpan / Israeli chavrutot / subject shiurim · 7:00 mussar seder · 7:30 dinner · 8:15 Maariv · 8:30 night seder · 10:30 optional shiurim.",
      housing: "Three-bedroom dorm apartments, most rooms with three beds. You can ask to live with Israeli or overseas roommates.",
      meals: "Breakfast, lunch and dinner are on the schedule.",
      shabbat: "Two of every three Shabbatot are in yeshiva, plus off-campus Shabbatonim; you can stay or leave any Shabbat. No classes over Sukkot, but the dorm stays open with two sukkot for eating and sleeping.",
      trips: "Multi-day trips to the Western Galil, Eilat, the Golan and Yam L'Yam, plus day trips to Chevron, Gush Etzion, Masada, Ein Gedi and the Old City. 'Yerushamayma' pairs 25 short Jerusalem tours with 25 emunah shiurim.",
      tracks: [
        { name: "Morning shiur levels", desc: "Fundamentals (English), Rishonim (English), Advanced (English) or Hebrew." },
        { name: "Subject learning", desc: "Gemara alongside Tanach, Halacha, Emunah, Machshava and Mussar." },
      ],
      sources: ["https://hakotel.org.il/english/student-life/daily-schedule/", "https://hakotel.org.il/english/student-life/shabbatot-and-yom-tov/", "https://hakotel.org.il/english/student-life/tiyulim/"],
    },
    orayta: {
      housing: "Dorms supervised by trained dorm counselors. Orayta's FAQ still places the dorms near the Kotel, but it was written before the 2026 move to Coresh St., so ask the office where students live now.",
      shabbat: "Many Shabbatot together, at the yeshiva and in communities around Israel; optional Shabbatot (stay or go) and 'out' Shabbatot with host families, which staff help arrange. Holidays together; dorms stay open over breaks except Yom Tov and Shabbat Chol Hamoed.",
      trips: "Group hikes, biking and outdoor activities over the holidays (some areas depend on security).",
      staff: "Dorm counselors and rebbeim who stay in touch with alumni.",
      tracks: [
        { name: "Gemara", desc: "Six morning-seder Gemara iyun shiurim plus bekiut." },
        { name: "Chumash and Tanach", desc: "Bereishit b'iyun, literary analysis of Tanach, classical parshanut, parsha perspectives." },
        { name: "Halacha, philosophy, Chassidut, prayer and Torat Eretz Yisrael", desc: "Further subjects in the curriculum." },
      ],
      sources: ["https://www.orayta.org/about/faqs.html", "https://www.orayta.org/about/curriculum.html", "https://www.orayta.org/about/yearly-schedule.html"],
    },
    "migdal-hatorah": {
      week: "Daily Torah study with afternoon tracks, a range of shiurim, night seder and independent learning, plus a Sunday-night vaad and Thursday-night Mishmar.",
      day: "7:45 Shacharit and breakfast · 9:00 preparation b'chavruta · 11:15 iyun shiurim · 12:30 lunch · 3:00 Mincha · 3:25 tracks or bekiut · 5:30 shiurim · 6:30 dinner · 7:30 night shiurim · 8:30 night seder · 10:00 Maariv and optional learning.",
      housing: "Furnished apartments (not dorms) in Modi'in, usually six to eight students each, with a kitchen, laundry, A/C, internet and a madrich in each apartment.",
      meals: "Three meals a day: American-style breakfast, dairy lunch, meat dinner, with options for dietary needs.",
      shabbat: "'In' Shabbatot about every three weeks with a rabbi and his family; free Shabbatot to visit friends or family, or stay with local families. Shabbatonim in other cities; many holidays together.",
      trips: "Past trips have included CERN in Geneva and Dubai; Modi'in has bus and train links to Jerusalem and Tel Aviv.",
      staff: "Madrichim and rebbeim guide chavruta preparation, and night seder can include one-on-one learning with rebbeim.",
      tracks: [
        { name: "Jewish & general philosophy", desc: "Afternoon track rotating by trimester." },
        { name: "Halacha", desc: "Afternoon track rotating by trimester." },
        { name: "Tanach", desc: "Afternoon track rotating by trimester." },
        { name: "Gemara bekiut", desc: "A traditional bekiut schedule instead of the afternoon tracks." },
      ],
      sources: ["https://www.migdalhatorah.org/schedule", "https://www.migdalhatorah.org/apartments", "https://www.migdalhatorah.org/cuisine", "https://www.migdalhatorah.org/shabbat", "https://www.migdalhatorah.org/mission"],
    },
    kby: {
      week: "Intensive beit midrash learning with a weekly shiur klali and sicha, optional chugim and informal learning. An 'out' Shabbat about every third week, and short Friday tiyulim during the year.",
      day: "Morning seder for iyun, shiur at 12:00, afternoon seder usually for bekiut, and night seder to review or learn more. There's also an English bekiut shiur and optional Tanach, Jewish thought, Mussar and Halacha.",
      housing: "Rooms shared by two shana alef students and two older talmidim; roommate requests are honored when possible.",
      meals: "Three meals a day: meat lunch, light dairy supper, with salads and spreads.",
      shabbat: "Yeshiva stays open on 'out' Shabbatot and rebbeim often host students. In-yeshiva Shabbat: Carlebach Kabbalat Shabbat, a Friday-night tish, a morning shiur and melave malka.",
      trips: "Two big tiyulim (the north and the Negev), after Sukkot and after Pesach.",
      staff: "Rebbeim help arrange chavrutot. Each first-year has an older talmid (mevugar) to learn with and a kollel 'bayit cham' for mussar seder.",
      sources: ["https://www.kby.org/english/students/", "https://www.kby.org/english/students/?id=38"],
    },
    ashreinu: {
      week: "Torah study, individual and group chessed, a weekly tiyul day, and gym and intramurals at night.",
      day: "8:00 wake-up · 8:10 TED Talks · 8:30 Shacharit · 9:20 breakfast · 9:50 chaburot · 10:50 morning shiur · 1:00 Mincha · 1:15 lunch · 2:00 chessed or afternoon classes · 7:00 dinner · 7:30 night seder · 8:45 Maariv · 9:00 beit midrash chavrutot · 9:45 gym and intramurals.",
      meals: "Breakfast, lunch and dinner are on the schedule.",
      trips: "A full tiyul day each week, overnight trips, and an annual Poland trip.",
      staff: "Classes average seven students, with individual guidance from rebbeim.",
      sources: ["https://ashreinu.org.il/daily-schedule/", "https://ashreinu.org.il/events/", "https://ashreinu.org.il/torah-study/"],
    },
    "migdal-oz": {
      week: "A flexible schedule built from morning seder, afternoon shiurim and evening seder. Gemara iyun three or four mornings a week; afternoons can be chavruta, chessed, extracurriculars or personal time.",
      day: "Mornings: Gemara b'iyun. Afternoons: Tanach, Halacha and Machshava classes. Evenings: chavruta bekiut in Tanach, Machshava or Gemara, each with a weekly shiur. The beit midrash is always open.",
      housing: "Apartment-style dorms on Kibbutz Migdal Oz in Gush Etzion: five per unit (two overseas, three Israeli), with a kitchenette, bathroom, A/C and heat. Free laundry for overseas students and 24/7 campus security.",
      meals: "Three meals a day.",
      trips: "30 minutes from Jerusalem and a 15-minute walk from Efrat's shops and clinics.",
      staff: "Teachers include the Roshei Yeshiva of Har Etzion; Rabbanit Shayna Goldberg is Mashgicha Ruchanit, and the Eim Bayit's home is open to overseas students.",
      tracks: [
        { name: "Regular Gemara shiur", desc: "Three mornings a week, building independent skills and Aramaic." },
        { name: "Advanced Gemara shiur", desc: "Four mornings a week, focused on the conceptual sugya." },
        { name: "Evening bekiut", desc: "Choose Tanach, Machshava or Gemara, in chavruta." },
      ],
      sources: ["https://skamigdaloz.org/en/weekly-schedule/", "https://skamigdaloz.org/en/accommodations-and-security/", "https://skamigdaloz.org/en/our-faculty/"],
    },
    nishmat: {
      week: "Four English classes a week (per the program page), tiyulim with Israeli students, and extra trips for overseas students.",
      housing: "Dorm housing is included.",
      meals: "Two meals a day, including a hot lunch.",
      staff: "An English-speaking rakezet, personal guidance from Rabbanit Atara Eis (Dean) and Rav Da'vid Sperling (Rosh Beit Midrash), and mentoring after the year.",
      included: "Tuition, dorm, two meals a day, basic medical insurance and extracurriculars. A $3,000 non-refundable deposit reserves your place; the application fee is $125.",
      sources: ["https://nishmat.co.il/en/program/shana-baaretz/", "https://nishmat.co.il/en/sba-registration/"],
    },
    "ein-hanetziv": {
      week: "Sunday–Thursday study: morning, afternoon and evening classes in Gemara, Halacha, philosophy, Tanach and Jewish thought, with group activities and volunteering.",
      day: "8:00 Shacharit · 8:30 breakfast · classes from 9:00–9:30 · lunch 12:30–1:00 · afternoon learning from 2:00–3:00 · 7:00 dinner · 7:45 Maariv · evening classes or activities until 10:00 (varies by day).",
      housing: "Modern dorm rooms for three, with A/C, a kitchenette and a private bathroom. The kibbutz has laundry service, a clinic and a grocery store.",
      meals: "Dining room serving weekday and Shabbat meals: breakfast, lunch and dinner.",
      shabbat: "'In' Shabbatot with classes and guest speakers, and free Shabbatot.",
      staff: "An Em Bayit is always on hand.",
      tracks: [{ name: "Five areas of study", desc: "Tanach, Talmud and rabbinic literature, Halacha, Jewish thought, and Chassidut." }],
      sources: ["https://www.midrasha.co.il/en/", "https://www.midrasha.co.il/wp-content/uploads/2025/11/en.pdf"],
    },
    michlalah: {
      week: "Text-based classes in Tanach, Halacha, Mussar and Machshava.",
      trips: "The year includes experiencing Jerusalem and exploring Israel; specific trips aren't listed.",
      tracks: [
        { name: "Machal Alef", desc: "The main overseas program, about 100 students." },
        { name: "Machal Bet", desc: "A smaller overseas division, about 30 students." },
      ],
      sources: ["https://www.michlalahmachal.com/machal", "https://www.michlalahmachal.com/about-us"],
    },
    lindenbaum: {
      week: "Modular learning: Tanach two or three mornings a week or Gemara two to five mornings, with special seminars and field trips on Tuesday mornings, plus a chessed program.",
      day: "Tanach students add Rav Menachem Leibtag's Torah Seminar in the afternoon and bekiut Tanach at night; Gemara students can add bekiut Gemara or Daf Yomi.",
      housing: "Renovated dorms at the Tilles Women's Campus in Arnona, Jerusalem, with kitchenettes, year-round security, and an Av and Eim Bayit and madrichot living on site. The dorm never closes, including Shabbat, chagim and vacations.",
      meals: "Three meals a day while classes are in session, including Shabbat and chagim spent at the midrasha.",
      shabbat: "Every 2–3 weeks a Shabbat together, on campus or in communities such as Efrat, Tzfat or Mitzpeh Ramon. You can always stay at the midrasha, which has a Shabbat minyan, and staff help find hosts.",
      trips: "Tiyulim from the Galil and Golan to the Negev; a Poland journey (Lodz, Warsaw, Lublin, Krakow); and Masa Ba'aretz with hiking, volunteering and community visits.",
      staff: "Regular meetings with a faculty mentor for a personal spiritual-growth plan.",
      tracks: [
        { name: "Gemara", desc: "Two to five mornings a week, plus bekiut Gemara or Daf Yomi." },
        { name: "Tanach", desc: "Two or three mornings a week, plus Rav Leibtag's afternoon seminar and evening bekiut." },
        { name: "Matmidot Scholars", desc: "A selective cohort for learning, writing and leadership, ending in an article in its Torah journal." },
      ],
      sources: ["https://www.midreshet-lindenbaum.org.il/gemara-tanach-track/", "https://www.midreshet-lindenbaum.org.il/matmidot-track/", "https://www.midreshet-lindenbaum.org.il/shabbatot-and-chagim/", "https://www.midreshet-lindenbaum.org.il/our-campus/", "https://www.midreshet-lindenbaum.org.il/tiyulim/"],
    },
    "fzy-year-course": {
      week: "Jerusalem semester at the Machon Institute (core courses, electives, and practical courses with site visits), then Zman Yachad, then a Tel Aviv semester on your track with ulpan twice a week. Provisional 2027–28 calendar: winter break Dec 20–Jan 5, Zman Yachad Jan 5–24, spring semester from Jan 25, spring break Apr 11–20.",
      trips: "A week in Poland during the Jerusalem semester, weekly trips and Yom Tnuah outings, and Zman Yachad electives, global trips and hiking. Optional add-ons include global trips, surfing, sports and business programs.",
      included: "Return London–Tel Aviv flights, the Magen David Adom track option (if accepted) and a partial food subsidy.",
      internships: { offered: true, how: "The Tel Aviv semester has an internship/volunteering track. FZY doesn't describe the placement process." },
      tracks: [
        { name: "Internship / volunteering", desc: "Tel Aviv semester track." },
        { name: "Magen David Adom", desc: "Medical track, subject to acceptance." },
      ],
      sources: ["https://www.fzy.org.uk/yearcourse", "https://www.fzy.org.uk/programmebreakdown"],
    },
    "ba-torani": {
      housing: "At your partner yeshiva or midrasha for most of the year.",
      shabbat: "Shabbatonim and Shabbat Irgun with an Israeli Bnei Akiva branch.",
      trips: "Succot and pre-Pesach seminars, tiyulim, a kibbutz stint, volunteering, and a Pesach seder together, from the September opening to a closing Shabbaton in June.",
      tracks: [{ name: "Partner institutions", desc: "Yeshivat Eretz Hatzvi, Yeshivat Hakotel, Midreshet Harova and Midreshet Amit." }],
      sources: ["https://www.worldbneiakiva.org/torani"],
    },
    "ba-mta": {
      trips: "Tiyulim, Sar-El army-base volunteering (not always open to the whole group), kibbutz and summer educational volunteering, a Poland journey and Shoah seminar, a seder and Shabbatonim.",
      shabbat: "Shabbat Irgun with Israeli Bnei Akiva branches.",
      included: "₪115,000 (2026): tuition, seminars, tiyulim, accommodation, special Shabbatot, group transport, staff and medical insurance.",
      tracks: [{ name: "Partner institutions", desc: "Machon Maayan, Midreshet Harova, Yeshivat Eretz Hatzvi and Yeshivat Har Etzion." }],
      sources: ["https://www.worldbneiakiva.org/mta"],
    },
    "yachad-mechinot": {
      week: "It depends on the mechina you choose. Typically: discussion-based classes on Israeli society, Zionist history, Jewish studies and identity, plus volunteering in public schools and after-school programs, visits with the elderly and special projects. All in Hebrew, with Israeli peers.",
      housing: "You live with your mechina group, which governs itself through committees, a shared budget and planning its own trips and culture.",
      trips: "Seminars in different parts of Israel; some mechinot hike the Israel National Trail.",
      // Schedules, tuition and the rest vary by mechina; Yachad's own pages compare them.
      downloads: [
        { label: "Compare Yachad mechinot", url: "https://mechinot.org.il/en/yachad/m", note: "schedule, tuition and details for each mechina, on mechinot.org.il" },
        { label: "Intro video", url: "https://www.youtube.com/watch?v=9vZbUzYSrFg", note: "on YouTube" },
      ],
      sources: ["https://mechinot.org.il/en/yachad", "https://mechinot.org.il/en/yachad/m"],
    },
    "tzofim-sherut": {
      week: "Your service placement: community centers, a local Tzofim chapter, after-school programs, or schools as a social counselor or assistant teacher, alongside Israeli Tzofim alumni.",
      housing: "A commune of 5–8 Israeli and overseas Tzofim in an Israeli town.",
      staff: "Two preparation seminars before you leave (one includes a Hebrew fluency check), a placement and location assignment, and an opening seminar in Israel.",
      sources: ["https://www.israelscouts.org/gap-year", "https://www.israelscouts.org/apply-for-gap-year"],
    },
    "garin-tzabar": {
      week: "Hebrew study and preparation for aliyah and the IDF, living as a garin (group) in a host community.",
      housing: "Full board in a host kibbutz or community.",
      staff: "Help with civil and IDF bureaucracy, and social, emotional and practical support before, during and after army service.",
      sources: ["https://garintzabar.org/", "https://garintzabar.org/about/"],
    },
    "shnat-betar": {
      week: "Starts with a four-month Machon LeMadrichim course in youth leadership, Judaism, Zionism and Jewish history, then movement placements with Masa Betar in Ariel and Tel Aviv.",
      housing: "Jerusalem (Kiryat Moriah) during the Machon, then Ariel and Tel Aviv.",
      trips: "Seminars and travel around Israel, a Poland seminar, and a Betar camp in Rome (subject to Marva permission).",
      internships: { offered: false },
      tracks: [
        { name: "Marva", desc: "An IDF army experience." },
        { name: "Ariel", desc: "Meet local Betar members and work with Israeli children at a school." },
        { name: "Volunteering", desc: "At the Jabotinsky Center and other NGOs." },
      ],
      sources: ["https://betar.org.il/en/shnat/"],
    },
  },
};

// ---- Program replies (Nov 28–29, 2026): schedules, catalogs and brochures the programs sent us ----
// `day` uses " · " between entries so it shows as a schedule (time on the left, activity on the right).
// `downloads`: [{ label, url, note? }]. Files we host live in public/programs/<id>/ (relative links, so file:// works too); others link to the program.
(function (P) {
  P.moriah = {
    week: "You build your own schedule from 160+ courses (Fall 5787 catalog): Chumash, Parshah, Nach, Halachah, Torah She-Be'al Peh, Emunah, Hashkafah, Tefilah, self-improvement, relationships, history and society. At least 37 hours a week, 8 or more of them in the afternoon. Hilchot Shabbat and the Monday 4 PM Shiur Klali are required. Up to 8 chavrutot & chaburot (CnC) periods a week for independent and small-group learning. You can switch courses every night until after Sukkot, on midmorechoices.com. Shana Aleph and Shana Bet have separate morning tracks; Sunday and Tuesday mornings are the same, and so are Monday and Thursday. Optional weekly chavruta with students from Midreshet Darkaynu, a seminary for young women with special needs.",
    day: "8:15 Shacharit in the beit midrash · 9:00–1:00 Morning shiurim in four 50-minute blocks, plus chavrutot & chaburot · 1:00–2:45 Lunch break · 2:45 Mincha in the beit midrash · 3:00–5:50 Afternoon shiurim (Monday 4:00: Shiur Klali) · 6:00–7:30 Dinner break · 7:30–9:20 Night seder (Monday evening is free) · 9:30–10:20 Late-night beis on Sunday, Tuesday and Wednesday; Thursday Mishmar with food",
    staff: "Every student has a rakezet, a personal faculty mentor she meets one-on-one every week all year, and spends Shabbat at her rakezet's home. Menahel: Rabbi Eitan Mayer. Menahelet: Mrs. Bracha Krohn.",
    tracks: [
      { name: "Shana Bet Leadership Program", desc: "Separate courses, shabbatonim and tiyulim, led by Rav Jason Knapel." },
      { name: "MVP", desc: "The Midmo-Kedma volunteering program." },
    ],
    downloads: [{ label: "Course catalog, Fall 5787 (PDF)", url: "programs/moriah/shiur-offerings-fall-5787.pdf", note: "81 pages, 14 MB" }],
    sources: ["https://www.midreshetmoriah.org/"],
  };

  P["tomer-devorah"] = {
    week: "Classes in Halacha, Hashkafa, Tanach, Middot and Tefillah, plus practical courses such as Your Kosher Kitchen and Binyan Habayit. Hilchot Shabbat has Ashkenazi and Sephardi tracks (Monday and Wednesday at 2:30). Sunday at 11:10 is homeroom with your mechanchot. Tuesday afternoon is chessed (4:00–6:00), with classes again in the evening. Wednesday has an assembly from 12:10 to 1:30. Evening classes run Sunday, Tuesday and Thursday.",
    day: "8:30–9:00 Tefilla · 9:00–10:50 Classes in 50-minute blocks · 10:50–11:10 Break · 11:10–1:00 Classes (Sunday 11:10: homeroom with mechanchot) · 1:00–2:30 Lunch and Mincha · 2:30–6:20 Afternoon classes, including Hilchot Shabbat and Beit Midrash / Hashkafa · 6:30–9:20 Evening classes (Sunday, Tuesday and Thursday; Thursday until 10:20)",
    downloads: [{ label: "Weekly class schedule, Fall 2026–27 (PDF)", url: "programs/tomer-devorah/weekly-schedule-fall-2026-27.pdf" }],
    sources: ["https://www.tomerdevorah.net/"],
  };

  P["torat-shraga"] = {
    day: "8:00 Shacharis, then a short explanation about tefilla · Breakfast · 9:20 Halacha · 9:40 Pre-shiur Jewish philosophy · 10:00 Gemara b'iyun (morning shiur) · 12:45 Mincha · 1:00 Lunch · 1:00–3:00 Break · 3:00 Yiras Shamayim chaburas · 3:40–6:00 Afternoon Gemara bekiyus · 6:30 Dinner · 7:30 Shana Alef / Shana Bet chavrusas · 8:00 Maariv · 8:15 Jewish philosophy chaburas · 9:00 Jewish philosophy shiur",
    sources: ["https://toratshraga.com/"],
  };

  P["lev-hatorah"] = {
    week: "Morning seder has five options, each matched to your level, and every morning shiur has a shoel u'meshiv who learns with you in the beit midrash. The afternoon break has chesed, an intramural basketball league, a music room, Jewish meditation, a weight room and optional chavrutot and mentoring. Afternoon classes include Chumash, Chasidut, Rav Kook, Halacha, Tefilla, Machshava, Bein Adam l'Chaveiro and Essentials, then Kinyan Torah chavrusa learning (or Shana Bet bekiyus Gemara or Shana Aleph ulpan) and electives such as Dating & Marriage, Personal Growth, Campus Leadership, 21st Century Zionism and Machshevet HaRav Soloveitchik. Tuesday night is free (Ma'ariv at 6:30). Thursday night ends with a sicha and mishmar with tcholent and kugel.",
    day: "8:00 Shacharit · 9:00 Breakfast · 9:30 Morning seder (five levels) · 1:00 Mincha, lunch and afternoon break · 3:00 Afternoon classes · 4:00 Kinyan Torah chavrusa learning, Shana Bet bekiyus Gemara or Shana Aleph ulpan · 5:00 Electives · 6:00 Dinner and evening break · 7:45 Shana Aleph / Shana Bet chavrutot · 8:30 Night shiur (five options) · 9:30 Ma'ariv · 9:45 Optional late-night learning",
    shabbat: "Shabbatonim, and Shabbat Ba'aretz with Lev HaTorah alumni who have made aliyah. Celebrations for Yom HaAtzmaut and Yom Yerushalayim and a commemoration of Yom HaZikaron.",
    trips: "Tiyulim that take a fresh look at places you think you already know, and a journey to Poland. Guest speakers and \"Baderech\" programming.",
    staff: "Rosh HaYeshiva Rav Boaz Mori and S'gan Rosh Yeshiva Rav Michael Cytrin. Most rebbeim live a short walk from the yeshiva, many have served or still serve in the IDF, and there is a director of guidance.",
    tracks: [
      { name: "Lev LaChayal", desc: "The yeshiva's lone-soldier center (since 2015) for students who draft into the IDF and want a yeshiva's support: more than 340 alumni and 60 active soldiers, with another 50 preparing for their 2027 draft." },
    ],
    downloads: [{ label: "Brochure 5787 (PDF)", url: "programs/lev-hatorah/brochure-5787.pdf" }],
    sources: ["https://levhatorah.org/wp-content/uploads/2026/11/brochure-5787.pdf", "https://levhatorah.org/student-life/"],
  };

  P["beit-yisrael-mechina"] = {
    week: "18 courses a week taught from a broad range of perspectives: Talmud in the beit midrash, modern Israeli society and Zionism, Jewish philosophy, Hebrew poetry and literature, Chassidic thought, Jewish history and the history of Jerusalem. You volunteer at least 10 hours a week (three afternoons) in Gilo: tutoring and mentoring children and teens, visiting elderly residents, helping in kindergartens and schools, community gardens and a local youth movement. IDF preparation includes fitness, orienteering and meetings with military personnel. In the sample timetable, Wednesday morning is community service and Sunday afternoon is mentoring, volunteering with the elderly and community work; classes range from Philosophy of the Sages, a Talmudic beit midrash and Chassidut to creative writing, cinema and art, the media and current events, political thought and the Middle East. Thursday afternoon sums up the week, then Shabbat preparation or heading home, and once a month the mechina director gives a lecture.",
    housing: "You live, learn and volunteer together as a diverse group in the Gilo Aleph neighborhood, as part of the Beit Yisrael / Kvutzat Reut urban kibbutz community.",
    trips: "Treks and 4–6 day field seminars across Israel: the desert, the Negev, the Galilee, development towns, and Judea and Samaria, meeting the people who live there.",
    day: "8:00–8:30 Assembly and breakfast (Monday: 6:45 calisthenics, 8:30 breakfast) · 8:30–13:15 Morning classes, mostly in two smaller groups · 13:00–14:30 Lunch · 14:30–19:15 Afternoon classes, group work, volunteering, fitness and cleaning shifts · 19:30–20:30 Evening meal · 20:30–22:00 Evening program",
        staff: "Director Hoshea Fridman-Ben Shalom, a rebbe from the house of Ruzhin and a brigadier general in the IDF. Teachers and staff are members of the Beit Yisrael community. The group governs itself through committees, from cooking meals to planning seminars, Shabbatot and volunteer projects.",
    downloads: [{ label: "Sample weekly timetable (image)", url: "https://reut.org.il/wp-content/uploads/2022/06/Timetable-Mechina.jpg", note: "on the Beit Yisrael site" }],
    sources: ["https://reut.org.il/en/mechinat-beit-yisrael/", "https://mechinot.org.il/en/yachad/m/beit-yisrael"],
  };

  // Hevruta: Cohort 13 (2026–27) weekly schedule.
  Object.assign(P.hevruta, {
    week: "Sunday: opening the week with madrichim, Jewish Peoplehood Lab, Current Events (Tani Frank / Donniel Hartman), the Israeli-Palestinian conflict (Tal Becker) or a Shared Society mini-course, a chanich-led class and, in the first semester, Hebrew ulpan. Monday: electives, Talmud, the yeshiva-track shiur and an afternoon of volunteering. Tuesday: the Edward Fein Campus Leadership Preparatory Seminar, Talmud, beit midrash, committees and Sayeret activism, and a culture and community night. Wednesday: internships in the morning, electives, a chanich-led class or town hall, and Hebrew ulpan. Thursday: A Living Narrative (Benji Zoller), Judaism and Liberalism (Tomer Persico), theology and piyutim electives, and Wrapping Up the Week. Friday: optional tefillah, free time and Shabbat prep, then communal Kabbalat Shabbat. Core classes are separate for the gap year and the mechina.",
    day: "9:00–9:15 Morning announcements · 9:15–12:00 Core classes, Talmud and electives · 12:00–1:00 Lunch · 1:00–4:45 Classes and electives, volunteering, committees and chanich-led classes · 5:00–6:30 Hebrew ulpan (Sunday and Wednesday, first semester) · 6:30–8:30 Dinner at the apartments · 8:30–10:00 Evening: workshops, culture and community night, erev madrichim, or cleaning and shopping",
  });

  // Kivunim: staff from "The KIVUNIM Story" (Oct 2026).
  Object.assign(P.kivunim, {
    staff: "President and founder Peter A. Geffen (also founder of the Heschel School in New York); Rabbi Pierpaolo Punturello, Director of the Gap-Year Program; Lea Landowne Leiter, Associate Director; Amal Nagammy, Dean of Students. Senior faculty member Moki Schwartz leads the weekly Israel field trips and helps on international travel; guest lecturers come from many fields.",
    downloads: [{ label: "The KIVUNIM Story, Oct 2026 (PDF)", url: "https://drive.google.com/file/d/11VhSMfr3QRjs2aR00bEp6O1tcZEht_Lz/view", note: "31 MB, on Google Drive" }],
  });
  P.kivunim.sources = P.kivunim.sources.concat(["https://drive.google.com/file/d/11VhSMfr3QRjs2aR00bEp6O1tcZEht_Lz/view"]);

  // Aish Gesher Women (efg@aish), from its FAQ and faculty pages (Nov 29, 2026).
  P["aish-gesher-women"] = {
    week: "Classes every day, morning and afternoon, with night seder in the evening. Monday evenings are off. On Tuesdays you learn at the Aish World Center in the morning and do chessed in the afternoon. Learning mixes text analysis, philosophy, experiential classes, discussion and life skills.",
    day: "9:00–12:30 Classes · 12:30–3:00 Break · 3:00–6:15 Classes (some days until 6:45) · Break until 8:00 · 8:00–9:30 Night seder",
    housing: "Dorms with madrichot.",
    meals: "Breakfast, lunch and dinner are catered Sunday to Thursday. Allergies are accommodated where possible, and there's a kitchen for anyone who needs to make her own food.",
    shabbat: "Shabbatonim a few times a year and a mandatory in-Shabbat every month; otherwise visit communities around Israel or get set up locally. A staff family is always on campus for Shabbat, and there is programming or help finding places for chagim. Pesach break is the month of Nissan.",
    trips: "Tiyulim all around Israel through the year, and a trip to Poland (restrictions permitting). Students also lead chessed projects from start to finish, such as organizing a wedding or a bar/bat mitzvah or delivering groceries to families in need.",
    staff: "Madrichot live in the dorms. Dean of Students Dena Rich meets each student periodically, and every student has her own staff member she checks in with weekly. Menahelet: Aleeza Lebowitz. Executive Director: David Cutler. Educational Director: Ora Schrier. Rosh Yeshiva: Rav Yitzchak Berkovits.",
    downloads: [
      { label: "Sample schedule (PDF)", url: "https://aishgesherwomen.com/wp-content/uploads/2025/08/EFG-Schedules.pdf", note: "12 MB, on the Aish Gesher Women site" },
      { label: "Course catalog (PDF)", url: "https://aishgesherwomen.com/wp-content/uploads/2024/08/Course-Catalog-A4.pdf", note: "49 pages" },
    ],
    sources: ["https://aishgesherwomen.com/faq/", "https://aishgesherwomen.com/meet-your-faculty/"],
  };

  // Housing from Israel Central Station (Nov 30, 2026), for programs whose pages had none.
  [["havineini", "Dormitory with porches, a patio and a student kitchen."],
   ["michlalah", "Air-conditioned, apartment-style dorms, 2–3 students per room, with a kitchen and shared eating area. An Eim Bayit and madrichot live on campus around the clock; the campus has a pool, basketball court, library and student lounge."],
   ["midreshet-lev", "New apartment buildings in Neve Shamir (Ramat Beit Shemesh), with three home-cooked meals each school day. (Masa lists university dorms; ask which is current.)"],
   ["ytva", "Yeshiva dormitories; dorm life is part of the program."]].forEach(function (x) {
    P[x[0]] = P[x[0]] || {};
    if (!P[x[0]].housing) P[x[0]].housing = x[1];
  });

  // Hashomer Hatzair Shnat: how the Australian branch lays out the year (Nov 30, 2026).
  P["hashomer-shnat"] = Object.assign(P["hashomer-shnat"] || {}, {
    week: "As the Australian branch describes it: opening seminars; about 4 months at the Machon, a training institute for youth leaders from abroad shared with other Zionist youth movements; a trip to Poland; commune life with your group, volunteering in underprivileged communities; and 3 months on Kibbutz Gan Shmuel, with classes and kibbutz work several times a week.",
    housing: "You live together as a collective group, the Shnat Kvutza, on kibbutz and in an urban commune.",
    sources: ["https://campshomria.com/"],
  });
  // Arevim extras from Hanoar Hatzioni's programs page (Nov 30, 2026).
  P.arevim.trips = P.arevim.trips + " The year ends with a diving course in Eilat.";
  P.arevim.week = P.arevim.week + " There's also a startup and entrepreneurship course.";

  // Heichal Yerushalayim: its published daily schedule (sent Nov 30, 2026).
  P["heichal-yerushalayim"] = Object.assign(P["heichal-yerushalayim"] || {}, {
    day: "8:15–9:15 Shacharit · 9:15–9:45 Breakfast · 9:45–10:15 Mussar schmooze or Tefillah Explained · 10:15–12:45 First seder: Gemara · 1:00–3:30 Lunch break · 3:30–5:00 Second Gemara seder · 5:00–6:00 Halacha seder · 6:00–6:30 Mincha and Arvit · 6:30–8:45 Dinner break · 8:45–10:00 Night seder",
    week: "Night seder changes by the day: Sunday chavrutot; Monday chavrutot or Mussar night; Tuesday chavrutot or a Parasha class; Wednesday an in-depth Parasha chabura (iyun parasha); Thursday chavrutot or a Hashkafa class.",
    sources: ["https://heichalyerushalayim.com/"],
  });
  // Calendars and schedules on the programs' own sites.
  P["migdal-hatorah"].downloads = (P["migdal-hatorah"].downloads || []).concat([{ label: "Yeshiva calendar", url: "https://www.migdalhatorah.org/calendar", note: "on the Migdal HaTorah site" }]);
  P["moreshet-yerushalayim"] = Object.assign(P["moreshet-yerushalayim"] || {}, {
    downloads: [{ label: "Weekly schedule", url: "https://www.moreshetyerushalayim.com/student-life#schedule", note: "on the Moreshet Yerushalayim site" }],
    sources: ["https://www.moreshetyerushalayim.com/student-life"],
  });

  // Diaspora Yeshiva: its gap year page (Nov 30, 2026).
  P["diaspora-yeshiva"] = Object.assign(P["diaspora-yeshiva"] || {}, {
    week: "2–3 learning sessions a day fitted to each student, one or two of them classic in-depth Talmud. One period a day can go to the B.A. Weekly classes at King David's Tomb, in the middle of the campus.",
    meals: "Three meals a day, and three Shabbos meals every week at the yeshiva (or go out).",
    trips: "Three trips a month around Israel, from Tzfat in the north to Eilat in the south. A sports pavilion overlooks the Temple Mount.",
    tracks: [{ name: "Yeshiva-B.A.", desc: "An accredited B.A. from one of six partner universities, in a year or less. Majors: Jewish Studies, Business, Business Administration, Business Management, Marketing, Accounting, Computer Science, Data Science, Biotechnology, International Trade, Education, Criminal Justice, Cultural Studies, Human Development, Psychology, Liberal Arts and Liberal Studies. Alumni went on to grad school at NYU, Columbia, Georgetown, Penn, Emory, Toronto, Bar-Ilan and Baruch, among others." }],
    sources: ["https://diasporayeshiva.com/"],
  });
  // Habonim Dror Australia's Shnat page (Nov 30, 2026).
  P["hdoz-shnat"] = Object.assign(P["hdoz-shnat"] || {}, {
    housing: "You live together in small groups (kvutzot), each setting its own culture and norms.",
    sources: ["https://www.hdoz.com/shnat"],
  });

  // Nachshon: its Yachad profile (Nov 30, 2026).
  P.nachshon = Object.assign(P.nachshon || {}, {
    week: "Alternating weeks. 'In' weeks on campus: lectures on education, philosophy, politics, economics, Bible and Israeli society, plus volunteering every week. 'Out' weeks: bus tours and hikes around Israel.",
    staff: "Students run the year: they plan 'student weeks', invite the guest lecturers and each teach a class to the group. Committees run almost everything, and the group decides by democratic discussion.",
    trips: "'Out' weeks of bus tours and hikes around Israel.",
    sources: ["https://mechinot.org.il/en/yachad/m"],
  });
  P.nachshon.week = P.nachshon.week + " Volunteering includes tutoring Ethiopian and Bedouin youth, public advocacy with local officials, and visits to the elderly and to hospitals.";

  // Derech Institute: its published daily schedule and pages, plus a call with the program (Nov 2026).
  P["derech-institute"] = {
    week: "Classes Sunday to Thursday, in small groups with a round-table feel. Afternoon classes this year include Judaism 101, Halacha, Hilchos Shabbos, Gemara Bekiyus, Jewish Philosophy, Navi, Chumash, Mishnayos, Tefillah \"Plus\", Controversial Issues and a Hebrew ulpan. Night classes include Contemporary Halacha, Pirkei Avos and Mishna Berura.",
    day: "7:55 Shacharis, then breakfast · 9:30–1:00 Morning shiur and beis medrash learning · 1:00–3:20 Lunch and break (optional ulpan workshop at 3:00) · 3:20 Mincha · 3:40–4:30 Afternoon class 1 · 4:30–4:40 Cake break · 4:40–5:30 Afternoon class 2 · 5:40–6:20 Masmidim (optional) · 7:30–8:30 Dinner · 8:30–9:10 Night class 1 · 9:25–10:10 Night class 2",
    housing: "Dormitory rooms on the Ohr Somayach campus in Maalot Dafna, which is gated, with a 24-hour guard and cameras at every entrance.",
    meals: "Three meals a day, even on vacation days and holidays with no programming.",
    trips: "Trips and Shabbatons around Israel: hiking, the beach, cycling, rafting, barbecues and the Kinneret. Trips follow Masa's security rules, with medical and armed escorts.",
    staff: "Founded by Rabbi Brickman. Every first-year student gets a tutor, with one-on-one Hebrew reading help for anyone who needs it, and the yeshiva puts a strong emphasis on mental health. Being on the Ohr Somayach campus, students can also learn from its faculty, such as Rabbi Yitzchok Breitowitz, Rabbi Dovid Gottlieb and Rabbi Dovid Kaplan.",
    sources: ["https://derechyeshiva.org/daily-schedule/", "https://derechyeshiva.org/faqs/", "https://derechyeshiva.org/why-derech/", "https://derechyeshiva.org/"],
  };

  // The Opportunity Year (Torah Tech): 2027–28 breaks and tuition, per the program (Nov 29, 2026).
  P["torah-tech"].shabbat = P["torah-tech"].shabbat + " 2027–28 breaks: Sukkot Oct 12–22, 2027 and Pesach Mar 30 – Apr 20, 2028.";
  P["torah-tech"].included = "Meals, classes, trips, rent, internships and activities. Tuition isn't public: families email office@torahtech.co. Extra: round-trip airfare, a city bus pass ($25 a month), a phone ($25 a month), health insurance and spending money. Some courses are recommended for college credit by NCCRS (through the Theological Research Institute); ask the office for details.";
  // Schedules and calendars (Nov 30, 2026): files the programs publish, saved under programs/<id>/, and
  // links to the schedule or calendar page on each program's own site. They show in "From the program".
  [
    ["midreshet-ora", "Weekly schedule 2026-27 (PDF)", "programs/midreshet-ora/weekly-schedule-2026-27.pdf"],
    ["midreshet-ora", "Daily schedule", "https://www.midreshetora.com/dailyschedule"],
    ["havineini", "Application form, 2025-26 (PDF)", "programs/havineini/application-2025-26.pdf", "last year's form; ask for the 2027-28 one"],
    ["netiv-aryeh", "Academic calendar 2025-26 (PDF)", "programs/netiv-aryeh/calendar-2025-26.pdf", "last year's; the 2026-27 calendar isn't posted"],
    ["toras-chaim", "Daily schedule (PDF)", "programs/toras-chaim/daily-schedule.pdf", "dated 2018"],
    ["kby", "Academic calendar 2026-27 (PDF)", "programs/kby/calendar-2026-27.pdf", "tentative"],
    ["moriah", "Calendar 2026-27 (PDF)", "programs/moriah/calendar-2026-27.pdf", "subject to change"],
    ["moriah", "Fall 5787 weekly schedule (PDF)", "https://www.midreshetmoriah.org/Uploads/files/Fall%205787%20Schedule%20(full).pdf"],
    ["rakia", "Weekly schedule (PDF, Hebrew)", "programs/rakia/weekly-schedule.pdf"],
    ["eretz-hatzvi", "Weekly schedule", "https://eretzhatzvi.org/weekly-schedule/"],
    ["lindenbaum", "Course schedule", "https://www.midreshet-lindenbaum.org.il/course-schedule/"],
    ["zeev-hatorah", "Daily and yearly schedule", "https://zeevhatorah.org/program"],
    ["har-etzion", "Overseas program and schedule", "https://www.haretzion.org/prospective-students/overseas-program"],
    ["eshel", "Weekly schedule", "https://sephardicseminary.org/programs/schedule/"],
    ["eshel", "Academic calendar", "https://sephardicseminary.org/programs/calendar/"],
    ["midreshet-amit", "Daily schedule and calendar", "https://www.midreshetamit.org/learning"],
    ["meorot", "Weekly schedule", "https://gomeorot.com/the-meorot-experience/"],
    ["machon-meir", "Weekly schedule", "https://machonmeir.net/weekly-schedule/"],
    ["lev-hatorah", "Weekly schedule and calendar", "https://levhatorah.org/student-life/"],
    ["heichal-yerushalayim", "Daily schedule", "https://heichalyerushalayim.com/schedule"],
    ["mitzpe-yericho", "Daily schedule", "https://ymy.org.il/life-in-yeshiva/schedule/"],
    ["ytva", "Weekly schedule 5787 (PDF)", "https://ytvaisrael.org/files/ytva-5787-schedule.pdf"],
    ["ytva", "Calendar", "https://ytvaisrael.org/calendar/"],
    ["mtva", "Weekly schedule 5787 (PDF)", "https://mtvaisrael.org/files/mtva-5787-schedule.pdf"],
    ["mtva", "Academic calendar 5787 (PDF)", "https://mtvaisrael.org/files/mtva-5787-academic-calendar.pdf"],
    ["midreshet-lev", "Weekly schedule 5787 (PDF)", "https://midreshetlev.org/wp-content/uploads/2026/10/Midreshet-Lev-Weekly-Schedule-5787.pdf"],
    ["midreshet-lev", "Annual calendar 5787 (PDF)", "https://midreshetlev.org/wp-content/uploads/2026/09/5787-Annual-Calendar-1.pdf"],
    ["tiferet-center", "Weekly schedule (PDF)", "https://www.tiferetcenter.com/wp-content/uploads/2026/10/5786weekly.pdf"],
    ["tehillah", "Weekly schedule 2026-27 (PDF)", "https://midreshettehillah.com/wp-content/uploads/2026/11/Tehillah-Track-26-27-3.pdf"],
    ["tehillah", "Calendar 2026-27 (PDF)", "https://midreshettehillah.com/wp-content/uploads/2026/07/Midreshet-Tehillah-2026-2027.pdf"],
    ["torat-chessed", "Daily schedule (PDF)", "http://toratchessed.com/wp-content/uploads/2024/11/MTC-Daily-Schedule-Fall-2024.pdf", "fall 2024"],
    ["maayanot", "Schedule", "https://maayanotsem.com/schedule"],
    ["mmy", "A typical day", "https://mevaseret.org/typical-day/"],
    ["mmy", "Calendar 2026-27 (PDF)", "https://mevaseret.org/wp-content/uploads/2026/08/calendars.pdf"],
    ["ein-hanetziv", "Sample daily schedule (PDF)", "https://www.midrasha.co.il/wp-content/uploads/2025/11/en.pdf", "the Israeli program's first-year timetable"],
    ["harova", "Timetable", "https://en.harova.org/timetable/"],
    ["harova", "Academic calendar", "https://en.harova.org/academic-calendar/"],
    ["shaalvim-women", "Daily schedule and calendar", "https://shaalvimforwomen.org/talmidot/#schedule"],
    ["shapells", "Student life and schedule", "https://www.shapells.org/student-life"],
    ["ashreinu", "Daily schedule", "https://ashreinu.org.il/daily-schedule/"],
    ["mercaz-hatorah", "Daily schedule (in the FAQ)", "https://mercazhatorah.org/faqs/"],
    ["toras-simcha", "Daily schedule", "https://torassimcha.org/talmid-experience/"],
    ["reishit", "Weekly schedule", "https://www.reishit.org/#schedule"],
    ["shaalvim", "Daily schedule and calendar", "https://yeshivatshaalvim.org/talmidim/"],
    ["torat-shraga", "Daily schedule", "https://toratshraga.com/schedule/"],
    ["yishrei-lev", "Yearly calendar", "https://yishrei.org/yearly-calendar/"],
    ["mevaseret-zion", "Build your day", "https://www.ysmz.org/build-your-day"],
    ["hakotel", "Daily schedule", "https://hakotel.org.il/english/student-life/daily-schedule/"],
    ["ohr-david", "Daily schedule", "https://www.ohrdavid.org/schedule/"],
    ["lev-aharon", "Daily schedule", "https://levaharon.com/schedule"],
    ["lev-aharon", "Calendar 2026-27", "https://levaharon.com/admitted-students"],
    ["midrash-shmuel", "Daily schedule", "https://www.midrashshmuel.org/schedule/"],
    ["ohr-yerushalayim", "Daily schedule", "https://www.ohryerushalayim.com/copy-of-atmosphere"],
    ["tiferet-tj", "Daily schedule", "https://www.yeshivatiferet.com/daily-schedule.html"],
    ["machon-alte", "Sample schedule (PDF)", "https://machonalte.com/wp-content/uploads/2025/11/A4-2.pdf"],
    ["ruach-hanegev", "Daily schedule", "https://www.ruachhanegev.org/weekly-schedule"],
    ["telem-jaffa", "Daily schedule (Hebrew)", "https://www.hamechina.org.il/life.html"],
    ["matisyahu", "Daily schedule and calendar (in the FAQ)", "https://fischersyeshiva.com/faq"],
    ["torah-tech", "Class schedule", "https://torahtech.co/#classschedule"],
    ["drisha", "Daily schedule (on the program page)", "https://yeshivat.drisha.org/en/programs/overseas/"],
    ["migdal-oz", "Weekly schedule", "https://skamigdaloz.org/en/weekly-schedule/"],
    ["bais-yisrael", "Daily schedule (in the FAQ)", "https://yeshivasbaisyisroel.org/frequently-asked-questions/"],
    ["darkaynu-women", "Daily schedule", "https://darkaynu.org.il/midreshet-darkaynu/daily-schedule/"],
    ["darkaynu-men", "Daily schedule", "https://darkaynu.org.il/yeshivat-darkaynu/daily-schedule/"],
    ["nativ", "Program page with weekly schedule", "https://aardvarkisrael.com/nativ/"],
  ].forEach(function (x) {
    const d = (P[x[0]] = P[x[0]] || {});
    const local = !/^https?:/.test(x[2]);
    let host = "";
    if (!local) { const m = /^https?:\/\/(?:www\.)?([^/]+)/.exec(x[2]); host = m ? m[1] : ""; }
    const note = [x[3], local ? null : "on " + host].filter(Boolean).join(", ");
    d.downloads = (d.downloads || []).filter(function (y) { return y.url !== x[2]; }).concat([{ label: x[1], url: x[2], note: note || null }]);
  });
  // Orayta's Shana Aleph schedule (2025-26, sent as an image).
  P.orayta = P.orayta || {};
  P.orayta.day = "7:40 Shacharit · 8:45 Amud Yomi · 9:15–12:10 Morning seder and Gemara shiur · 12:00 Rambam, Mussar or Nach groups · 1:00 Mincha · 1:15–3:20 Lunch and afternoon break · 3:30–4:15 Sicha, Halacha, Tefillah or Mussar · 4:20–5:05 Gemara, Halacha or Chumash · 5:25–6:25 Jewish thought, Tefillah or Machshava · 6:30–7:40 Dinner · 8:00–8:45 Bekiut night seder · 10:00 Chaburot (Tue and Wed) and the Rosh Yeshiva's parsha shiur (Thu)";
})(window.GYF_DETAILS.programs);
