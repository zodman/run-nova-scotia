// Official Run Nova Scotia Resources, Governance Documents, Volunteer Hub,
// Race Directors Info, Standings & Previous Statistics (2001–2026),
// Year-End Celebration, and Running Organizations Directory.
// Sourced from https://runnovascotia.ca/

export const organizationContact = {
  registrarName: "Tara Thornton",
  registrarContactKey: "registrar",
  generalContactKey: "general",
  raceSeriesContactKey: "road_race_series",
  youthSeriesContactKey: "youth_series",
  youthSeriesUrl: "https://www.youthrunningseries.ca/",
  youthSeriesEventsUrl: "https://www.youthrunningseries.ca/2026-events",
  mailingAddress: "5516 Spring Garden Road, 4th Floor, Halifax, NS B3J 1G6",
  societyNumber: "#1181285",
  foundingYear: 1983
};

export const governanceDocuments = [
  {
    id: "constitution-2026",
    title: "Run Nova Scotia — Constitution",
    subtitle: "Effective 9 November 2026",
    format: "PDF",
    url: "./documents/2026-constitution.pdf"
  },
  {
    id: "agm-minutes-2025",
    title: "Annual General Meeting Minutes & Reports",
    subtitle: "2025 AGM",
    format: "PDF",
    url: "./documents/2025-agm-minutes-reports.pdf"
  }
];

export const volunteerData = {
  coordinatorName: "Katie Reynolds",
  coordinatorRole: "Volunteer & Communications Coordinator",
  contactKey: "volunteer_management",
  externalFormUrl: "https://forms.gle/riDFE4d7KSv2MZKd9",
  opportunities: [
    {
      title: "3rd Annual Santa's Resolution Fun Run / Walk",
      relatedSlug: "santas-resolution-fun-run-2026",
      isoDate: "2026-12-12",
      dates: "Saturday, December 12, 2026",
      shiftTime: "8:00 AM – 10:30 AM",
      location: "Centreville, NS",
      spotsNeeded: 6,
      rolesSummary: "Check-in booth, course marshals & hot chocolate station",
      status: "open",
      description: "Help welcome runners and families at the festive Annapolis Valley holiday fun run and cheer finishers across the line."
    },
    {
      title: "2027 Annual Polar Bear 5K & New Year Dip",
      relatedSlug: "polar-bear-dip-run-2027",
      isoDate: "2027-01-01",
      dates: "Friday, January 1, 2027",
      shiftTime: "9:00 AM – 11:30 AM",
      location: "Halifax Waterfront, NS",
      spotsNeeded: 8,
      rolesSummary: "Registration tent, finish chute & Run NS info booth",
      status: "open",
      description: "Kick off the New Year with Halifax runners! Assist with bib pickup, Run NS membership questions, and finish-line refreshments."
    },
    {
      title: "2027 Freeze Your Buns 5K Winter Classic",
      relatedSlug: "freeze-your-buns-5k-2027",
      isoDate: "2027-02-14",
      dates: "Sunday, February 14, 2027",
      shiftTime: "8:30 AM – 11:00 AM",
      location: "Truro, NS",
      spotsNeeded: 6,
      rolesSummary: "Course marshals, timing chute & post-race hospitality",
      status: "open",
      description: "Support Truro's classic winter 5K by guiding runners along the course and helping with post-race warm-up hospitality."
    },
    {
      title: "2027 St. Patrick's Day 5K & 10K",
      relatedSlug: "st-patricks-day-dash-2027",
      isoDate: "2027-03-14",
      dates: "Sunday, March 14, 2027",
      shiftTime: "8:00 AM – 10:30 AM",
      location: "Dartmouth, NS",
      spotsNeeded: 8,
      rolesSummary: "Run NS membership booth, water station & finish line",
      status: "open",
      description: "Join our Dartmouth race-day crew assisting with water stations, member booth sign-ups, and finish-line support."
    },
    {
      title: "2027 Bee Hive Fives Season Opener",
      relatedSlug: "beehive-fives-2027",
      isoDate: "2027-04-17",
      dates: "Saturday, April 17, 2027",
      shiftTime: "7:30 AM – 10:00 AM",
      location: "Port Williams, NS",
      spotsNeeded: 10,
      rolesSummary: "Series opener booth, tech shirt pickup & course marshals",
      status: "open",
      description: "Help launch the 2027 Road Race & Performance Series in Port Williams! Earn up to 60 Road Race Series volunteer points."
    }
  ],
  roles: [
    "Welcome runners and visitors at events and expos",
    "Share information about Run Nova Scotia programs and membership",
    "Assist with new member registration (support provided)",
    "Distribute materials and official merchandise",
    "Help maintain a clean, organized, and welcoming space"
  ],
  shiftDetails: [
    "Volunteer shifts are approximately 2 hours in length",
    "Select your preferred upcoming race-day shift below",
    "Please arrive 5–10 minutes early for a smooth transition",
    "Wearing a Run Nova Scotia T-shirt is encouraged"
  ],
  volunteerPoints: {
    maxPoints: 60,
    summary: "Run Nova Scotia members earn up to 60 Road Race Series points per year by completing a scheduled ~2-hour volunteer shift at a Road Race Series event or Run NS–supported expo. Sign in and complete your shift to receive points toward your year-end standings."
  }
};

