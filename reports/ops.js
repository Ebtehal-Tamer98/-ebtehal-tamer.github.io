(() => {
  // Cumulative rounding preserves whole production lots across each split.
  function distribute(total, weights) {
    const weight = weights.reduce((sum, value) => sum + value, 0);
    let accumulated = 0;
    let assigned = 0;
    return weights.map(value => {
      accumulated += value;
      const next = Math.round(total * accumulated / weight);
      const share = next - assigned;
      assigned = next;
      return share;
    });
  }

  const production = [];
  const departments = [
    { stage: 'Dyeing', lots: 1032, rework: 91, miss: 0.124, issue: 'Shade variation' },
    { stage: 'Spinning', lots: 1517, rework: 97, miss: 0.108, issue: 'Uneven yarn' },
    { stage: 'Weaving', lots: 1296, rework: 43, miss: 0.049, issue: 'Broken threads' },
    { stage: 'Finishing', lots: 1139, rework: 30, miss: 0.056, issue: 'Surface marks' }
  ];
  const seasonality = [0.89, 0.94, 1.16, 0.98, 1.06, 1.04, 0.93, 0.81, 1.17, 1.25, 1.11, 0.96];
  const products = ['Suiting', 'Coating', 'Uniforms'];
  const markets = ['Local', 'Export'];
  departments.forEach(({ stage, lots, rework, miss, issue }, d) => {
    const batches = [];
    for (let monthIndex = 0; monthIndex < 24; monthIndex++) {
      products.forEach((product, p) => {
        markets.forEach((market, m) => {
          const mix = [1.19, 0.82, 1.07][p] * (m ? 0.82 : 1.18);
          const variation = 1 + 0.18 * Math.sin(5 * monthIndex + 3 * d + 4 * p + 2 * m);
          const weight = seasonality[monthIndex % 12] * mix * variation * (monthIndex >= 12 ? 1.07 : 0.93);
          const loss = miss + 0.037 * (p === 1) + 0.016 * m - (monthIndex >= 12 ? 0.019 : 0);
          batches.push({ monthIndex, product, market, p, m, weight, loss });
        });
      });
    }
    const completed = distribute(lots, batches.map(b => b.weight));
    const repairs = distribute(rework, batches.map((b, i) => completed[i] * b.loss));
    batches.forEach(({ monthIndex, product, market, p, m, loss }, i) => {
      const actual = completed[i];
      const projected = actual * (1 + loss);
      const plan = Math.floor(projected + ((i * 37 + d * 13) % 100) / 100);
      const reworked = repairs[i];
      const gradeB = Math.floor(actual * (0.012 + loss * 0.12) + ((i * 29 + d * 17) % 100) / 100);
      const issued = actual * (73 + 9 * p + 2 * d + (monthIndex * 13 + d) % 11);
      const shipped = actual - (reworked && (i + d) % 3 === 0 ? 1 : 0);
      const late = Math.min(shipped, Math.floor(shipped * (loss + 0.04 * m) + ((i * 31 + d * 19) % 100) / 100));
      const severe = late && (monthIndex + p + m + d) % 4 === 0 ? 1 : 0;
      const discount = gradeB * (845 + 76 * p + 153 * m);
      production.push({
        ...period(monthIndex), stage, product, market, issue, plan, actual, reworked, gradeB, issued,
        shipped, late, severe, discount, firstPass: actual - reworked, gap: plan - actual,
        backlog: actual - shipped, onTime: shipped - late, firstGrade: actual - gradeB,
        returned: Math.round(issued * (0.012 + loss * 0.23))
      });
    });
  });

  function period(i) {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return { year: String(2024 + Math.floor(i / 12)), quarter: 'Q' + (1 + Math.floor((i % 12) / 3)), month: months[i % 12] };
  }

  register({
    id: 'golden-tex',
    name: 'Golden Tex',
    title: 'Factory performance',
    industry: 'Manufacturing',
    mark: 'GT',
    question: 'Where does rework accumulate?',
    story: 'I automated recurring factory reports with Excel VBA and Power Query. I compared planned output with completed lots in Power BI to trace repeat work across production stages. The example shows how spinning can have more repeat jobs even when dyeing has a higher rework rate.',
    rows: production,
    dimensions: {
      year: 'Year', quarter: 'Quarter', month: 'Month', stage: 'Production stage',
      product: 'Fabric family', market: 'Customer market', issue: 'Inspection focus'
    },
    order: { stage: departments.map(d => d.stage) },
    metrics: {
      actual: ['Lots inspected', 'int', r => sum(r, 'actual'), 'Completed production lots'],
      plan: ['Planned output', 'int', r => sum(r, 'plan'), 'Target lots'],
      gap: ['Production gap', 'int', r => sum(r, 'gap'), 'Target less completed lots'],
      attainment: ['Plan attainment', 'pct', r => ratio(sum(r, 'actual'), sum(r, 'plan')), 'Completed / planned lots'],
      repeats: ['Lots reworked', 'int', r => sum(r, 'reworked'), 'Lots needing a second pass'],
      rework: ['Rework rate', 'pct', r => ratio(sum(r, 'reworked'), sum(r, 'actual')), 'Reworked / inspected lots'],
      yield: ['First-pass yield', 'pct', r => ratio(sum(r, 'firstPass'), sum(r, 'actual')), 'Accepted without rework'],
      first: ['First-grade lots', 'int', r => sum(r, 'firstGrade'), 'After final inspection'],
      second: ['Second-grade lots', 'int', r => sum(r, 'gradeB'), 'Released at a discount'],
      gradeRate: ['Second-grade rate', 'pct', r => ratio(sum(r, 'gradeB'), sum(r, 'actual')), 'Second grade / inspected'],
      discount: ['Discount value', 'egp', r => sum(r, 'discount'), 'Markdown on second-grade lots'],
      issued: ['Material issued', 'int', r => sum(r, 'issued'), 'Kilograms issued to production'],
      returned: ['Material returned', 'int', r => sum(r, 'returned'), 'Unused kilograms returned'],
      net: ['Net consumption', 'int', r => sum(r, 'issued') - sum(r, 'returned'), 'Kilograms issued less returns'],
      kg: ['Kg per lot', 'dec', r => ratio(sum(r, 'issued') - sum(r, 'returned'), sum(r, 'actual')), 'Net kg / completed lots'],
      shipped: ['Shipped lots', 'int', r => sum(r, 'shipped'), 'Dispatched to customers'],
      backlog: ['Awaiting dispatch', 'int', r => sum(r, 'backlog'), 'Completed less shipped lots'],
      shippedRate: ['Dispatch rate', 'pct', r => ratio(sum(r, 'shipped'), sum(r, 'actual')), 'Shipped / completed lots'],
      onTime: ['On-time delivery', 'pct', r => ratio(sum(r, 'onTime'), sum(r, 'shipped')), 'On-time / shipped lots'],
      late: ['Late deliveries', 'int', r => sum(r, 'late'), 'Lots past the promised date'],
      severe: ['Over a week late', 'int', r => sum(r, 'severe'), 'More than seven days late'],
      severeRate: ['Long-delay share', 'pct', r => ratio(sum(r, 'severe'), sum(r, 'late')), 'Over a week / all late lots']
    },
    pages: [
      {
        id: 'dashboard', label: 'Dashboard', title: 'Factory performance',
        kpis: ['actual', 'attainment', 'rework', 'onTime'],
        charts: [
          ['stack', 'Completed lots by quarter', 'period', 'actual', 'stage'],
          ['bar', 'Rework rate by stage', 'stage', 'rework'],
          ['compare', 'Planned and completed lots', 'period', 'plan', 'actual'],
          ['donut', 'Shipments by market', 'market', 'shipped']
        ],
        insight: 'Compare the number of repeat jobs with the rework rate before assigning the next inspection team.'
      },
      {
        id: 'production', label: 'Production plan', title: 'Output against plan',
        kpis: ['plan', 'actual', 'gap', 'attainment'],
        charts: [
          ['compare', 'Planned and completed lots by stage', 'stage', 'plan', 'actual'],
          ['bar', 'Missing lots by fabric family', 'product', 'gap'],
          ['matrix', 'Plan attainment by stage and quarter', 'period', 'attainment', 'stage'],
          ['line', 'Production gap over time', 'period', 'gap']
        ],
        insight: 'A stage can miss its target by many lots simply because it handles more work. Compare the gap in lots with the percentage of plan completed.'
      },
      {
        id: 'departments', label: 'Departments', title: 'Department comparison',
        kpis: ['yield', 'attainment', 'actual', 'repeats'],
        charts: [
          ['matrix', 'First-pass yield by stage and fabric', 'stage', 'yield', 'product'],
          ['bar', 'Completed lots by department', 'stage', 'actual'],
          ['table', 'Production review', 'stage', 'plan', 'actual', 'repeats', 'yield'],
          ['line', 'First-pass yield over time', 'period', 'yield']
        ],
        insight: 'Compare dyeing and spinning within the same fabric family. A recurring gap in first-pass yield is a reason to review the handoff between teams.'
      },
      {
        id: 'rework', label: 'Rework', title: 'Repeat work and quality',
        kpis: ['repeats', 'actual', 'rework', 'yield'],
        charts: [
          ['stack', 'Repeat jobs by stage', 'period', 'repeats', 'stage'],
          ['donut', 'Rework by fabric family', 'product', 'repeats'],
          ['table', 'Inspection priorities', 'issue', 'actual', 'repeats', 'rework'],
          ['bar', 'Rework rate by market', 'market', 'rework']
        ],
        insight: 'Each production stage has an inspection focus. Review the underlying batch records for the most frequent repeat jobs before attributing them to a specific cause.'
      },
      {
        id: 'second-grade', label: 'Second grade', title: 'Quality and markdowns',
        kpis: ['first', 'second', 'gradeRate', 'discount'],
        charts: [
          ['stack', 'Second-grade lots by quarter', 'period', 'second', 'product'],
          ['bar', 'Discount value by stage', 'stage', 'discount'],
          ['matrix', 'Second-grade rate by stage and market', 'stage', 'gradeRate', 'market'],
          ['line', 'Markdown cost over time', 'period', 'discount']
        ],
        insight: 'Rework can restore a lot to first grade. Track the lots that still need a discount after final inspection to estimate the remaining commercial impact.'
      },
      {
        id: 'warehouse', label: 'Warehouse', title: 'Material movements',
        kpis: ['issued', 'returned', 'net', 'kg'],
        charts: [
          ['stack', 'Material issued by stage in kg', 'period', 'issued', 'stage'],
          ['bar', 'Net kg per lot by fabric', 'product', 'kg'],
          ['table', 'Material balance in kg', 'stage', 'issued', 'returned', 'net'],
          ['donut', 'Returns by fabric family', 'product', 'returned']
        ],
        insight: 'Match material issues to warehouse returns before assessing consumption. Use kilograms per completed lot to compare fabrics with different volumes.'
      },
      {
        id: 'shipping', label: 'Shipments', title: 'Dispatch and fulfillment',
        kpis: ['actual', 'shipped', 'backlog', 'shippedRate'],
        charts: [
          ['compare', 'Completed and shipped lots', 'period', 'actual', 'shipped'],
          ['bar', 'Lots awaiting dispatch by stage', 'stage', 'backlog'],
          ['stack', 'Shipped lots by market', 'period', 'shipped', 'market'],
          ['donut', 'Shipped lots by fabric', 'product', 'shipped']
        ],
        insight: 'The dispatch gap counts completed lots still waiting to leave. Check whether a single fabric family accounts for a disproportionate share of the queue.'
      },
      {
        id: 'delivery', label: 'Delivery delays', title: 'Delivery reliability',
        kpis: ['onTime', 'late', 'severe', 'severeRate'],
        charts: [
          ['stack', 'Late lots by quarter', 'period', 'late', 'market'],
          ['bar', 'On-time rate by fabric', 'product', 'onTime'],
          ['line', 'Lots more than seven days late', 'period', 'severe'],
          ['table', 'Dispatch and lateness', 'market', 'shipped', 'late', 'severe']
        ],
        insight: 'Separate overdue shipments from those that have passed the one-week mark. Prioritize the latter for customer updates and review the promised delivery dates.'
      }
    ]
  });
})();

