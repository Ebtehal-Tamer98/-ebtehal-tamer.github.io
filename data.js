'use strict';

const reports = new Map();
const sum = (rows, key) => rows.reduce((total, row) => total + row[key], 0);
const ratio = (numerator, denominator) => denominator ? numerator / denominator : 0;
const mean = (rows, key) => ratio(sum(rows, key), rows.length);
const unique = (rows, key) => new Set(rows.map(row => row[key])).size;
const monthsByName = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const collator = new Intl.Collator('en', {numeric: true});
const projectSets = {
  'Operations': ['golden-tex', 'clearance', 'airline', 'triage'],
  'Retail & marketing': ['hyperone', 'carrefour', 'adidas', 'sales', 'meriskill', 'campaigns'],
  'People & education': ['attrition', 'student-data', 'admissions', 'buc', 'deci'],
  'Finance & risk': ['collections', 'finance', 'arib']
};

function register(report) {
  const keys = Object.keys(report.dimensions);
  if (keys.includes('quarter')) {
    for (const row of report.rows) row.period = row.year + ' ' + row.quarter;
    keys.push('period');
  }
  report.options = {};
  for (const key of keys) {
    const values = [...new Set(report.rows.map(row => String(row[key])))];
    const order = report.order?.[key];
    if (order) values.sort((a,b) => order.indexOf(a) - order.indexOf(b));
    else if (['year','quarter','period'].includes(key)) values.sort(collator.compare);
    else if (key === 'month') {
      values.sort((a,b) => monthsByName.indexOf(a.slice(0,3)) - monthsByName.indexOf(b.slice(0,3)));
    }
    report.options[key] = values;
  }
  reports.set(report.id,report);
}

const number = new Intl.NumberFormat('en-US', {maximumFractionDigits:0});
const shortNumber = new Intl.NumberFormat('en-US', {notation:'compact',maximumFractionDigits:2});
function format(value, type, compact = false) {
  if (!Number.isFinite(value)) return '—';
  const quantity = compact && Math.abs(value) >= 10000 ? shortNumber.format(value) : number.format(value);
  switch (type) {
    case 'pct': return (value * 100).toFixed(1) + '%';
    case 'days': return value.toFixed(1) + ' days';
    case 'hours': return value.toFixed(1) + ' h';
    case 'dec': return value.toFixed(1);
    case 'fixed2': return value.toFixed(2);
    case 'usd': return '$' + quantity;
    case 'egp': return 'EGP ' + quantity;
    case 'x': return value.toFixed(2) + '×';
    default: return quantity;
  }
}
function partition(rows,key) {
  const groups = new Map();
  for (const row of rows) {
    const name = String(row[key]);
    if (!groups.has(name)) groups.set(name,[]);
    groups.get(name).push(row);
  }
  return groups;
}
function breakdown(report,rows,dimension) {
  const groups = partition(rows,dimension);
  return report.options[dimension].filter(v => groups.has(v)).map(name=>({name,rows:groups.get(name)}));
}
const escapeHtml = text => String(text).replaceAll('&','&amp;').replaceAll('<','&lt;')
  .replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const labelFor = (report,key) => key === 'period' ? 'Period' : report.dimensions[key];
const $ = id => document.getElementById(id);
const iconPaths={
  grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  donut:'M12 3v9l8 5 M10 3a9 9 0 1 0 11 11',
  line:'M3 18l5-7 5 3 7-9 M16 5h4v4',
  stack:'M4 20V9h4v11z M10 20V4h4v16z M16 20v-8h4v8z',
  map:'M3 5l6-2 6 3 6-2v15l-6 2-6-3-6 2z M9 3v15 M15 6v15',
  bar:'M3 5h17v3H3z M3 11h12v3H3z M3 17h7v3H3z',
  matrix:'M3 18l5-9 5 3 7-7v14H3z M4 17l7-2 4 1 5-4',
  scenario:'M3 19V5 M3 19h18 M5 15l5-5 4 2 M14 12l3-4 M19 6l2-2',
  table:'M3 4h18v16H3z M3 10h18 M3 15h18 M9 4v16',
  filter:'M3 6h18 M6 12h12 M9 18h6'
};
function icon(key) {
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${iconPaths[key] || iconPaths.stack}"/></svg>`;
}