export const raceDirectorData = {
  seriesAgreementPdf: "./documents/2026-road-race-series-agreement.pdf",
  courseMeasurementUrl: "http://www.acroad.ca/Directors/CourseMeasurement/",
  mediaAndSeriesContacts: [
    { name: "John Hancock", role: "Sports Reporter", org: "CBC", contactKey: "media_cbc" },
    { name: "Jeremy Fraser", role: "Reporter", org: "New Waterford Community Press", contactKey: "media_press" },
    { name: "Madalyn Higgins", role: "Statistician", org: "Run Nova Scotia", boardMemberName: "Madalyn Higgins", contactKey: "statistics" },
    { name: "Terrence Sooley", role: "Road Race Series Coordinator", org: "Run Nova Scotia", boardMemberName: "Terrence Sooley", contactKey: "road_race_series" }
  ],
  courseMeasurers: [
    { name: "Perry Abriel", area: "Lower Sackville (travels province-wide)", contactKey: "course_measurement" },
    { name: "Nancy Holland", area: "Dartmouth (travels province-wide)", boardMemberName: "Nancy Holland", contactKey: "equipment_rental" },
    { name: "Mary Kulik", area: "All NS regions covered", contactKey: "course_measurement" },
    { name: "Scott Lawson", area: "Dartmouth (HRM Only)", contactKey: "course_measurement" }
  ],
  documents: [
    {
      title: "Athletics Canada — Race Director's Guide",
      description: "Comprehensive handbook for organizing safe, sanctioned road races.",
      format: "PDF",
      url: "./documents/ac-road-race-director-guide.pdf"
    },
    {
      title: "Run Canada — Guidelines for Inclusion of Children & Youth",
      description: "Recommended race distances and youth safety policies for road events.",
      format: "PDF",
      url: "./documents/run-canada-youth-guidelines.pdf"
    },
    {
      title: "Run Nova Scotia Equipment Rental Contract",
      description: "Contract and terms for borrowing Run NS clocks, cones, and finish-line gear.",
      format: "PDF",
      url: "./documents/run-ns-equipment-rental-contract.pdf"
    },
    {
      title: "Run Nova Scotia Road Race Series Waiver",
      description: "Standard participant waiver template for Road Race Series hosts.",
      format: "DOCX",
      url: "./documents/run-ns-road-race-series-waiver.docx"
    },
    {
      title: "Land Acknowledgement for Road Race Series Races",
      description: "Recommended Mi'kma'ki land acknowledgement text for race-day announcements.",
      format: "DOCX",
      url: "./documents/land-acknowledgement-road-race-series.docx"
    },
    {
      title: "2026 Road Race Series Agreement",
      description: "Official mutual commitments between Run Nova Scotia and series race directors.",
      format: "PDF",
      url: "./documents/2026-road-race-series-agreement.pdf"
    }
  ]
};

