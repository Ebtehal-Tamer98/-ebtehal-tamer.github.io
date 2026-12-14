// Income and balance-sheet measures share the same synthetic quarterly ledgers.
(() => {
  const rows = [];
  const divisions = [
    ['Textiles', 15750000, 0.325, 1.12, 0.41],
    ['Apparel', 17860000, 0.363, 1.49, 0.38],
    ['Distribution', 20170000, 0.228, 1.75, 0.49],
    ['Home goods', 10320000, 0.316, 1.32, 0.45]
  ];
  for (let y = 0; y < 3; y++) {
    for (let q = 0; q < 4; q++) {
      divisions.forEach(([division, base, grossRate, turnover, leverage], i) => {
        const cycle = 1 + 0.031 * Math.sin(2 * y + 3 * q + i);
        const sales = Math.round(base * (1 + y * (0.083 + 0.005 * i)) * [0.91,0.96,1.01,1.12][q] * cycle);
        const gross = Math.round(sales * (grossRate + y * 0.006 - 0.007 * Math.cos(i + q)));
        const operating = gross - Math.round(sales * (0.12 + i * 0.009 + 0.005 * Math.cos(y + i)));
        const assets = Math.round(base * 4 * (1 + 0.046 * y + q * 0.011) / turnover);
        const liabilities = Math.round(assets * (leverage - 0.012 * y + 0.007 * q));
        const current = Math.round(assets * (0.365 + 0.018 * i + 0.008 * q));
        const shortDebt = Math.round(liabilities * (0.51 + 0.014 * i + 0.01 * q));
        const stock = Math.round(current * (0.41 - 0.027 * i + 0.021 * Math.sin(q + y)));
        const cash = Math.round(current * (0.18 + 0.031 * y + 0.019 * Math.cos(q + i)));
        const interest = Math.round(liabilities * (0.012 + i * 0.0008));
        const net = Math.round((operating - interest) * 0.78);
        rows.push({
          year: String(2023 + y), quarter: 'Q' + (q + 1), division, sales, gross, operating,
          net, interest, assets, liabilities, current, stock, cash, shortDebt,
          equity: assets - liabilities, fixed: assets - current,
          working: current - shortDebt, cost: sales - gross,
          quick: current - stock, receivables: current - stock - cash
        });
      });
    }
  }
  const periods = r => new Set(r.map(d => d.year + d.quarter)).size;
  const balance = (r, field) => ratio(sum(r, field), periods(r));
  const annual = (r, flow, stock) => ratio(4 * sum(r, flow), sum(r, stock));
  const share = (r, key, total) => ratio(sum(r, key), sum(r, total));
  register({
    id: 'finance', name: 'Financial Report', title: 'Financial performance', industry: 'Corporate finance', mark: 'FR',
    question: 'How much growth turns into cash and profit?',
    story: 'I connected income statements and balance sheets in Power BI to compare margins, operating efficiency and liquidity. This version groups synthetic figures by business division and quarter.',
    rows, dimensions: {year:'Year', quarter:'Quarter', division:'Division'},
    metrics: {
      sales: ['Revenue','egp',r=>sum(r,'sales'),'Sales before operating costs'],
      gross: ['Gross profit','egp',r=>sum(r,'gross'),'Sales less cost of goods'],
      operating: ['Operating profit','egp',r=>sum(r,'operating'),'Before interest and tax'],
      net: ['Net profit','egp',r=>sum(r,'net'),'After interest and tax'],
      grossMargin: ['Gross margin','pct',r=>share(r,'gross','sales'),'Gross profit / revenue'],
      opMargin: ['Operating margin','pct',r=>share(r,'operating','sales'),'Operating profit / revenue'],
      netMargin: ['Net margin','pct',r=>share(r,'net','sales'),'Net profit / revenue'],
      roa: ['Return on assets','pct',r=>annual(r,'net','assets'),'Annualized net income / assets'],
      roe: ['Return on equity','pct',r=>annual(r,'net','equity'),'Annualized net income / equity'],
      assets: ['Average assets','egp',r=>balance(r,'assets'),'Mean quarterly balance'],
      turnover: ['Asset turnover','x',r=>annual(r,'sales','assets'),'Annualized sales / assets'],
      fixedTurnover: ['Fixed asset turnover','x',r=>annual(r,'sales','fixed'),'Annualized sales / fixed assets'],
      inventoryDays: ['Inventory days','days',r=>91.25*share(r,'stock','cost'),'Stock at average cost of sales'],
      collectionDays: ['Receivable days','days',r=>91.25*share(r,'receivables','sales'),'Receivables / daily revenue'],
      working: ['Working capital','egp',r=>balance(r,'working'),'Mean current assets less liabilities'],
      current: ['Current ratio','x',r=>share(r,'current','shortDebt'),'Current assets / current liabilities'],
      quick: ['Quick ratio','x',r=>share(r,'quick','shortDebt'),'Excludes inventory'],
      cashRatio: ['Cash ratio','x',r=>share(r,'cash','shortDebt'),'Cash / current liabilities'],
      cash: ['Cash balance','egp',r=>balance(r,'cash'),'Mean quarterly cash balance'],
      debt: ['Liabilities / assets','pct',r=>share(r,'liabilities','assets'),'Share financed by liabilities'],
      debtEquity: ['Liabilities / equity','x',r=>share(r,'liabilities','equity'),'Total liabilities per pound of equity'],
      coverage: ['Interest coverage','x',r=>share(r,'operating','interest'),'Operating income / interest'],
      equity: ['Average equity','egp',r=>balance(r,'equity'),'Mean quarterly book equity']
    },
    pages: [
      {id:'dashboard',label:'Dashboard',title:'Financial performance',kpis:['sales','net','netMargin','current'],
       charts:[
         ['stack','Revenue by quarter','period','sales','division'],
         ['bar','Net profit by division','division','net'],
         ['compare','Gross and operating margins','year','grossMargin','opMargin'],
         ['line','Quick ratio','period','quick']
       ], insight:'Check whether sales growth carries through to net profit, then compare liquidity before planning new spending.'},
      {id:'profitability',label:'Profitability',title:'Profitability ratios',kpis:['grossMargin','opMargin','netMargin','roe'],
       charts:[
         ['compare','Operating and net margin by quarter','period','opMargin','netMargin'],
         ['bar','Annualized return on assets','division','roa'],
         ['matrix','Gross margin by division and year','division','grossMargin','year'],
         ['table','Annualized returns','year','roa','roe']
       ], insight:'A wider gap between operating and net margins calls for a closer look at interest and tax expenses. Returns use annualized income and average quarterly balances.'},
      {id:'efficiency',label:'Efficiency',title:'Asset efficiency',kpis:['assets','turnover','inventoryDays','collectionDays'],
       charts:[
         ['compare','Annualized turnover by year','year','turnover','fixedTurnover'],
         ['bar','Days of inventory','division','inventoryDays'],
         ['matrix','Receivable days by division','division','collectionDays','year'],
         ['line','Asset turnover by quarter','period','turnover']
       ], insight:'Review replenishment where stock stays on hand longest. High receivable days point to a separate question about customer payment terms.'},
      {id:'liquidity',label:'Liquidity',title:'Liquidity and cash',kpis:['current','quick','cashRatio','working'],
       charts:[
         ['compare','Current and quick ratios','period','current','quick'],
         ['bar','Average working capital','division','working'],
         ['line','Cash balance by quarter','period','cash'],
         ['table','Short-term coverage','division','current','quick','cashRatio']
       ], insight:'The gap between the current and quick ratios shows how much short-term coverage depends on inventory. Balances are averaged across selected quarters.'},
      {id:'funding',label:'Capital structure',title:'Leverage and coverage',kpis:['equity','debt','debtEquity','coverage'],
       charts:[
         ['line','Interest coverage by quarter','period','coverage'],
         ['bar','Liabilities as a share of assets','division','debt'],
         ['matrix','Liabilities per pound of equity','division','debtEquity','year'],
         ['column','Average book equity','year','equity']
       ], insight:'Read interest coverage alongside the funding mix to identify where a decline in operating earnings would leave the least room for interest payments.'}
    ]
  });
})();

