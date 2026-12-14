(() => {
  const rows = [];
  const groups = [
    ['Sales', 'Sales reps', 214, 37, 3030],
    ['Operations', 'Operations', 528, 64, 3480],
    ['Technology', 'Technical', 389, 32, 4570],
    ['Corporate', 'Corporate', 162, 13, 3980]
  ];
  let seed = 732165;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const tenureBands = ['Under 1 year', '1–2 years', '3–5 years', '6–9 years', '10+ years'];
  const ageBands = ['Under 25', '25–34', '35–44', '45–54', '55+'];
  const levels = ['Entry', 'Intermediate', 'Senior', 'Lead'];
  const incomeBands = ['Under $3k', '$3k–4k', '$4k–5k', '$5k–6k', '$6k+'];
  const commuteBands = ['Under 5 km', '5–14 km', '15–24 km', '25+ km'];
  const balanceBands = ['Low', 'Fair', 'Good', 'Excellent'];
  const travelBands = ['None', 'Occasional', 'Frequent'];

  // Every employee belongs to one independent review cohort.
  for (const [department, role, people, exits, base] of groups) {
    const cohort = [];
    for (let i = 0; i < people; i++) {
      const year = random() < 0.47 ? '2024' : '2025';
      const quarter = 'Q' + (1 + Math.floor(random() * 4));
      const years = Math.floor(19 * random() ** 2.15);
      const age = 21 + years + Math.floor(random() * 26);
      const overtime = random() < (department === 'Sales' ? 0.42 : 0.24);
      const travel = random() + (department === 'Sales' ? 0.18 : 0);
      const balance = Math.min(3, Math.floor(random() * 3.5 + (overtime ? 0 : 0.55)));
      const level = Math.min(3, Math.floor(years / 5 + random() * 1.65));
      const income = Math.round(base * (0.68 + 0.32 * level + 0.43 * random()));
      const distance = Math.floor(random() * 31);
      const teamRoles = {
        'Sales reps': ['Sales rep'],
        Operations: ['Coordinator', 'Operator', 'Supervisor'],
        Technical: ['Engineer', 'Technician', 'Developer'],
        Corporate: ['Accountant', 'HR partner']
      }[role];
      const jobRole = teamRoles[i % teamRoles.length];
      const weight = (overtime ? 2.3 : 1) * (years < 2 ? 1.7 : 1) *
        (balance === 0 ? 1.5 : 1) * (travel > 0.84 ? 1.35 : 1);
      cohort.push({
        year, quarter, department, role, jobRole, income, years,
        score: -Math.log(1 - random()) / weight,
        gender: random() < 0.51 ? 'Women' : 'Men',
        status: 'Retained', left: 0,
        overtime: overtime ? 'Overtime' : 'No overtime',
        tenure: tenureBands[years < 1 ? 0 : years < 3 ? 1 : years < 6 ? 2 : years < 10 ? 3 : 4],
        age: ageBands[age < 25 ? 0 : age < 35 ? 1 : age < 45 ? 2 : age < 55 ? 3 : 4],
        level: levels[level], balance: balanceBands[balance],
        travel: travelBands[travel < 0.24 ? 0 : travel < 0.84 ? 1 : 2],
        commute: commuteBands[distance < 5 ? 0 : distance < 15 ? 1 : distance < 25 ? 2 : 3],
        payBand: incomeBands[Math.max(0, Math.min(4, Math.floor(income / 1000) - 2))]
      });
    }
    cohort.sort((a, b) => a.score - b.score);
    cohort.slice(0, exits).forEach(employee => {
      employee.left = 1;
      employee.status = 'Exited';
    });
    cohort.forEach(employee => { delete employee.score; });
    rows.push(...cohort);
  }

  register({
    id: 'attrition', name: 'HR Attrition Analytics', title: 'Workforce retention',
    industry: 'People analytics', mark: 'HRA',
    question: 'Where should HR start listening?',
    story: 'I combined SQL joins, Python experience bands and DAX measures in a Power BI data model. I paired departure counts with the size of each workforce group so HR could separate staffing needs from retention concerns.',
    rows,
    dimensions: {
      year: 'Review year', quarter: 'Review quarter', department: 'Department',
      jobRole: 'Job role', level: 'Job level', tenure: 'Tenure', overtime: 'Overtime',
      travel: 'Business travel', balance: 'Work-life balance', payBand: 'Monthly pay',
      age: 'Age band', gender: 'Gender', commute: 'Commute distance', status: 'Review outcome'
    },
    order: { tenure: tenureBands, level: levels, age: ageBands, balance: balanceBands,
      commute: commuteBands, payBand: incomeBands, travel: travelBands, status: ['Retained', 'Exited'] },
    metrics: {
      staff: ['Employees', 'int', r => r.length, 'One record per review cohort member'],
      exits: ['Departures', 'int', r => sum(r, 'left'), 'Left during the review window'],
      rate: ['Attrition rate', 'pct', r => ratio(sum(r, 'left'), r.length), 'Departures divided by employees'],
      retained: ['Retained', 'int', r => r.length - sum(r, 'left'), 'Stayed through the review window'],
      overtimeShare: ['Overtime share', 'pct', r => ratio(r.filter(x => x.overtime === 'Overtime').length, r.length), 'Employees reporting overtime'],
      travelShare: ['Frequent travel', 'pct', r => ratio(r.filter(x => x.travel === 'Frequent').length, r.length), 'Share of selected employees'],
      income: ['Monthly income', 'usd', r => mean(r, 'income'), 'Average per employee'],
      years: ['Tenure in years', 'dec', r => mean(r, 'years'), 'Average completed years'],
      early: ['Early exits', 'int', r => r.filter(x => x.years < 3 && x.left).length, 'Departures in the first three years'],
      roles: ['Distinct roles', 'int', r => unique(r, 'jobRole'), 'Roles in this selection']
    },
    pages: [
      {
        id: 'dashboard', label: 'Dashboard', title: 'Executive overview',
        kpis: ['staff', 'retained', 'exits', 'rate'],
        charts: [
          ['stack', 'Departures by review cohort', 'period', 'exits', 'department'],
          ['bar', 'Attrition rate by department', 'department', 'rate'],
          ['table', 'Workforce by job role', 'jobRole', 'staff', 'exits', 'rate'],
          ['donut', 'Review outcomes', 'status', 'staff']
        ],
        insight: 'Each person appears in one review cohort. Use exit counts to plan replacement hiring and compare rates to decide where to start retention interviews.'
      },
      {
        id: 'risk', label: 'Risk drivers', title: 'Attrition risk drivers',
        kpis: ['rate', 'overtimeShare', 'travelShare', 'staff'],
        charts: [
          ['matrix', 'Attrition by work-life balance and overtime', 'balance', 'rate', 'overtime'],
          ['bar', 'Attrition by travel frequency', 'travel', 'rate'],
          ['column', 'Attrition by job level', 'level', 'rate'],
          ['table', 'Overtime comparison', 'overtime', 'staff', 'exits', 'rate']
        ],
        insight: 'Compare employees at similar job levels before drawing conclusions about overtime. A high rate in a small group warrants a closer look at workload and shift patterns.'
      },
      {
        id: 'income', label: 'Income & tenure', title: 'Income and tenure',
        kpis: ['income', 'years', 'early', 'rate'],
        charts: [
          ['matrix', 'Exit rate by tenure and pay band', 'tenure', 'rate', 'payBand'],
          ['bar', 'Monthly income by job role', 'jobRole', 'income'],
          ['column', 'Departures by tenure', 'tenure', 'exits'],
          ['table', 'Pay and retention by level', 'level', 'income', 'staff', 'rate']
        ],
        insight: 'Review early departures separately from longer-tenured exits. Within each job level, compare pay bands before deciding whether to investigate onboarding or compensation.'
      },
      {
        id: 'workforce', label: 'Workforce profile', title: 'Workforce profile',
        kpis: ['staff', 'roles', 'retained', 'years'],
        charts: [
          ['stack', 'Age profile by department', 'age', 'staff', 'department'],
          ['donut', 'Workforce by gender', 'gender', 'staff'],
          ['column', 'Exit rate by commute distance', 'commute', 'rate'],
          ['table', 'Cohort sizes and outcomes', 'age', 'staff', 'exits', 'rate']
        ],
        insight: 'Read the size of each cohort alongside its exit rate. These comparisons describe group patterns and help frame questions for an employee survey.'
      }
    ]
  });
})();