export const currentSeasonStandings = {
  season: "2026",
  roadRace: [
    { label: "2026 Road Race Series — Male Standings", url: "https://docs.google.com/spreadsheets/d/1oWgo4SG47C0QI9EanK9gRVob-Lrvj0Oi4ndm9WVKWlw/edit?gid=1137108449#gid=1137108449" },
    { label: "2026 Road Race Series — Female Standings", url: "https://docs.google.com/spreadsheets/d/1oWgo4SG47C0QI9EanK9gRVob-Lrvj0Oi4ndm9WVKWlw/edit?gid=0#gid=0" }
  ],
  performance: [
    { label: "2026 Performance Series — Male Standings", url: "https://docs.google.com/spreadsheets/d/1Xki-WyW2o-x__jhC6z4mNTQKGS03x8rsD6sAmwirc48/edit?gid=1415464011#gid=1415464011" },
    { label: "2026 Performance Series — Female Standings", url: "https://docs.google.com/spreadsheets/d/1Xki-WyW2o-x__jhC6z4mNTQKGS03x8rsD6sAmwirc48/edit?gid=0#gid=0" },
    { label: "2026 Youth Performance — Male Standings", url: "https://docs.google.com/spreadsheets/d/1Xki-WyW2o-x__jhC6z4mNTQKGS03x8rsD6sAmwirc48/edit?gid=845455040#gid=845455040" },
    { label: "2026 Youth Performance — Female Standings", url: "https://docs.google.com/spreadsheets/d/1Xki-WyW2o-x__jhC6z4mNTQKGS03x8rsD6sAmwirc48/edit?gid=1288540729#gid=1288540729" }
  ]
};