// Each synthetic collection order belongs to a single queue and carries a single outcome.
(() => {
  const rows = [];
  const queues = [
    ['Field visit',307,63], ['Phone follow-up',616,87],
    ['SMS reminder',412,29], ['Digital payment',365,19]
  ];
  const zones = ['Central','North','East','West','South'];
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  let seed = 580269;
  const random = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
  const pick = n => Math.floor(random() * n);
  for (const [index, [queue, count, overdueCount]] of queues.entries()) {
    for (let j = 0; j < count; j++) {
      const late = j < overdueCount;
      const monthIndex = pick(12);
      const year = random() < 0.46 ? '2024' : '2025';
      const zoneIndex = pick(5);
      const paid = !late && random() < (0.955 - 0.018 * zoneIndex + 0.006 * index);
      const status = paid ? 'Collected' : random() < (late ? 0.58 : 0.25) ? 'Failed' : 'In progress';
      const methodIndex = index === 3 ? 1 + pick(3) : pick(4);
      const method = ['Cash','Wallet','Card','Bank transfer'][methodIndex];
      const device = ['Counter','Mobile','POS','Web'][methodIndex];
      const amount = 10 * (18 + pick(380));
      const fees = paid ? Math.round(amount * [0.016,0.008,0.011,0.004][methodIndex] * 100) / 100 : 0;
      const days = late ? 8 + pick(17) : 1 + pick(7);
      rows.push({
        year,month:months[monthIndex],quarter:'Q'+Math.ceil((monthIndex+1)/3),queue,
        zone:zones[zoneIndex], agent:'Team '+String.fromCharCode(65 + pick(6)),
        status, method, device, age:late ? (days > 14 ? '15+ days' : '8–14 days') : (days <= 3 ? '1–3 days' : '4–7 days'),
        paid:Number(paid), failed:Number(status==='Failed'), active:Number(status==='In progress'),
        late:Number(late), days, amount, received:paid ? amount : 0, fees, pastDue:late ? amount : 0
      });
    }
  }
  register({
    id:'collections', name:'Collection Operations & Cost Analytics', title:'Collection operations', industry:'Payment operations', mark:'COCA',
    question:'Which collection queue needs the next follow-up?',
    story:'I used Power BI and DAX to connect collection outcomes, agent productivity and payment fees. This demo tracks individual orders across zones, collection queues and payment methods.',
    rows,
    dimensions:{year:'Year',quarter:'Quarter',month:'Month',zone:'Zone',queue:'Collection queue',agent:'Agent team',method:'Payment method',device:'Device',status:'Action status',age:'Elapsed time'},
    order:{age:['1–3 days','4–7 days','8–14 days','15+ days'],status:['Collected','In progress','Failed']},
    metrics:{
      orders:['Orders','int',r=>r.length,'Assigned collection orders'],
      paid:['Successful orders','int',r=>sum(r,'paid'),'Orders with payment received'],
      success:['Success rate','pct',r=>ratio(sum(r,'paid'),r.length),'Successful / assigned orders'],
      failed:['Failed actions','int',r=>sum(r,'failed'),'Orders needing another action'],
      active:['In progress','int',r=>sum(r,'active'),'Open actions in progress'],
      days:['Elapsed time','days',r=>mean(r,'days'),'Average days since assignment'],
      late:['Overdue orders','int',r=>sum(r,'late'),'Unpaid after seven days'],
      rate:['Overdue share','pct',r=>ratio(sum(r,'late'),r.length),'Overdue / assigned orders'],
      amount:['Assigned value','egp',r=>sum(r,'amount'),'Original collection amount'],
      received:['Collected value','egp',r=>sum(r,'received'),'Gross receipts before fees'],
      pastDue:['Overdue value','egp',r=>sum(r,'pastDue'),'Outstanding past the due date'],
      cost:['Payment fees','egp',r=>sum(r,'fees'),'Fees on collected payments'],
      feeRate:['Effective fee rate','pct',r=>ratio(sum(r,'fees'),sum(r,'received')),'Fees / gross receipts'],
      net:['Net receipts','egp',r=>sum(r,'received')-sum(r,'fees'),'Collected value less fees'],
      productivity:['Orders per team','dec',r=>ratio(sum(r,'paid'),unique(r,'agent')),'Successful orders / active teams']
    },
    pages:[
      {id:'dashboard',label:'Dashboard',title:'Collection performance',kpis:['orders','success','received','late'],
       charts:[
         ['stack','Order outcomes by quarter','period','orders','status'],
         ['bar','Success rate by zone','zone','success'],
         ['line','Payment fees over time','period','cost'],
         ['donut','Assigned orders by queue','queue','orders']
       ],insight:'Use the success rate to compare zones, then inspect how much of each queue has passed the seven-day collection window.'},
      {id:'actions',label:'Order outcomes',title:'Action status and timing',kpis:['paid','failed','active','days'],
       charts:[
         ['stack','Order outcomes by queue','queue','orders','status'],
         ['bar','Average elapsed days','queue','days'],
         ['matrix','Orders by zone and status','zone','orders','status'],
         ['donut','Time since assignment','age','orders']
       ],insight:'A failed action can still require follow-up. Elapsed days run to payment for collected orders and to the observation date for open orders.'},
      {id:'zones',label:'Team productivity',title:'Team and zone performance',kpis:['orders','productivity','success','rate'],
       charts:[
         ['compare','Assigned and successful orders','agent','orders','paid'],
         ['bar','Collected value by zone','zone','received'],
         ['matrix','Team success rates by zone','zone','success','agent'],
         ['table','Zone workload','zone','orders','paid','late']
       ],insight:'Compare successful orders with assigned workload before moving teams. A large zone can collect more money even when its success rate is lower.'},
      {id:'payment-cost',label:'Payment costs',title:'Payment method economics',kpis:['received','cost','feeRate','net'],
       charts:[
         ['stack','Payment fees by quarter','period','cost','method'],
         ['bar','Effective fee rate by method','method','feeRate'],
         ['donut','Collection value by device','device','received'],
         ['table','Gross and net receipts','method','received','cost','net']
       ],insight:'The highest fee bill may simply reflect payment volume. Compare fees per pound collected before testing a different payment mix.'},
      {id:'backlog',label:'Backlog planner',title:'Overdue collection queues',kpis:['late','rate','pastDue','orders'],
       charts:[
         ['column','Overdue orders by queue','queue','late'],
         ['scenario','Backlog clearance time','queue','late',{label:'Daily capacity',min:1,max:50,initial:12,step:1,unit:' cases',result:'Time to clear',format:'days',calc:(r,n)=>Math.ceil(sum(r,'late')/n),note:'Assumes no new overdue orders and a constant daily completion rate.'}],
         ['matrix','Overdue share by zone and queue','zone','rate','queue'],
         ['bar','Outstanding amount by queue','queue','pastDue']
       ],insight:'Use the backlog count to size the next shift. A high overdue share in a smaller queue can indicate a separate process issue.'}
    ]
  });
})();

