(() => {
  // Each demo starts from its own fixed seed. No source records are used.
  function generator(seed) {
    return () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  // One row per simulated class. Track the same intake from application
  // to its final assessment, so a month always denotes the intake month.
  const studyRandom = generator(589374);
  const classes = [];
  const centers = ['Center A', 'Center B', 'Center C', 'Center D', 'Center E', 'Center F'];
  const tracks = ['Coding', 'Design', 'Robotics', 'Data'];
  const bands = ['Under 3 h', '3 to <4 h', '4 to <5 h', '5 h or more'];
  for (const [m, month] of ['Apr', 'May', 'Jun', 'Jul', 'Aug'].entries()) {
    for (const [c, center] of centers.entries()) {
      for (const [t, track] of tracks.entries()) {
        const sections = [3, 2, 3, 2, 1, 2][c];
        for (let s = 0; s < sections; s++) {
          const demand = [42, 33, 38, 28][t] * [0.92, 0.8, 1.12, 1.36, 1.04][m];
          const applications = Math.round(demand * (0.78 + studyRandom() * 0.46));
          const admitted = Math.min(applications, Math.round(18 + 10 * studyRandom()));
          const starters = Math.round(admitted * (0.77 + 0.22 * studyRandom()));
          const hours = Math.round(17 + 41 * studyRandom() + [3, -1, 4, 1][t]) / 10;
          const band = bands[hours < 3 ? 0 : hours < 4 ? 1 : hours < 5 ? 2 : 3];
          const completionChance = 0.53 + hours * 0.067 + [0.03, 0.04, -0.04, 0][t];
          let completed = 0;
          let passed = 0;
          for (let i = 0; i < starters; i++) {
            if (studyRandom() < completionChance) {
              completed++;
              if (studyRandom() < 0.59 + hours * 0.055) passed++;
            }
          }
          classes.push({
            year: '2023', month, center, track, band, applications, admitted, starters,
            completed, passed, studyHours: hours * starters, unused: admitted - starters
          });
        }
      }
    }
  }

  register({
    id: 'deci', name: 'Digital Egypt Cubs', mark: 'DECI', title: 'Learning outcomes', industry: 'Education',
    question: 'How do study time and completion vary across training centers?',
    story: 'I built a dashboard for Digital Egypt Cubs to compare admissions, study time and learning outcomes across training centers. In this demo, each month follows a fictional intake through its final assessment. Select a center to see how many students started, finished and passed.',
    rows: classes,
    dimensions: {year: 'Intake year', month: 'Intake month', center: 'Training center', track: 'Learning track', band: 'Weekly class average'},
    order: {center: centers, track: tracks, band: bands},
    metrics: {
      applications: ['Applications', 'int', r => sum(r, 'applications'), 'Submitted for this intake'],
      admitted: ['Admitted', 'int', r => sum(r, 'admitted'), 'Applicants offered a place'],
      admissionRate: ['Admission rate', 'pct', r => ratio(sum(r, 'admitted'), sum(r, 'applications')), 'Admitted / applications'],
      starters: ['Students enrolled', 'int', r => sum(r, 'starters'), 'Students who started classes'],
      unused: ['Unclaimed places', 'int', r => sum(r, 'unused'), 'Admitted but never started'],
      hours: ['Weekly study time', 'hours', r => ratio(sum(r, 'studyHours'), sum(r, 'starters')), 'Average per enrolled student'],
      completed: ['Completions', 'int', r => sum(r, 'completed'), 'Students who took the final'],
      completionRate: ['Completion rate', 'pct', r => ratio(sum(r, 'completed'), sum(r, 'starters')), 'Completions / enrolled'],
      passed: ['Students who passed', 'int', r => sum(r, 'passed'), 'Passed the final assessment'],
      passRate: ['Pass rate', 'pct', r => ratio(sum(r, 'passed'), sum(r, 'completed')), 'Passed / took the final']
    },
    pages: [
      {
        id: 'dashboard', label: 'Dashboard', title: 'Student progress',
        kpis: ['admitted', 'starters', 'hours', 'completionRate'],
        charts: [
          ['stack', 'Enrollment by intake and track', 'month', 'starters', 'track'],
          ['bar', 'Enrollment by training center', 'center', 'starters'],
          ['matrix', 'Completion rate by center and track', 'center', 'completionRate', 'track'],
          ['compare', 'Final assessments taken and passed', 'month', 'completed', 'passed']
        ],
        insight: 'Choose one track and compare its completion rates across centers. The enrollment bars show how many students each rate represents.'
      },
      {
        id: 'admissions', label: 'Admissions', title: 'From offer to enrollment',
        kpis: ['applications', 'admitted', 'admissionRate', 'unused'],
        charts: [
          ['stack', 'Applications by intake and center', 'month', 'applications', 'center'],
          ['bar', 'Unclaimed places by center', 'center', 'unused'],
          ['compare', 'Offers and enrollments by track', 'track', 'admitted', 'starters'],
          ['table', 'Applications and offers by center', 'center', 'applications', 'admitted', 'admissionRate']
        ],
        insight: 'Look for a center with both a low admission rate and unclaimed places. A waiting list could help those places reach more applicants.'
      },
      {
        id: 'outcomes', label: 'Study & outcomes', title: 'Study time and results',
        kpis: ['hours', 'completed', 'passed', 'passRate'],
        charts: [
          ['stack', 'Enrollment by weekly class average', 'band', 'starters', 'track'],
          ['bar', 'Average weekly study time by center', 'center', 'hours'],
          ['matrix', 'Completion by track and weekly study time', 'track', 'completionRate', 'band'],
          ['table', 'Outcomes by weekly study time', 'band', 'starters', 'completionRate', 'passRate']
        ],
        insight: 'Study bands group classes by their average weekly hours. Compare bands within one track to see whether completion and pass rates move together.'
      }
    ]
  });

  // Generate only simulated routing metadata. No messages or addresses
  // are stored, and the review outcomes do not measure a deployed model.
  const mailRandom = generator(2048643);
  const messages = [];
  const queues = ['Support', 'Billing', 'Orders', 'IT', 'People'];
  const priorities = ['High', 'Normal', 'Low'];
  const decisions = ['Automatic', 'Confirmed', 'Reassigned', 'Pending'];
  for (const [m, month] of ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'].entries()) {
    for (const [q, queue] of queues.entries()) {
      const base = [365, 242, 293, 179, 112][q];
      const count = Math.round(base * [1.06, 0.89, 1.12, 0.95, 1.19, 1.03][m] * (0.8 + mailRandom() * 0.4));
      for (let i = 0; i < count; i++) {
        const score = mailRandom();
        const priority = priorities[score < [0.18, 0.14, 0.09, 0.25, 0.07][q] ? 0 : score < 0.75 ? 1 : 2];
        const review = mailRandom() < [0.21, 0.34, 0.12, 0.25, 0.29][q] + (priority === 'High' ? 0.17 : 0);
        const pending = review && mailRandom() < (priority === 'High' ? 0.035 : 0.12);
        const reassigned = review && !pending && mailRandom() < [0.22, 0.16, 0.17, 0.25, 0.14][q];
        const decision = decisions[!review ? 0 : pending ? 3 : reassigned ? 2 : 1];
        const minutes = review && !pending ? Math.round(2 + mailRandom() * 7 + (reassigned ? 4 : 0)) : 0;
        messages.push({
          year: '2026', month, queue, priority, decision, review: Number(review), pending: Number(pending),
          closed: Number(review && !pending), reassigned: Number(reassigned), minutes
        });
      }
    }
  }

  register({
    id: 'triage', name: 'Enterprise Email Triage', mark: 'ET', title: 'Email classification', industry: 'Operations',
    question: 'Which inboxes need the most human review?',
    story: 'My enterprise email project focused on classifying incoming requests and automating triage. This demo follows simulated messages from a suggested queue through automatic routing or manual review. The numbers illustrate staffing decisions using fictional queues and outcomes.',
    rows: messages,
    dimensions: {year: 'Year', month: 'Arrival month', queue: 'Suggested queue', priority: 'Priority', decision: 'Routing decision'},
    order: {queue: queues, priority: priorities, decision: decisions},
    metrics: {
      volume: ['Messages', 'int', r => r.length, 'Incoming requests'],
      automatic: ['Auto-routed', 'int', r => r.length - sum(r, 'review'), 'Sent directly to a queue'],
      review: ['Review requests', 'int', r => sum(r, 'review'), 'Pending and completed'],
      reviewRate: ['Review rate', 'pct', r => ratio(sum(r, 'review'), r.length), 'Review requests / messages'],
      pending: ['Pending reviews', 'int', r => sum(r, 'pending'), 'Open at each month’s end'],
      urgent: ['High priority', 'int', r => r.filter(x => x.priority === 'High').length, 'Flagged on arrival'],
      closed: ['Completed reviews', 'int', r => sum(r, 'closed'), 'Confirmed or reassigned'],
      reassigned: ['Reassignments', 'int', r => sum(r, 'reassigned'), 'Reviewer changed the queue'],
      hours: ['Review time', 'hours', r => sum(r, 'minutes') / 60, 'Total for completed reviews']
    },
    pages: [
      {
        id: 'dashboard', label: 'Dashboard', title: 'Inbox overview',
        kpis: ['volume', 'automatic', 'review', 'reviewRate'],
        charts: [
          ['stack', 'Monthly messages by routing decision', 'month', 'volume', 'decision'],
          ['bar', 'Review requests by suggested queue', 'queue', 'review'],
          ['matrix', 'Review rate by queue and priority', 'queue', 'reviewRate', 'priority'],
          ['donut', 'Incoming messages by priority', 'priority', 'volume']
        ],
        insight: 'A busy queue can generate many reviews even when most messages route automatically. Use the review rate to compare queues of different sizes.'
      },
      {
        id: 'queues', label: 'Queues & priority', title: 'Queue demand',
        kpis: ['volume', 'urgent', 'automatic', 'pending'],
        charts: [
          ['stack', 'Incoming messages by queue and priority', 'queue', 'volume', 'priority'],
          ['bar', 'High-priority messages by queue', 'queue', 'urgent'],
          ['line', 'Monthly message volume', 'month', 'volume'],
          ['table', 'Routing by priority', 'priority', 'volume', 'automatic', 'review']
        ],
        insight: 'Select high priority to see which queues still had reviews open at month-end. Each message is counted only in its arrival month.'
      },
      {
        id: 'review', label: 'Manual review', title: 'Reviewer workload',
        kpis: ['review', 'closed', 'reassigned', 'hours'],
        charts: [
          ['stack', 'Review requests by month and queue', 'month', 'review', 'queue'],
          ['bar', 'Review time by suggested queue', 'queue', 'hours'],
          ['compare', 'Reviews requested and completed', 'month', 'review', 'closed'],
          ['table', 'Review outcomes by queue', 'queue', 'closed', 'reassigned', 'pending']
        ],
        insight: 'Review hours cover completed checks only. Use the gap between requests and completions to compare unfinished work across months.'
      }
    ]
  });
})();