export const previousStatisticsArchive = {
  roadRaceSeries: [
    { year: "2025", male: "https://docs.google.com/spreadsheets/d/1ibqR-J9iAae4SuXg62TZTeFqqFojkSKBqKlYCJCsbuU/edit?gid=1137108449#gid=1137108449", female: "https://docs.google.com/spreadsheets/d/1ibqR-J9iAae4SuXg62TZTeFqqFojkSKBqKlYCJCsbuU/edit?gid=0#gid=0" },
    { year: "2024", male: "https://docs.google.com/spreadsheets/d/1CvqxtlDhzuLJFOqtKVNH4UCbXtFolbQ-ff7Kfym7CTk/edit?pli=1#gid=1137108449", female: "https://docs.google.com/spreadsheets/d/1CvqxtlDhzuLJFOqtKVNH4UCbXtFolbQ-ff7Kfym7CTk/edit#gid=0" },
    { year: "2023", male: "https://docs.google.com/spreadsheets/d/19EgzQbqsh5YI2cJugZHKwYZij0HcuQB6NMNnfUd3z0c/edit?pli=1#gid=1137108449", female: "https://docs.google.com/spreadsheets/d/19EgzQbqsh5YI2cJugZHKwYZij0HcuQB6NMNnfUd3z0c/edit#gid=0" },
    { year: "2022", male: "https://docs.google.com/spreadsheets/d/111Q2csCKNKC728HZQv3M5-FOgD_-Bs68JmtIsVKlZrc/edit#gid=1137108449", female: "https://docs.google.com/spreadsheets/d/111Q2csCKNKC728HZQv3M5-FOgD_-Bs68JmtIsVKlZrc/edit#gid=0" },
    { year: "2019", male: "https://docs.google.com/spreadsheets/d/19CnIjSF7L4V4ZuBRBFVTAtGg9HvCRHYoizbKler0bUI/edit#gid=1137108449", female: "https://docs.google.com/spreadsheets/d/19CnIjSF7L4V4ZuBRBFVTAtGg9HvCRHYoizbKler0bUI/edit#gid=0" },
    { year: "2018", male: "https://docs.google.com/spreadsheets/d/1ETD7TVAe8TTjYkB1DQw63Nh12_MzOLwzbqzHuDBd3C0/edit#gid=1137108449", female: "https://docs.google.com/spreadsheets/d/1ETD7TVAe8TTjYkB1DQw63Nh12_MzOLwzbqzHuDBd3C0/edit#gid=0" },
    { year: "2017", male: "https://runnovascotia.ca/wp-content/uploads/2024/01/2017RoadRaceMales.pdf", female: "https://runnovascotia.ca/wp-content/uploads/2024/01/2017RoadRaceFemales.pdf" },
    { year: "2016", male: "https://runnovascotia.ca/wp-content/uploads/2024/01/2016RoadRaceMales.pdf", female: "https://runnovascotia.ca/wp-content/uploads/2024/01/2016RoadRaceFemales.pdf" },
    { year: "2015", male: "https://runnovascotia.ca/wp-content/uploads/2024/01/2015RoadRaceMales.pdf", female: "https://runnovascotia.ca/wp-content/uploads/2024/01/2015RoadRaceFemales.pdf" },
    { year: "2014", male: "https://runnovascotia.ca/wp-content/uploads/2024/01/2014RoadRaceMales.pdf", female: "https://runnovascotia.ca/wp-content/uploads/2024/01/2014RoadRaceFemales.pdf" },
    { year: "2013", male: "https://runnovascotia.ca/wp-content/uploads/2024/01/2013RoadRaceMales.pdf", female: "https://runnovascotia.ca/wp-content/uploads/2024/01/2013RoadRaceFemales.pdf" },
    { year: "2012", male: "https://runnovascotia.ca/wp-content/uploads/2024/01/2012RoadRaceMales.pdf", female: "https://runnovascotia.ca/wp-content/uploads/2024/01/2012RoadRaceFemales.pdf" },
    { year: "2011", male: "https://runnovascotia.ca/wp-content/uploads/2024/01/2011RoadRaceMales.pdf", female: "https://runnovascotia.ca/wp-content/uploads/2024/01/2011RoadRaceFemales.pdf" },
    { year: "2010", male: "https://runnovascotia.ca/wp-content/uploads/2024/01/2010RoadRaceMales.pdf", female: "https://runnovascotia.ca/wp-content/uploads/2024/01/2010RoadRaceFemales.pdf" },
    { year: "2009", male: "https://runnovascotia.ca/wp-content/uploads/2024/01/2009RoadRaceMales.pdf", female: "https://runnovascotia.ca/wp-content/uploads/2024/01/2009RoadRaceFemales.pdf" },
    { year: "2008", male: "https://runnovascotia.ca/wp-content/uploads/2024/01/2008RoadRaceMales.pdf", female: "https://runnovascotia.ca/wp-content/uploads/2024/01/2008RoadRaceFemales.pdf" }
  ],
  performanceSeries: [
    { year: "2025", male: "https://docs.google.com/spreadsheets/d/1hCRN7XA5OHMfu-3OrKR9mbBoz0SprgCv98BYYzkGg7M/edit?gid=1415464011#gid=1415464011", female: "https://docs.google.com/spreadsheets/d/1hCRN7XA5OHMfu-3OrKR9mbBoz0SprgCv98BYYzkGg7M/edit?gid=0#gid=0", maleYouth: "https://docs.google.com/spreadsheets/d/1hCRN7XA5OHMfu-3OrKR9mbBoz0SprgCv98BYYzkGg7M/edit?gid=845455040#gid=845455040", femaleYouth: "https://docs.google.com/spreadsheets/d/1hCRN7XA5OHMfu-3OrKR9mbBoz0SprgCv98BYYzkGg7M/edit?gid=1288540729#gid=1288540729" },
    { year: "2024", male: "https://docs.google.com/spreadsheets/d/1bvG_Efi0YISBeiAVcJFLmBKyLg-vRbxeXXKLiLMs3H8/edit#gid=1415464011", female: "https://docs.google.com/spreadsheets/d/1bvG_Efi0YISBeiAVcJFLmBKyLg-vRbxeXXKLiLMs3H8/edit#gid=0", maleYouth: "https://docs.google.com/spreadsheets/d/1bvG_Efi0YISBeiAVcJFLmBKyLg-vRbxeXXKLiLMs3H8/edit#gid=845455040", femaleYouth: "https://docs.google.com/spreadsheets/d/1bvG_Efi0YISBeiAVcJFLmBKyLg-vRbxeXXKLiLMs3H8/edit#gid=1288540729" },
    { year: "2023", male: "https://docs.google.com/spreadsheets/d/19niQiL_sFnVcjB7d5l5SINduR4acZk1Y99412ofoJpk/edit#gid=1415464011", female: "https://docs.google.com/spreadsheets/d/19niQiL_sFnVcjB7d5l5SINduR4acZk1Y99412ofoJpk/edit#gid=0", maleYouth: "https://docs.google.com/spreadsheets/d/19niQiL_sFnVcjB7d5l5SINduR4acZk1Y99412ofoJpk/edit#gid=845455040", femaleYouth: "https://docs.google.com/spreadsheets/d/19niQiL_sFnVcjB7d5l5SINduR4acZk1Y99412ofoJpk/edit#gid=1288540729" },
    { year: "2022", male: "https://docs.google.com/spreadsheets/d/1Aahu0YMRmEtFneIKW3tzm_7zizUPgolVrBdNHyJn6_Y/edit#gid=1437355491", female: "https://docs.google.com/spreadsheets/d/1Aahu0YMRmEtFneIKW3tzm_7zizUPgolVrBdNHyJn6_Y/edit#gid=0", maleYouth: "https://docs.google.com/spreadsheets/d/1Aahu0YMRmEtFneIKW3tzm_7zizUPgolVrBdNHyJn6_Y/edit#gid=1931085007&range=A14" },
    { year: "2019", male: "https://docs.google.com/spreadsheets/d/1dOQ5-9XeJ9u2SvlZhYiUfbOLmSjaKtGyTnGX1hgXWTM/edit#gid=1437355491", female: "https://docs.google.com/spreadsheets/d/1dOQ5-9XeJ9u2SvlZhYiUfbOLmSjaKtGyTnGX1hgXWTM/edit#gid=0", maleYouth: "https://docs.google.com/spreadsheets/d/1dOQ5-9XeJ9u2SvlZhYiUfbOLmSjaKtGyTnGX1hgXWTM/edit#gid=1931085007&range=A18", femaleYouth: "https://docs.google.com/spreadsheets/d/1dOQ5-9XeJ9u2SvlZhYiUfbOLmSjaKtGyTnGX1hgXWTM/edit#gid=1931085007" },
    { year: "2018", male: "https://docs.google.com/spreadsheets/d/1cbM1uWYaYX7Xb3qVXhQlUaXgMx3Ql7bOW8zzL1wSfjw/edit#gid=1437355491", female: "https://docs.google.com/spreadsheets/d/1cbM1uWYaYX7Xb3qVXhQlUaXgMx3Ql7bOW8zzL1wSfjw/edit#gid=0", maleYouth: "https://docs.google.com/spreadsheets/d/1cbM1uWYaYX7Xb3qVXhQlUaXgMx3Ql7bOW8zzL1wSfjw/edit#gid=1931085007&range=A28", femaleYouth: "https://docs.google.com/spreadsheets/d/1cbM1uWYaYX7Xb3qVXhQlUaXgMx3Ql7bOW8zzL1wSfjw/edit#gid=1931085007" },
    { year: "2017", male: "https://runnovascotia.ca/wp-content/uploads/2024/01/2017PerformanceMales.pdf", female: "https://runnovascotia.ca/wp-content/uploads/2024/01/2017PerformanceFemales.pdf" },
    { year: "2016", male: "https://runnovascotia.ca/wp-content/uploads/2024/01/2016PerformanceMales.pdf", female: "https://runnovascotia.ca/wp-content/uploads/2024/01/2016PerformanceFemales.pdf" },
    { year: "2015", male: "https://runnovascotia.ca/wp-content/uploads/2024/01/2015PerformanceMales.pdf", female: "https://runnovascotia.ca/wp-content/uploads/2024/01/2015PerformanceFemales.pdf" },
    { year: "2014 (Timex)", male: "https://runnovascotia.ca/wp-content/uploads/2024/01/2014TimexMales.pdf", female: "https://runnovascotia.ca/wp-content/uploads/2024/01/2014TimexFemales.pdf" },
    { year: "2013 (Timex)", male: "https://runnovascotia.ca/wp-content/uploads/2024/01/2013TimexMales.pdf", female: "https://runnovascotia.ca/wp-content/uploads/2024/01/2013TimexFemales.pdf" },
    { year: "2012 (Timex)", male: "https://runnovascotia.ca/wp-content/uploads/2024/01/2012TimexMales.pdf", female: "https://runnovascotia.ca/wp-content/uploads/2024/01/2012TimexFemales.pdf" },
    { year: "2011 (Timex)", male: "https://runnovascotia.ca/wp-content/uploads/2024/01/2011TimexMales.pdf", female: "https://runnovascotia.ca/wp-content/uploads/2024/01/2011TimexFemales.pdf" },
    { year: "2010 (Timex)", male: "https://runnovascotia.ca/wp-content/uploads/2024/01/2010TimexMales.pdf", female: "https://runnovascotia.ca/wp-content/uploads/2024/01/2010TimexFemales.pdf" },
    { year: "2009 (Timex)", male: "https://runnovascotia.ca/wp-content/uploads/2024/01/2009TimexMales.pdf", female: "https://runnovascotia.ca/wp-content/uploads/2024/01/2009TimexFemales.pdf" },
    { year: "2008 (Timex)", male: "https://runnovascotia.ca/wp-content/uploads/2024/01/2008TimexMales.pdf", female: "https://runnovascotia.ca/wp-content/uploads/2024/01/2008TimexFemales.pdf" },
    { year: "2007 (Timex)", male: "https://runnovascotia.ca/wp-content/uploads/2024/01/2007TimexMales.pdf", female: "https://runnovascotia.ca/wp-content/uploads/2024/01/2007TimexFemales.pdf" },
    { year: "2006 (Timex)", male: "https://runnovascotia.ca/wp-content/uploads/2024/01/2006TimexMales.pdf" },
    { year: "2004 (Timex)", male: "https://runnovascotia.ca/wp-content/uploads/2024/01/2004TimexMales.pdf", female: "https://runnovascotia.ca/wp-content/uploads/2024/01/2004TimexFemales.pdf" },
    { year: "2003 (Timex)", male: "https://runnovascotia.ca/wp-content/uploads/2024/01/2003TimexMales.pdf", female: "https://runnovascotia.ca/wp-content/uploads/2024/01/2003TimexFemales.pdf" },
    { year: "2002 (Timex)", male: "https://runnovascotia.ca/wp-content/uploads/2024/01/2002TimexMales.pdf", female: "https://runnovascotia.ca/wp-content/uploads/2024/01/2002TimexFemales.pdf" }
  ],
  participationSeries: [
    { year: "2022", url: "https://docs.google.com/spreadsheets/d/1IHxQ15VCbb3SOsHzxYg5B0dCkc1VED3Wg4ZkkusLuw4/edit?pli=1#gid=0" },
    { year: "2019", url: "https://docs.google.com/spreadsheets/d/160CvSgkf8NhXYnQW9UjAvY3Y6OyILpaHUexf3YCBpkk/edit#gid=0" }
  ],
  otherStatistics: [
    { label: "2006 Go Active Series", male: "https://runnovascotia.ca/wp-content/uploads/2024/01/2006GoActiveMales.pdf", female: "https://runnovascotia.ca/wp-content/uploads/2024/01/2006GoActiveFemales.pdf" },
    { label: "2004 Season", male: "https://runnovascotia.ca/wp-content/uploads/2024/01/2004Males.pdf", female: "https://runnovascotia.ca/wp-content/uploads/2024/01/2004Females.pdf" },
    { label: "2003 RNS / PhysioClinic", male: "https://runnovascotia.ca/wp-content/uploads/2024/01/2003Males.pdf", female: "https://runnovascotia.ca/wp-content/uploads/2024/01/2003Females.pdf" },
    { label: "2001 Season", male: "https://runnovascotia.ca/wp-content/uploads/2024/01/2001Males.pdf", female: "https://runnovascotia.ca/wp-content/uploads/2024/01/2001Females.pdf" }
  ]
};