// Synthetic held-out score bands. Every record is counted once at every threshold.
(() => {
  const rows = [];
  const bands = [
    ['Under 30%',0,30,18,1227], ['30–44%',30,45,22,408],
    ['45–59%',45,60,43,172], ['60–74%',60,75,62,110], ['75%+',75,100,127,28]
  ];
  let seed = 381492;
  const random = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
  const pick = n => Math.floor(random() * n);
  for (const [band,low,high,defaults,nonDefaults] of bands) {
    for (let j = 0; j < defaults + nonDefaults; j++) {
      const score = low + pick(high-low);
      const actual = Number(j < defaults);
      const flagged = Number(score >= 45);
      const result = actual ? (flagged ? 'Detected' : 'Missed') : (flagged ? 'False alert' : 'Correct negative');
      rows.push({
        year:random() < 0.51 ? '2024' : '2025',quarter:'Q'+(1+pick(4)),
        term:['12 months','24 months','36 months','48 months'][pick(4)],
        product:['Installment','Revolving','Vehicle finance'][pick(3)],
        band,score,actual,flagged,result,outcome:actual ? 'Default' : 'No default',
        detected:actual*flagged, missed:actual*(1-flagged),
        falseAlert:(1-actual)*flagged, correctNegative:(1-actual)*(1-flagged)
      });
    }
  }
  const detectedAt = (r,cutoff) => r.filter(d=>d.actual && d.score>=cutoff).length;
  const falseAt = (r,cutoff) => r.filter(d=>!d.actual && d.score>=cutoff).length;
  const recallAt = (r,cutoff) => ratio(detectedAt(r,cutoff),sum(r,'actual'));
  register({
    id:'arib', name:'ARIB via DEBI', title:'Credit risk evaluation', industry:'Credit analytics', mark:'AR',
    question:'How does a stricter cutoff change the errors a model makes?',
    story:'I prepared Excel extracts in Python, removed a potential source of target leakage and compared classifiers using scaled features and PCA. I tuned LightGBM in the original project. These examples use a separate synthetic evaluation cohort.',
    rows, dimensions:{year:'Year',quarter:'Quarter',product:'Credit product',term:'Loan term',band:'Model score'},
    order:{band:bands.map(b=>b[0]),term:['12 months','24 months','36 months','48 months']},
    metrics:{
      records:['Evaluation records','int',r=>r.length,'Distinct synthetic cases'],
      defaults:['Observed defaults','int',r=>sum(r,'actual'),'Positive outcome in the sample'],
      prevalence:['Default rate','pct',r=>ratio(sum(r,'actual'),r.length),'Observed defaults / records'],
      score:['Mean score','pct',r=>mean(r,'score')/100,'Average synthetic model score'],
      flagged:['Flagged cases','int',r=>sum(r,'flagged'),'Score at or above 45%'],
      detected:['Detected defaults','int',r=>sum(r,'detected'),'True positives at 45%'],
      missed:['Missed defaults','int',r=>sum(r,'missed'),'False negatives at 45%'],
      falseAlert:['False alerts','int',r=>sum(r,'falseAlert'),'False positives at 45%'],
      correctNegative:['Correct negatives','int',r=>sum(r,'correctNegative'),'True negatives at 45%'],
      precision:['Precision','pct',r=>ratio(sum(r,'detected'),sum(r,'flagged')),'Detected / flagged at 45%'],
      recall:['Recall','pct',r=>recallAt(r,45),'Detected / actual defaults at 45%'],
      accuracy:['Accuracy','pct',r=>ratio(sum(r,'detected')+sum(r,'correctNegative'),r.length),'Correct classifications at 45%'],
      lower:['Recall at 30%','pct',r=>recallAt(r,30),'Lower score threshold'],
      higher:['Recall at 60%','pct',r=>recallAt(r,60),'Higher score threshold'],
      highAlerts:['False alerts at 60%','int',r=>falseAt(r,60),'Non-defaults flagged at 60%'],
      highMissed:['Missed at 60%','int',r=>sum(r,'actual')-detectedAt(r,60),'Undetected defaults at 60%'],
      highDetected:['Detected at 60%','int',r=>detectedAt(r,60),'True positives at 60%'],
      highPrecision:['Precision at 60%','pct',r=>ratio(detectedAt(r,60),detectedAt(r,60)+falseAt(r,60)),'Detected / flagged at 60%']
    },
    pages:[
      {id:'dashboard',label:'Dashboard',title:'Credit risk evaluation',kpis:['records','defaults','recall','precision'],
       charts:[
         ['stack','Model scores by credit product','band','records','product'],
         ['bar','Observed default rate','term','prevalence'],
         ['compare','Precision and recall at 45%','period','precision','recall'],
         ['donut','Observed defaults by product','product','defaults']
       ],insight:'Read the number of defaults alongside the flag count. Precision describes how often a flag was correct, while recall describes the proportion of defaults detected.'},
      {id:'score-bands',label:'Score bands',title:'Scores and observed outcomes',kpis:['records','prevalence','score','flagged'],
       charts:[
         ['compare','Mean score and observed default rate','band','score','prevalence'],
         ['table','Score distribution','band','records','defaults','prevalence'],
         ['matrix','Default rate by term and product','term','prevalence','product'],
         ['bar','Flagged cases by product','product','flagged']
       ],insight:'Compare each band’s mean score with its observed default rate. A persistent gap would justify checking calibration on a separate sample.'},
      {id:'errors',label:'Classification errors',title:'Detection errors at 45%',kpis:['detected','missed','falseAlert','correctNegative'],
       charts:[
         ['compare','False alerts and missed defaults','period','falseAlert','missed'],
         ['bar','Missed defaults by product','product','missed'],
         ['matrix','False alerts by product and term','product','falseAlert','term'],
         ['table','Classification quality','term','precision','recall','accuracy']
       ],insight:'False alerts increase review volume. Missed defaults expose a different cost. Check group sizes before interpreting a rate from a small sample.'},
      {id:'cutoffs',label:'Cutoff comparison',title:'Cutoff sensitivity',kpis:['lower','recall','higher','highPrecision'],
       charts:[
         ['compare','Recall at 30% and 60%','product','lower','higher'],
         ['scenario','Test a score cutoff','band','defaults',{label:'Score cutoff',min:10,max:90,initial:45,step:5,unit:'%',result:'Defaults detected',format:'int',calc:(r,n)=>detectedAt(r,n),note:'The slider changes this scenario only. Fixed comparisons use the same evaluation cases at each stated cutoff.'}],
         ['compare','False alerts at 45% and 60%','term','falseAlert','highAlerts'],
         ['table','Outcomes at 60%','product','highDetected','highMissed','highAlerts']
       ],insight:'Increasing the cutoff can reduce false alerts while missing more defaults. Compare both counts on the same labeled sample before assessing a threshold.'}
    ]
  });
})();
