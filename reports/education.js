(() => {
  // Generate fictional applicants, enrollment cohorts and published course marks.
  // A fixed seed keeps the charts and exports consistent between visits.
  let seed = 476123;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const faculties = ['Business', 'Engineering', 'Pharmacy', 'Dentistry', 'Computing', 'Nursing'];
  const intakes = [];
  // Each row represents one completed application, including those still awaiting a decision.
  for (let y = 0; y < 2; y++) {
    for (const [index, faculty] of faculties.entries()) {
      for (const term of ['Spring', 'Fall']) {
        const spring = term === 'Spring';
        const volume = [460, 418, 329, 255, 432, 319][index];
        const count = Math.round(volume * (spring ? 0.36 : 1) * (1 + y * 0.08) * (0.9 + random() * 0.2));
        for (let j = 0; j < count; j++) {
          const isTransfer = random() < (spring ? 0.26 : 0.11);
          const international = random() < [0.13, 0.15, 0.18, 0.24, 0.12, 0.06][index];
          const decision = random();
          const offer = decision < [0.77, 0.63, 0.67, 0.58, 0.73, 0.86][index] + y * 0.02;
          const paid = offer && random() < [0.75, 0.83, 0.78, 0.76, 0.71, 0.85][index] - (isTransfer ? 0.08 : 0);
          const status = paid ? 'Deposit paid' : offer ? 'Offer outstanding' : decision > 0.9 ? 'Under review' : 'No offer';
          const deposit = paid ? [9600, 13300, 17500, 21000, 13000, 8400][index] * (international ? 1.25 : 1) : 0;
          intakes.push({
            year: String(2024 + y), term, faculty, status,
            entry: isTransfer ? 'Transfer' : 'First entry',
            origin: international ? 'International' : 'Domestic',
            gender: random() < [0.48, 0.39, 0.62, 0.53, 0.43, 0.68][index] ? 'Women' : 'Men',
            submitted: 1, offered: Number(offer), confirmed: Number(paid), awaiting: Number(offer && !paid), deposit
          });
        }
      }
    }
  }

  register({
    id: 'admissions', name: 'BUC Admissions', title: 'Admissions analysis', industry: 'Higher education', mark: 'BUC',
    question: 'Which offers have yet to turn into paid deposits?',
    story: 'I brought the fall and spring application views together so an admissions team can trace an intake from submission to deposit. I grouped the records by faculty, applicant background and entry route to show where follow-up could help.',
    rows: intakes,
    dimensions: {year: 'Intake year', term: 'Semester', faculty: 'Faculty', entry: 'Entry route', origin: 'Applicant origin', gender: 'Gender', status: 'Application status'},
    order: {term: ['Spring', 'Fall'], faculty: faculties, status: ['Under review', 'No offer', 'Offer outstanding', 'Deposit paid']},
    metrics: {
      submissions: ['Applications', 'int', r => r.length, 'Submitted applications'],
      offers: ['Offers made', 'int', r => sum(r, 'offered'), 'Includes confirmed offers'],
      paid: ['Deposits paid', 'int', r => sum(r, 'confirmed'), 'Applicants who paid'],
      conversion: ['Deposit conversion', 'pct', r => ratio(sum(r, 'confirmed'), sum(r, 'offered')), 'Paid deposits / offers'],
      offerRate: ['Offer rate', 'pct', r => ratio(sum(r, 'offered'), r.length), 'Offers / applications'],
      pending: ['Unpaid offers', 'int', r => sum(r, 'awaiting'), 'Offers awaiting a deposit'],
      receipts: ['Deposit receipts', 'egp', r => sum(r, 'deposit'), 'Collected in EGP'],
      avgDeposit: ['Average deposit', 'egp', r => ratio(sum(r, 'deposit'), sum(r, 'confirmed')), 'Receipts / paying applicants'],
      transfer: ['Transfers', 'int', r => r.filter(x => x.entry === 'Transfer').length, 'Transfer applications'],
      international: ['International share', 'pct', r => ratio(r.filter(x => x.origin === 'International').length, r.length), 'Share of applications']
    },
    pages: [
      {
        id: 'dashboard', label: 'Dashboard', title: 'Admissions dashboard',
        kpis: ['submissions', 'offers', 'paid', 'conversion'],
        charts: [
          ['stack', 'Applications by faculty and status', 'faculty', 'submissions', 'status'],
          ['bar', 'Unpaid offers by faculty', 'faculty', 'pending'],
          ['compare', 'Offers and deposits by semester', 'term', 'offers', 'paid'],
          ['donut', 'Applications by entry route', 'entry', 'submissions']
        ],
        insight: 'A large application pool can still leave seats unconfirmed. Review the unpaid offers alongside the number of offers each faculty made.'
      },
      {
        id: 'intakes', label: 'Fall & spring', title: 'Semester comparison',
        kpis: ['submissions', 'offerRate', 'paid', 'pending'],
        charts: [
          ['stack', 'Application volume by intake year', 'year', 'submissions', 'term'],
          ['donut', 'Confirmed applicants by semester', 'term', 'paid'],
          ['matrix', 'Deposit conversion by semester', 'faculty', 'conversion', 'term'],
          ['table', 'Intake summary', 'term', 'submissions', 'offers', 'paid']
        ],
        insight: 'Compare spring and fall within the same faculty. Different program mixes can change the overall conversion rate.'
      },
      {
        id: 'applicants', label: 'Applicant profile', title: 'Applicant profile',
        kpis: ['submissions', 'transfer', 'international', 'offers'],
        charts: [
          ['stack', 'Applications by faculty and origin', 'faculty', 'submissions', 'origin'],
          ['donut', 'Applicant gender mix', 'gender', 'submissions'],
          ['matrix', 'Entry route by faculty', 'faculty', 'submissions', 'entry'],
          ['bar', 'Transfer applications by semester', 'term', 'transfer']
        ],
        insight: 'Use entry routes to plan transfer-document support. Compare applicant volumes across faculties before allocating advising time.'
      },
      {
        id: 'payments', label: 'Fee receipts', title: 'Deposit receipts',
        kpis: ['receipts', 'paid', 'avgDeposit', 'pending'],
        charts: [
          ['stack', 'Deposits received by faculty', 'faculty', 'receipts', 'term'],
          ['bar', 'Average deposit by faculty', 'faculty', 'avgDeposit'],
          ['matrix', 'Outstanding offers by intake', 'year', 'pending', 'term'],
          ['donut', 'Receipts by applicant origin', 'origin', 'receipts']
        ],
        insight: 'Receipts reflect both deposit size and the number of paying applicants. Use the outstanding-offer count to size the follow-up list.'
      }
    ]
  });
})();