export const yearEndCelebrationData = {
  title: "2026 Year-End Celebration & Awards",
  date: "Saturday, November 7, 2026 • 10:30 AM – 2:00 PM",
  venue: "Halifax Curling Club, 948 South Bland Street, Halifax",
  activities: "3K or 6K fun run/walk, silent auction, year-end awards, and pizza",
  registrationUrl: "https://www.route541.com/Events/Summary?EVENT_ID=118",
  contactName: "Nancy Holland",
  contactBoardMemberName: "Nancy Holland",
  contactKey: "year_end_celebration",
  schedule: [
    { time: "10:30 AM", item: "Doors open & fun run registration starts" },
    { time: "11:00 AM", item: "3K / 6K fun run & walk starts (corner of South Bland & Atlantic)" },
    { time: "11:00 AM", item: "Silent auction opens (cash preferred or e-transfer only)" },
    { time: "11:45 AM", item: "Pizza & social gathering" },
    { time: "12:00 PM", item: "Welcome, thank yous & acknowledgements" },
    { time: "12:30 PM", item: "Road Race Series Age-Class Awards" },
    { time: "1:00 PM", item: "Silent auction closes" },
    { time: "1:15 PM", item: "Dr. Jeff Ratushny Performance Series Awards" },
    { time: "1:30 PM", item: "Silent auction winners announced & closing" }
  ],
  tickets: [
    { label: "2027 Run NS Members", price: "FREE", note: "Use the discount code in the Run NS member newsletter." },
    { label: "Individual (+ 2027 Membership)", price: "$38.99", note: "$35 plus processing & HST — includes 2027 membership." },
    { label: "Family of 2 / 3 / 4 (+ 2027 Membership)", price: "$61.27 – $72.41", note: "Same household — includes 2027 memberships for all." },
    { label: "Plus-1 Guest", price: "$5.57", note: "Free for children aged 12 and under." }
  ],
  silentAuctionDonors: [
    { name: "Andrew Younger" },
    { name: "Ardith Terry" },
    { name: "Beth Horne" },
    { name: "Bishop's Cellar", url: "https://bishopscellar.com/" },
    { name: "Canada Games Centre", url: "https://canadagamescentre.ca/" },
    { name: "Cate McCormick" },
    { name: "CBI Health", url: "https://www.cbihealth.ca/" },
    { name: "Cole Harbour Place", url: "https://www.coleharbourplace.com/" },
    { name: "Costco Dartmouth", url: "https://www.costco.ca/w/-/ns/dartmouth/551" },
    { name: "Dartmouth Sportsplex", url: "https://zatzmansportsplex.com/" },
    { name: "Janice Amirault, R.H.N.", url: "https://docs.google.com/document/d/1eTJK4543pOpyLklQ98bqOF2hCvhmxrgXLBCesR5cJx4/edit?tab=t.0" },
    { name: "Jessica Morehouse" },
    { name: "Jo Smith" },
    { name: "Michele Mitchell" },
    { name: "Nancy Holland" },
    { name: "Nasty Nuttby Killer 5k", url: "https://www.facebook.com/p/Nasty-Nuttby-Killer-5k-100089334524968/" },
    { name: "Old Orchard Inn", url: "https://oldorchardinn.com/" },
    { name: "O'Regan's Green Light Auto", url: "https://www.oregansusedcarcentre.com/" },
    { name: "Quartet" },
    { name: "Randy Misener" },
    { name: "Rocelco", url: "https://rocelco.com/" },
    { name: "Saltair Nordic Spa & Wellness", url: "https://www.saltairnordic.ca/" },
    { name: "Sarah Abriel" },
    { name: "Shelley Greene" },
    { name: "Stephanie Jones" },
    { name: "Tom Boyce", url: "https://www.lindt.ca/en/" },
    { name: "Virginia Joudrey" }
  ]
};