(() => {
  const rows = [];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const suppliers = ['Supplier A', 'Supplier B', 'Supplier C', 'Supplier D', 'Supplier E'];
  const materials = ['Raw wool', 'Dyestuffs', 'Yarn', 'Trims'];
  const remedies = {
    'Supplier documents': 'Precheck invoices',
    'Finance approval': 'Set approval cutoffs',
    'Port inspection': 'Book inspections',
    'Transport booking': 'Reserve pickup slots',
    'On time': 'Standard process'
  };
  let seed = 902183;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let i = 0; i < 24; i++) {
    const releases = Math.round(38 + i / 3 + random() * 21);
    for (let j = 0; j < releases; j++) {
      const s = Math.floor(random() * suppliers.length);
      const m = Math.floor(random() * materials.length);
      const sea = random() < [0.89, 0.54, 0.80, 0.37][m];
      const delayed = random() < 0.14 + Number(sea) * 0.08 + Number(s === 3) * 0.18 + Number(m === 1) * 0.06 - Number(i >= 12) * 0.04;
      const draw = random();
      let cause = 'On time';
      if (delayed) {
        if (draw < (s === 3 ? 0.53 : 0.24)) cause = 'Supplier documents';
        else if (draw < 0.60) cause = 'Finance approval';
        else if (draw < 0.84) cause = 'Port inspection';
        else cause = 'Transport booking';
      }
      const delay = delayed ? Math.ceil(random() * (cause === 'Port inspection' ? 14 : 6)) : 0;
      const supplierDays = Math.ceil(random() * 3) + (cause === 'Supplier documents' ? delay : 0);
      const financeDays = Math.ceil(random() * 3) + (cause === 'Finance approval' ? delay : 0);
      const logisticsDays = Math.ceil(random() * (sea ? 5 : 3)) + (['Port inspection', 'Transport booking'].includes(cause) ? delay : 0);
      const weight = Math.round((sea ? 5250 : 240) * (0.55 + random()));
      const invoice = Math.round(weight * [8.1, 11.5, 9.7, 5.1][m] * (0.9 + random() * 0.2));
      const storage = delay * (sea ? 54 : 31);
      const demurrage = sea ? Math.max(0, delay - 2) * 113 : 0;
      rows.push({
        year: String(2024 + Math.floor(i / 12)), quarter: 'Q' + (1 + Math.floor((i % 12) / 3)),
        month: months[i % 12], mode: sea ? 'Sea' : 'Air', supplier: suppliers[s], material: materials[m],
        status: delayed ? 'Delayed' : 'On time', cause, action: remedies[cause], delay, supplierDays,
        financeDays, logisticsDays, weight, invoice, storage, demurrage, cost: storage + demurrage,
        delayed: Number(delayed), onTime: Number(!delayed), handling: supplierDays + financeDays + logisticsDays
      });
    }
  }
  register({
    id: 'clearance', name: 'Customs clearance', title: 'Customs clearance',
    industry: 'Supply chain', mark: 'CC',
    question: 'Which clearance delays add the most cost?',
    story: 'I tracked clearance timing across supplier paperwork, finance approval and logistics. I connected each late release to its primary cause and followed storage and demurrage charges through to the revised unit cost.',
    rows,
    dimensions: {
      year: 'Year', quarter: 'Quarter', month: 'Release month', mode: 'Shipment type',
      supplier: 'Supplier', material: 'Material', status: 'Release status', cause: 'Main cause', action: 'Action'
    },
    metrics: {
      shipments: ['Shipments', 'int', r => r.length, 'Released consignments'],
      onTime: ['On-time rate', 'pct', r => ratio(sum(r, 'onTime'), r.length), 'Released by the agreed date'],
      late: ['Delayed shipments', 'int', r => sum(r, 'delayed'), 'Released after the agreed date'],
      rate: ['Delay rate', 'pct', r => ratio(sum(r, 'delayed'), r.length), 'Delayed / released shipments'],
      delay: ['Average delay', 'days', r => ratio(sum(r, 'delay'), sum(r, 'delayed')), 'Days per late shipment'],
      lost: ['Delay days', 'int', r => sum(r, 'delay'), 'Total days beyond the due date'],
      cycle: ['Handling time', 'days', r => mean(r, 'handling'), 'Average processing time'],
      supplierTime: ['Supplier time', 'days', r => mean(r, 'supplierDays'), 'Average paperwork period'],
      financeTime: ['Finance time', 'days', r => mean(r, 'financeDays'), 'Average approval period'],
      logisticsTime: ['Logistics time', 'days', r => mean(r, 'logisticsDays'), 'Average handling period'],
      storage: ['Storage', 'usd', r => sum(r, 'storage'), 'Warehouse charges'],
      demurrage: ['Demurrage', 'usd', r => sum(r, 'demurrage'), 'Sea freight beyond free time'],
      cost: ['Delay cost', 'usd', r => sum(r, 'cost'), 'Storage plus demurrage'],
      perLate: ['Cost per late load', 'usd', r => ratio(sum(r, 'cost'), sum(r, 'delayed')), 'Charges / delayed loads'],
      invoice: ['Invoice value', 'usd', r => sum(r, 'invoice'), 'Before delay charges'],
      original: ['Invoice USD/kg', 'fixed2', r => ratio(sum(r, 'invoice'), sum(r, 'weight')), 'Invoice / imported kg'],
      revised: ['Revised USD/kg', 'fixed2', r => ratio(sum(r, 'invoice') + sum(r, 'cost'), sum(r, 'weight')), 'Including delay charges'],
      uplift: ['Cost uplift', 'pct', r => ratio(sum(r, 'cost'), sum(r, 'invoice')), 'Delay charges / invoice value']
    },
    pages: [
      {
        id: 'dashboard', label: 'Dashboard', title: 'Clearance performance',
        kpis: ['shipments', 'onTime', 'late', 'delay'],
        charts: [
          ['stack', 'Shipment releases by quarter', 'period', 'shipments', 'mode'],
          ['bar', 'Delay rate by supplier', 'supplier', 'rate'],
          ['line', 'On-time releases', 'period', 'onTime'],
          ['donut', 'Delayed releases by cause', 'cause', 'late']
        ],
        insight: 'A large supplier can generate the most late shipments without having the highest delay rate. Check both before scheduling a supplier review.'
      },
      {
        id: 'handling', label: 'Handling time', title: 'Where time accumulates',
        kpis: ['cycle', 'supplierTime', 'financeTime', 'logisticsTime'],
        charts: [
          ['table', 'Average stage time in days', 'supplier', 'supplierTime', 'financeTime', 'logisticsTime'],
          ['bar', 'Handling time by material', 'material', 'cycle'],
          ['matrix', 'Average delay by quarter and mode', 'period', 'delay', 'mode'],
          ['donut', 'Delay days by cause', 'cause', 'lost']
        ],
        insight: 'Compare the paperwork, approval and logistics stages for the same shipment type. Average delay counts late releases only, while handling time covers every release.'
      },
      {
        id: 'delay-costs', label: 'Delay costs', title: 'Storage and demurrage',
        kpis: ['cost', 'storage', 'demurrage', 'perLate'],
        charts: [
          ['compare', 'Storage and demurrage by quarter', 'period', 'storage', 'demurrage'],
          ['donut', 'Cost by delay cause', 'cause', 'cost'],
          ['stack', 'Demurrage by material', 'period', 'demurrage', 'material'],
          ['bar', 'Delay cost by supplier', 'supplier', 'cost']
        ],
        insight: 'In this scenario, sea shipments incur demurrage after two free days. A small number of long inspections can therefore outweigh frequent short delays.'
      },
      {
        id: 'actions', label: 'Improvement actions', title: 'Corrective actions and cost',
        kpis: ['invoice', 'original', 'revised', 'uplift'],
        charts: [
          ['table', 'Cost linked to each proposed action', 'action', 'late', 'lost', 'cost'],
          ['bar', 'Cost uplift by material', 'material', 'uplift'],
          ['compare', 'Cost per kilogram by supplier in USD', 'supplier', 'original', 'revised'],
          ['scenario', 'Avoidable charges', 'cause', 'cost', {
            label: 'Share of delay costs avoided', min: 0, max: 100, initial: 25, step: 5, unit: '%',
            result: 'Potential savings', format: 'usd', calc: (r, share) => sum(r, 'cost') * share / 100,
            note: 'Applies the selected share to existing storage and demurrage charges. Excludes implementation costs.'
          }]
        ],
        insight: 'Start with the action linked to the largest charge. Test the invoice impact under a conservative savings assumption before committing resources.'
      }
    ]
  });
})();