(() => {
  // Each fictional enrollment appears once, indexed by entry year and semester.
  let seed = 118493;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const students = [];
  const faculties = ['Business', 'Engineering', 'Pharmacy', 'Dentistry', 'Computing', 'Nursing'];
  for (let y = 0; y < 3; y++) {
    for (const [f, faculty] of faculties.entries()) {
      const count = Math.round([392, 350, 244, 218, 386, 183][f] * (1 + y * 0.08));
      for (let j = 0; j < count; j++) {
        const postgraduate = random() < [0.19, 0.16, 0.23, 0.14, 0.21, 0.13][f];
        const stage = random();
        const withdrawn = stage < [0.069, 0.056, 0.049, 0.038, 0.061, 0.067][f] * (1 - 0.12 * y);
        const graduated = !withdrawn && stage > 1 - (postgraduate ? [0.85, 0.72, 0.49] : [0.67, 0.21, 0.015])[y];
        const courses = withdrawn ? 2 : postgraduate ? 4 : 6;
        const pending = graduated ? 0 : Number(random() < [0.13, 0.18, 0.10, 0.11, 0.16, 0.08][f]) + Number(random() < 0.06);
        const graded = courses - pending;
        const gpa = Math.min(4, Math.max(0.8, 1.46 + 1.31 * random() + 1.52 * random() + (postgraduate ? 0.22 : 0) - (withdrawn ? 0.62 : 0)));
        let passed = 0;
        for (let c = 0; c < graded; c++) passed += Number(random() < 0.53 + gpa * 0.115);
        const logins = Math.round((withdrawn ? 5 : 25) + random() * 20 + gpa * 6);
        const fees = (postgraduate ? 28000 : 36000) + [0, 15000, 25500, 31500, 11800, 6300][f];
        const discount = random() < 0.24 ? Math.round(fees * 0.15) : 0;
        const paid = Math.round((fees - discount) * (graduated ? 1 : withdrawn ? 0.33 : random() < 0.72 ? 1 : 0.64));
        students.push({
          year: String(2021 + y), faculty, term: random() < 0.78 ? 'Fall' : 'Spring',
          level: postgraduate ? 'Postgraduate' : 'Undergraduate',
          status: withdrawn ? 'Withdrawn' : graduated ? 'Graduated' : 'Enrolled',
          origin: random() < 0.15 ? 'International' : 'Domestic',
          courseLoad: courses, pending, graded, passed, gpa, logins,
          hours: logins * (0.21 + random() * 0.34),
          fees, discount, paid, due: fees - discount, balance: fees - discount - paid
        });
      }
    }
  }
  const countStatus = (r, key) => r.filter(x => x.status === key).length;
  register({
    id: 'buc', name: 'Badr University', title: 'Student lifecycle', industry: 'Higher education', mark: 'BUC',
    question: 'Where do academic and administrative teams need to follow up?',
    story: 'I built reporting for Badr University around enrollment, academic results and student services. This example brings grading, learning-platform activity and fee balances into the same faculty view so teams can compare students who entered in different years.',
    rows: students,
    dimensions: {year: 'Entry year', term: 'Entry semester', faculty: 'Faculty', level: 'Study level', status: 'Student status', origin: 'Student origin'},
    order: {term: ['Spring', 'Fall'], faculty: faculties, status: ['Enrolled', 'Graduated', 'Withdrawn']},
    metrics: {
      headcount: ['Students', 'int', r => r.length, 'One record per student'],
      current: ['Enrolled', 'int', r => countStatus(r, 'Enrolled'), 'Current students'],
      graduates: ['Graduates', 'int', r => countStatus(r, 'Graduated'), 'Completed degrees'],
      withdrawn: ['Withdrawals', 'int', r => countStatus(r, 'Withdrawn'), 'Recorded departures'],
      exitRate: ['Withdrawal share', 'pct', r => ratio(countStatus(r, 'Withdrawn'), r.length), 'Withdrawals / selected students'],
      completed: ['Graduate share', 'pct', r => ratio(countStatus(r, 'Graduated'), r.length), 'Graduates / selected students'],
      registrations: ['Course entries', 'int', r => sum(r, 'courseLoad'), 'Student-course registrations'],
      graded: ['Grades posted', 'int', r => sum(r, 'graded'), 'Published course results'],
      pending: ['Grades pending', 'int', r => sum(r, 'pending'), 'Results awaiting publication'],
      coverage: ['Grading coverage', 'pct', r => ratio(sum(r, 'graded'), sum(r, 'courseLoad')), 'Posted / registered entries'],
      passRate: ['Course pass rate', 'pct', r => ratio(sum(r, 'passed'), sum(r, 'graded')), 'Passes / posted results'],
      gpa: ['Mean GPA', 'fixed2', r => mean(r, 'gpa'), 'Cumulative GPA out of 4'],
      sessions: ['LMS logins', 'int', r => sum(r, 'logins'), 'Last observed semester'],
      logins: ['Logins per student', 'dec', r => mean(r, 'logins'), 'Last observed semester'],
      hours: ['Hours per student', 'hours', r => mean(r, 'hours'), 'Learning platform use'],
      gross: ['Fees assessed', 'egp', r => sum(r, 'fees'), 'Before discounts'],
      discount: ['Discounts', 'egp', r => sum(r, 'discount'), 'Fee adjustments'],
      due: ['Net charges', 'egp', r => sum(r, 'due'), 'Fees less discounts'],
      paid: ['Fees collected', 'egp', r => sum(r, 'paid'), 'Receipts against charges'],
      balance: ['Outstanding', 'egp', r => sum(r, 'balance'), 'Net charges less receipts']
    },
    pages: [
      {
        id: 'dashboard', label: 'Dashboard', title: 'Student lifecycle',
        kpis: ['headcount', 'current', 'graduates', 'withdrawn'],
        charts: [
          ['stack', 'Student status by faculty', 'faculty', 'headcount', 'status'],
          ['donut', 'Student mix by level', 'level', 'headcount'],
          ['stack', 'Students by entry cohort', 'year', 'headcount', 'term'],
          ['bar', 'Current enrollment by faculty', 'faculty', 'current']
        ],
        insight: 'Use current enrollment to plan advising capacity. The full cohort also includes graduates and students who withdrew.'
      },
      {
        id: 'levels', label: 'Study levels', title: 'Undergraduate and postgraduate cohorts',
        kpis: ['headcount', 'current', 'gpa', 'passRate'],
        charts: [
          ['stack', 'Degree level by faculty', 'faculty', 'headcount', 'level'],
          ['donut', 'Students by origin', 'origin', 'headcount'],
          ['matrix', 'Mean GPA by study level', 'faculty', 'gpa', 'level'],
          ['table', 'Entry cohort summary', 'year', 'headcount', 'current', 'passRate']
        ],
        insight: 'Compare performance within a study level so different program lengths and course loads do not obscure the pattern.'
      },
      {
        id: 'outcomes', label: 'Outcomes', title: 'Graduation and withdrawal',
        kpis: ['graduates', 'completed', 'withdrawn', 'exitRate'],
        charts: [
          ['compare', 'Graduates and withdrawals by intake', 'year', 'graduates', 'withdrawn'],
          ['bar', 'Withdrawal share by faculty', 'faculty', 'exitRate'],
          ['matrix', 'Graduate share by entry year', 'faculty', 'completed', 'year'],
          ['donut', 'Withdrawals by degree level', 'level', 'withdrawn']
        ],
        insight: 'Older cohorts have had more time to graduate. Compare the same entry year and degree level when assessing withdrawals.'
      },
      {
        id: 'grading', label: 'Grading status', title: 'Grade publication',
        kpis: ['registrations', 'graded', 'pending', 'coverage'],
        charts: [
          ['compare', 'Registered and graded entries', 'faculty', 'registrations', 'graded'],
          ['bar', 'Results awaiting publication', 'faculty', 'pending'],
          ['matrix', 'Course pass rate by level', 'faculty', 'passRate', 'level'],
          ['table', 'Grading by intake', 'year', 'graded', 'pending', 'coverage']
        ],
        insight: 'Each entry is a student registered in one course. Prioritize the pending results before comparing pass rates across faculties.'
      },
      {
        id: 'learning', label: 'LMS activity', title: 'Learning platform activity',
        kpis: ['sessions', 'logins', 'hours', 'gpa'],
        charts: [
          ['matrix', 'Average logins by faculty and level', 'faculty', 'logins', 'level'],
          ['bar', 'Hours per student by faculty', 'faculty', 'hours'],
          ['column', 'Average GPA by entry cohort', 'year', 'gpa'],
          ['table', 'Activity by status', 'status', 'headcount', 'logins', 'hours']
        ],
        insight: 'The last observed semester can be shorter for a student who withdrew. Review time enrolled before interpreting lower activity.'
      },
      {
        id: 'charges', label: 'Fees & balances', title: 'Student fee balances',
        kpis: ['gross', 'discount', 'paid', 'balance'],
        charts: [
          ['compare', 'Net charges and receipts by faculty', 'faculty', 'due', 'paid'],
          ['donut', 'Outstanding balances by status', 'status', 'balance'],
          ['stack', 'Fee adjustments by entry cohort', 'year', 'discount', 'level'],
          ['bar', 'Open balances by faculty', 'faculty', 'balance']
        ],
        insight: 'Subtract discounts from assessed fees before comparing collections. Break open balances down by status to route each case to the appropriate team.'
      }
    ]
  });
})();