(() => {
  const rows = [];
  const routes = [
    // Route, region, flown legs, seats per flight, boarded passengers, stage km, base fare
    ['Route A', 'West', 135, 144, 16381, 1060, 173],
    ['Route B', 'Northeast', 156, 174, 22123, 830, 159],
    ['Route C', 'South', 116, 150, 15347, 1510, 201],
    ['Route D', 'Midwest', 98, 138, 10733, 940, 146]
  ];
  const cabins = ['Economy', 'Premium', 'Business'];
  const channels = ['Website', 'Mobile app', 'Agency'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const seasonality = [-0.05, -0.07, -0.01, 0.01, 0.03, 0.05, 0.07, 0.04, -0.03, -0.05, -0.02, 0.03];

  // Cumulative rounding keeps the sum of cabin and channel allotments equal to flight totals.
  function allocate(total, weights) {
    const denominator = weights.reduce((a, b) => a + b, 0);
    let cumulative = 0, assigned = 0;
    return weights.map(weight => {
      cumulative += weight;
      const target = Math.round(total * cumulative / denominator);
      const count = target - assigned;
      assigned = target;
      return count;
    });
  }

  for (const [index, [route, region, legs, size, passengers, distance, price]] of routes.entries()) {
    const flightCounts = allocate(legs, Array.from({length: 24}, (_, i) =>
      1 + seasonality[i % 12] * 2 + (i >= 12 ? 0.11 : 0)));
    const boarded = allocate(passengers, flightCounts.map((n, i) =>
      n * (1 + seasonality[i % 12] + (i >= 12 ? 0.025 : 0))));
    flightCounts.forEach((n, i) => {
      const year = i < 12 ? '2024' : '2025', m = i % 12;
      const quarter = 'Q' + (1 + Math.floor(m / 3));
      const cabinShare = [0.71, 0.19, 0.10];
      const channelShare = [0.45 - index * 0.03, 0.29 + (i >= 12 ? 0.08 : 0), 0.26 + index * 0.03 - (i >= 12 ? 0.08 : 0)];
      const inventory = cabinShare.flatMap(share => channelShare.map(c => share * c));
      const seats = allocate(n * size, inventory);
      const volume = allocate(boarded[i], inventory.map((w, j) =>
        w * [1.02, 0.98, 0.93][Math.floor(j / 3)] * [1, 1.03, 0.97][j % 3]));
      // Shift rounding overflow into adjacent allotments without changing passengers.
      let excess = 0;
      volume.forEach((v, j) => {
        if (v > seats[j]) { excess += v - seats[j]; volume[j] = seats[j]; }
      });
      volume.forEach((v, j) => {
        const extra = Math.min(excess, seats[j] - v);
        volume[j] += extra;
        excess -= extra;
      });
      seats.forEach((capacity, j) => {
        const cls = Math.floor(j / 3), sale = j % 3;
        const pax = volume[j];
        const fare = Math.round(price * [1, 1.62, 2.48][cls] * [1, 0.96, 1.05][sale] *
          (1 + seasonality[m] + (i >= 12 ? 0.04 : 0)));
        const cancelled = Math.round(pax * (0.018 + sale * 0.013 + index * 0.004 + (m === 1 ? 0.018 : 0)));
        rows.push({
          year, quarter, month: months[m], route, region, cabin: cabins[cls], channel: channels[sale],
          legGroup: route + '-' + i, legs: n, capacity, pax, cancelled, unearned: cancelled * fare,
          revenue: pax * fare, availableKm: capacity * distance,
          cost: Math.round(capacity * distance * [0.088, 0.094, 0.12][cls] * (1 + index * 0.018 + (i < 12 ? 0.03 : 0)))
        });
      });
    });
  }

  register({
    id: 'airline', name: 'Airline performance', title: 'Airline performance',
    industry: 'Transport analytics', mark: 'AV',
    question: 'Which routes have room to grow?',
    story: 'I built a Tableau dashboard to compare flight volume, ticket revenue, cancellations and seat utilization. Comparing boarded passengers with scheduled capacity shows where a busy route still has room to fill.',
    rows,
    dimensions: {
      year: 'Year', quarter: 'Quarter', month: 'Month', region: 'Region',
      route: 'Route', cabin: 'Booking class', channel: 'Booking channel'
    },
    order: { month: months, cabin: cabins, channel: channels },
    metrics: {
      revenue: ['Ticket revenue', 'usd', r => sum(r, 'revenue'), 'Fares for boarded passengers'],
      pax: ['Passengers', 'int', r => sum(r, 'pax'), 'Boarded passengers'],
      seats: ['Available seats', 'int', r => sum(r, 'capacity'), 'Allocated seat capacity'],
      flights: ['Flights', 'int', r => {
        const counts = new Map(r.map(x => [x.legGroup, x.legs]));
        return [...counts.values()].reduce((a, b) => a + b, 0);
      }, 'Distinct flights serving selection'],
      factor: ['Load factor', 'pct', r => ratio(sum(r, 'pax'), sum(r, 'capacity')), 'Occupied share of capacity'],
      empty: ['Empty seats', 'int', r => sum(r, 'capacity') - sum(r, 'pax'), 'Available less occupied seats'],
      fare: ['Fare per passenger', 'usd', r => ratio(sum(r, 'revenue'), sum(r, 'pax')), 'Revenue divided by boardings'],
      bookings: ['Bookings', 'int', r => sum(r, 'pax') + sum(r, 'cancelled'), 'Boarded and cancelled tickets'],
      cancelled: ['Cancellations', 'int', r => sum(r, 'cancelled'), 'Cancelled tickets'],
      cancelRate: ['Cancellation rate', 'pct', r => ratio(sum(r, 'cancelled'), sum(r, 'pax') + sum(r, 'cancelled')), 'Cancelled share of bookings'],
      unearned: ['Cancelled value', 'usd', r => sum(r, 'unearned'), 'Face value of cancelled tickets'],
      cost: ['Operating cost', 'usd', r => sum(r, 'cost'), 'Allocated costs in USD'],
      cask: ['Cost per seat-km', 'fixed2', r => ratio(sum(r, 'cost') * 100, sum(r, 'availableKm')), 'US cents per available seat-km'],
      margin: ['Operating margin', 'pct', r => ratio(sum(r, 'revenue') - sum(r, 'cost'), sum(r, 'revenue')), 'Revenue less cost, over revenue']
    },
    pages: [
      {
        id: 'dashboard', label: 'Dashboard', title: 'Flight performance',
        kpis: ['revenue', 'flights', 'pax', 'factor'],
        charts: [
          ['stack', 'Ticket revenue by quarter', 'period', 'revenue', 'route'],
          ['bar', 'Seat utilization by route', 'route', 'factor'],
          ['compare', 'Available seats and passengers', 'route', 'seats', 'pax'],
          ['donut', 'Revenue by booking channel', 'channel', 'revenue']
        ],
        insight: 'The busiest route can still have spare seats. Check utilization alongside fare and operating cost before adjusting flight frequency.'
      },
      {
        id: 'capacity', label: 'Capacity', title: 'Seats and demand',
        kpis: ['seats', 'pax', 'empty', 'factor'],
        charts: [
          ['compare', 'Capacity and boardings by quarter', 'period', 'seats', 'pax'],
          ['bar', 'Unsold seat capacity', 'route', 'empty'],
          ['matrix', 'Load factor by region and class', 'region', 'factor', 'cabin'],
          ['table', 'Seat inventory by route', 'route', 'seats', 'pax', 'factor']
        ],
        insight: 'Seat inventory is allocated across booking channels in this demo. Filter a cabin to check whether spare capacity is concentrated in a particular fare class.'
      },
      {
        id: 'channels', label: 'Booking channels', title: 'Booking and fare mix',
        kpis: ['bookings', 'revenue', 'fare', 'pax'],
        charts: [
          ['stack', 'Bookings by channel and quarter', 'period', 'bookings', 'channel'],
          ['donut', 'Ticket revenue by cabin', 'cabin', 'revenue'],
          ['matrix', 'Average fare by channel and class', 'channel', 'fare', 'cabin'],
          ['bar', 'Passengers by channel', 'channel', 'pax']
        ],
        insight: 'An agency can report higher fares simply because it sells a different cabin mix. Compare channels within the same booking class and route.'
      },
      {
        id: 'cancellations', label: 'Cancellations', title: 'Booking cancellations',
        kpis: ['bookings', 'cancelled', 'cancelRate', 'unearned'],
        charts: [
          ['line', 'Cancellation rate over time', 'period', 'cancelRate'],
          ['bar', 'Cancelled ticket value by route', 'route', 'unearned'],
          ['stack', 'Cancelled tickets by booking class', 'channel', 'cancelled', 'cabin'],
          ['table', 'Booking outcomes by channel', 'channel', 'bookings', 'cancelled', 'cancelRate']
        ],
        insight: 'Cancelled value is the face value of cancelled tickets. Check rebooking, refunds and resold seats before estimating a financial loss.'
      },
      {
        id: 'economics', label: 'Unit economics', title: 'Revenue and operating cost',
        kpis: ['revenue', 'cost', 'margin', 'cask'],
        charts: [
          ['compare', 'Ticket revenue and cost by quarter', 'period', 'revenue', 'cost'],
          ['bar', 'Average fare per passenger', 'route', 'fare'],
          ['line', 'Cost per seat-km in US cents', 'period', 'cask'],
          ['table', 'Route economics', 'route', 'revenue', 'cost', 'margin']
        ],
        insight: 'Use cost per available seat-kilometre to compare routes of different lengths. Review the operating margin to see how much revenue remains after allocated costs.'
      }
    ]
  });
})();