export const runningOrganizationsData = [
  {
    region: "Nova Scotia",
    organizations: [
      { name: "Athletics Nova Scotia", url: "http://www.athleticsnovascotia.ca/", desc: "Provincial governing body for athletics; Run Nova Scotia is an official division." },
      { name: "Sport Nova Scotia", url: "http://www.sportnovascotia.ca/", desc: "Non-profit federation supporting amateur sport across Nova Scotia." }
    ]
  },
  {
    region: "Canada",
    organizations: [
      { name: "Canada Running Series", url: "https://canadarunningseries.com/" },
      { name: "PEI Road Runners Club", url: "https://peiroadrunners.ca/" },
      { name: "Athletics New Brunswick", url: "http://www.anb.ca/index.php?lang=en" },
      { name: "Newfoundland and Labrador Athletics Association", url: "http://www.nlaa.ca/" },
      { name: "Athlétisme Québec", url: "http://athletisme-quebec.ca/" },
      { name: "Athletics Ontario", url: "https://www.athleticsontario.ca/" },
      { name: "Athletics Manitoba", url: "http://athleticsmanitoba.com/" },
      { name: "Saskatchewan Athletics", url: "http://www.saskathletics.ca/" },
      { name: "BC Athletics", url: "http://www.bcathletics.org/" },
      { name: "Athletics Yukon", url: "http://www.athleticsyukon.ca/" }
    ]
  },
  {
    region: "Worldwide",
    organizations: [
      { name: "Boston Athletic Association (BAA)", url: "http://www.baa.org/", desc: "Organizers of the Boston Marathon and official BQ standards." },
      { name: "New York Road Runners (NYRR)", url: "http://www.nyrr.org/", desc: "Organizers of the TCS New York City Marathon and global running community." }
    ]
  }
];