(() => {
  // One row per student-subject pair. All person-level measures deduplicate
  // the synthetic ID, so filtering a subject cannot multiply a cohort count.
  const grades = [];
  const subjects = ['Accounting', 'Web', 'Analytics Edge', 'Programming', 'Research Methods'];
  const gradeLabels = ['A', 'A−', 'B+', 'B'];
  const gradePoints = [4, 3.67, 3.33, 3];
  const bands = ['4.00', '3.90–3.99', '3.80–3.89', '3.70–3.79', 'Below 3.70'];
  let seed = 852061;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const groups = [[69, 61], [64, 56], [72, 59], [67, 60]];
  groups.forEach(([count, verified], index) => {
    for (let j = 0; j < count; j++) {
      const profile = random() * 0.47;
      const marks = subjects.map((s, k) => {
        const score = random() + profile + [0.06, -0.14, -0.1, 0.09, 0.18][k];
        return score < 0.79 ? 0 : score < 1.07 ? 1 : score < 1.32 ? 2 : 3;
      });
      const gpa = Math.round(marks.reduce((total, grade) => total + gradePoints[grade], 0) * 100 / marks.length) / 100;
      const band = bands[gpa === 4 ? 0 : gpa >= 3.9 ? 1 : gpa >= 3.8 ? 2 : gpa >= 3.7 ? 3 : 4];
      const status = (j * 5 + 11) % count < verified ? 'Verified' : 'Pending';
      subjects.forEach((subject, k) => {
        grades.push({
          id: index * 100 + j, year: String(2024 + (j % 2)), cohort: 'Cohort ' + 'ABCD'[index],
          credential: status, subject, band, grade: gradeLabels[marks[k]], gpa,
          points: gradePoints[marks[k]], allA: marks.every(m => m === 0)
        });
      });
    }
  });
  const people = rows => Array.from(new Map(rows.map(x => [x.id, x])).values());
  const verifiedCount = rows => people(rows).filter(x => x.credential === 'Verified').length;
  const perfectCount = rows => people(rows).filter(x => x.allA).length;
  const aCount = rows => rows.filter(x => x.grade === 'A').length;
  register({
    id: 'student-data', name: 'Student Data', title: 'Student Data', industry: 'Education analytics', mark: 'SD',
    question: 'Which subjects and verification queues need a closer look?',
    story: 'I led the analytics team that delivered weekly student reports and automated ranking and certificate checks. This example connects course results with credential reviews so academic teams can see where follow-up is needed.',
    rows: grades,
    dimensions: {year: 'Academic year', cohort: 'Cohort', subject: 'Subject', band: 'GPA band', grade: 'Course grade', credential: 'Verification'},
    order: {subject: subjects, band: bands, grade: gradeLabels, credential: ['Verified', 'Pending']},
    metrics: {
      headcount: ['Students', 'int', r => unique(r, 'id'), 'Distinct learners'],
      gpa: ['Average GPA', 'fixed2', r => mean(people(r), 'gpa'), 'Five equally weighted subjects'],
      peak: ['Highest GPA', 'fixed2', r => Math.max(0, ...r.map(x => x.gpa)), 'Maximum out of 4.00'],
      perfect: ['All-A students', 'int', perfectCount, 'A in all five subjects'],
      perfectShare: ['All-A share', 'pct', r => ratio(perfectCount(r), unique(r, 'id')), 'All-A students / learners'],
      marks: ['Published grades', 'int', r => r.length, 'One mark per subject and student'],
      gradeA: ['A grades', 'int', aCount, 'Top grades in the selection'],
      aShare: ['A grade share', 'pct', r => ratio(aCount(r), r.length), 'A grades / published grades'],
      points: ['Mean grade points', 'fixed2', r => mean(r, 'points'), 'Selected marks on a 4-point scale'],
      verified: ['Verified', 'int', verifiedCount, 'Evidence checks completed'],
      pending: ['Pending review', 'int', r => unique(r, 'id') - verifiedCount(r), 'Submissions awaiting review'],
      coverage: ['Verification rate', 'pct', r => ratio(verifiedCount(r), unique(r, 'id')), 'Verified / submitted']
    },
    pages: [
      {
        id: 'dashboard', label: 'Dashboard', title: 'Academic performance',
        kpis: ['headcount', 'gpa', 'perfect', 'marks'],
        charts: [
          ['stack', 'Grade distribution by subject', 'subject', 'marks', 'grade'],
          ['bar', 'A grade share by subject', 'subject', 'aShare'],
          ['column', 'Students by GPA band', 'band', 'headcount'],
          ['donut', 'Credential checks', 'credential', 'headcount']
        ],
        insight: 'The GPA describes a student’s full set of five courses. Subject filters narrow the marks shown while retaining each learner’s overall GPA.'
      },
      {
        id: 'gpa', label: 'GPA distribution', title: 'Cohort GPA distribution',
        kpis: ['gpa', 'peak', 'perfect', 'perfectShare'],
        charts: [
          ['stack', 'GPA bands by cohort', 'cohort', 'headcount', 'band'],
          ['donut', 'Class share by GPA band', 'band', 'headcount'],
          ['matrix', 'Average GPA by academic year', 'cohort', 'gpa', 'year'],
          ['table', 'Cohort statistics', 'cohort', 'headcount', 'gpa', 'perfect']
        ],
        insight: 'Averages can hide the size of the lower GPA bands. Compare their headcounts and share of each cohort when planning support.'
      },
      {
        id: 'subjects', label: 'Subject grades', title: 'Subject grade breakdown',
        kpis: ['marks', 'gradeA', 'aShare', 'points'],
        charts: [
          ['matrix', 'A grade share by subject and cohort', 'subject', 'aShare', 'cohort'],
          ['donut', 'Frequency of published grades', 'grade', 'marks'],
          ['compare', 'Published grades and A grades', 'subject', 'marks', 'gradeA'],
          ['bar', 'Mean points by subject', 'subject', 'points']
        ],
        insight: 'Check both grade frequency and course enrollment. Compare the same subject across cohorts before prioritizing academic support.'
      },
      {
        id: 'verification', label: 'Certificates', title: 'Certificate verification',
        kpis: ['headcount', 'verified', 'pending', 'coverage'],
        charts: [
          ['stack', 'Submissions by review status', 'cohort', 'headcount', 'credential'],
          ['bar', 'Pending checks by cohort', 'cohort', 'pending'],
          ['matrix', 'Verification rate by year', 'cohort', 'coverage', 'year'],
          ['table', 'Review queue', 'cohort', 'headcount', 'verified', 'pending']
        ],
        insight: 'Each learner has one submission in the demonstration. Start with the largest outstanding queue and separate missing evidence from documents waiting for review.'
      }
    ]
  });
})();
