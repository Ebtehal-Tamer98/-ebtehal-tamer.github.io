(() => {
  // Generate monthly orders for a fictional retailer. The first year supplies
  // a prior-year benchmark for every visible product, segment and region.
  const rows = [];
  const lines = [
    ['Headphones', 67, 82, 1.09],
    ['Keyboards', 54, 61, 1.04],
    ['Monitors', 22, 226, 1.16],
    ['Cables', 113, 14, .94],
    ['Webcams', 35, 48, 1.02],
    ['Speakers', 38, 94, .98]
  ];
  const regions = [['North', 1.08], ['South', .74], ['East', 1.29], ['West', .91]];
  const segments = [['Consumer', 1, 1.08], ['Small business', .43, 2.4], ['Enterprise', .14, 6.2]];
  const season = [.82, .78, .96, .89, .93, .88, .81, 1.04, 1.13, 1.05, 1.46, 1.27];
  let seed = 47231;
  const sample = () => (seed = seed * 48271 % 2147483647) / 2147483647;

  lines.forEach(([product, base, price, growth], i) => {
    regions.forEach(([region, market], j) => {
      segments.forEach(([segment, frequency, basket], k) => {
        const previous = [];
        const affinity = .8 + sample() * .42;
        for (let t = 0; t < 36; t++) {
          const yearIndex = Math.floor(t / 12);
          const m = t % 12;
          const trend = growth + (j - 1.5) * .02 + (k === 1 ? .04 : 0);
          const demand = base * market * frequency * affinity * season[m] * trend ** yearIndex;
          const orders = Math.max(1, Math.round(demand * (.8 + sample() * .4)));
          const units = Math.max(orders, Math.round(orders * basket * (.9 + sample() * .22)));
          const promotion = m === 10 || (m + i) % 8 === 0 ? .89 : 1;
          const sales = Math.round(units * price * promotion * (1 - .055 * k) * (1 + .018 * yearIndex));
          if (yearIndex > 0) {
            const forecast = previous[m];
            rows.push({
              year: String(2020 + yearIndex), quarter: 'Q' + (1 + Math.floor(m / 3)),
              month: monthsByName[m], product, region, segment, orders, units, sales,
              forecast, gap: sales - forecast, error: Math.abs(sales - forecast)
            });
          }
          previous[m] = sales;
        }
      });
    });
  });
  register({
    id: 'meriskill', name: 'MeriSKILL Sales & Customer Analytics', title: 'Revenue and forecasting',
    industry: 'Retail analytics', mark: 'MS',
    question: 'When sales rise, are customers placing more orders or spending more each time?',
    story: 'In September and October 2023, I used SQL and Python to study sales by customer segment, product and region. I built Tableau views and forecast summaries to show where revenue was growing. This interactive example uses simulated electronics sales and a simple forecast based on the same month a year earlier.',
    rows,
    dimensions: {year: 'Year', quarter: 'Quarter', month: 'Month', segment: 'Customer segment', product: 'Product line', region: 'Region'},
    metrics: {
      sales: ['Revenue', 'usd', r => sum(r, 'sales'), 'Sales after discounts'],
      orders: ['Orders', 'int', r => sum(r, 'orders'), 'Completed purchases'],
      units: ['Units sold', 'int', r => sum(r, 'units'), 'Items across all orders'],
      basket: ['Average order value', 'usd', r => ratio(sum(r, 'sales'), sum(r, 'orders')), 'Revenue divided by orders'],
      size: ['Items per order', 'fixed2', r => ratio(sum(r, 'units'), sum(r, 'orders')), 'Units divided by orders'],
      forecast: ['Forecast revenue', 'usd', r => sum(r, 'forecast'), 'Same month in the prior year'],
      gap: ['Revenue gap', 'usd', r => sum(r, 'gap'), 'Revenue less forecast'],
      error: ['Weighted error', 'pct', r => ratio(sum(r, 'error'), sum(r, 'sales')), 'Absolute errors divided by revenue']
    },
    pages: [
      {
        id: 'dashboard', label: 'Dashboard', title: 'What drives revenue?', kpis: ['sales', 'orders', 'basket', 'units'],
        charts: [
          ['stack', 'Quarterly revenue by customer segment', 'period', 'sales', 'segment'],
          ['bar', 'Revenue by product line', 'product', 'sales'],
          ['line', 'Average order value by quarter', 'period', 'basket'],
          ['donut', 'Share of orders by region', 'region', 'orders']
        ],
        insight: 'Select a product and compare two quarters. If sales climb while average order value falls, the extra revenue came from more orders.'
      },
      {
        id: 'customers', label: 'Customer segments', title: 'Who buys what?', kpis: ['orders', 'basket', 'size', 'sales'],
        charts: [
          ['stack', 'Orders by region and customer segment', 'region', 'orders', 'segment'],
          ['bar', 'Average order value by segment', 'segment', 'basket'],
          ['matrix', 'Revenue by product and region', 'product', 'sales', 'region'],
          ['table', 'Purchase patterns by segment', 'segment', 'orders', 'units', 'size', 'basket']
        ],
        insight: 'Pick a region and compare items per order with order value. A segment may spend more because it buys in bulk or because it chooses higher-priced products.'
      },
      {
        id: 'forecast', label: 'Forecast review', title: 'How close was the forecast?', kpis: ['sales', 'forecast', 'gap', 'error'],
        charts: [
          ['compare', 'Revenue and forecast by quarter', 'period', 'sales', 'forecast'],
          ['bar', 'Weighted forecast error by product', 'product', 'error'],
          ['table', 'Forecast gaps by region', 'region', 'forecast', 'sales', 'gap', 'error'],
          ['scenario', 'Test a growth assumption', 'product', 'forecast', {
            label: 'Growth over prior year', min: -20, max: 30, initial: 5, step: 1, unit: '%',
            result: 'Adjusted forecast', format: 'usd', calc: (r, v) => sum(r, 'forecast') * (1 + v / 100),
            note: 'Adjust the prior-year baseline for the selected months. Compare the result with revenue above to see whether the assumption improves the forecast.'
          }]
        ],
        insight: 'The forecast repeats sales from the same month a year earlier. Weighted error adds up absolute misses for each product, segment, region and month so that overestimates and underestimates cannot cancel out.'
      }
    ]
  });
})();

(() => {
  // Six sample months of ad delivery. Each stage is a subset of the previous
  // stage, and rates are calculated after aggregation for every filter.
  const rows = [];
  const months = ['Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May'];
  const platforms = [['Facebook', 1.12, 47, .014, .043], ['Google Ads', .92, 136, .037, .082]];
  const themes = [['Course fees', 1.05, 1.18], ['Career paths', 1.24, .84], ['Class times', .87, 1.12], ['Curriculum', .94, .95]];
  const audiences = [['Students', 1.19, .86], ['Graduates', 1.02, 1.08], ['Professionals', .81, 1.14]];
  let seed = 84917;
  const sample = () => (seed = seed * 48271 % 2147483647) / 2147483647;

  months.forEach((month, m) => {
    const budget = [367, 481, 532, 455, 404, 583][m];
    platforms.forEach(([platform, weight, cpm, ctr, conversion], p) => {
      themes.forEach(([theme, appeal, intent], i) => {
        audiences.forEach(([audience, clicksFactor, enquiryFactor], j) => {
          ['Mobile', 'Desktop'].forEach((device, d) => {
            const mobileShare = p === 0 ? .76 : .57;
            const share = d === 0 ? mobileShare : 1 - mobileShare;
            const spend = Math.round(budget * weight * share * (1.23 - j * .18) * (.82 + sample() * .36));
            const cost = cpm * (1 + j * .12) * (d === 0 ? .95 : 1.12) * (.84 + sample() * .32);
            const impressions = Math.round(1000 * spend / cost);
            const fit = (i + j) % 3 === p ? 1.22 : .94;
            const clicks = Math.round(impressions * ctr * appeal * clicksFactor * fit * (.81 + sample() * .38));
            const visits = Math.round(clicks * ((d === 0 ? .76 : .88) + sample() * .1));
            const enquiries = Math.round(visits * conversion * intent * enquiryFactor * (d === 0 ? .85 : 1.19) * (.69 + sample() * .62));
            rows.push({
              year: m === 0 ? '2020' : '2021', month, platform, theme, audience, device,
              spend, impressions, clicks, visits, enquiries
            });
          });
        });
      });
    });
  });
  register({
    id: 'campaigns', name: 'Facebook & Google Ads', title: 'Campaign performance',
    industry: 'Digital marketing', mark: 'Ads',
    question: 'Which ads get attention, and which turn that attention into enquiries?',
    story: 'From December 2020 to May 2021, I tested Facebook and Google Ads in an educational project. I compared exposure and engagement to evaluate how well each platform worked. This interactive example follows a simulated course campaign from the first impression to an enquiry. All budgets and results are fictional.',
    rows,
    dimensions: {year: 'Year', month: 'Month', platform: 'Platform', theme: 'Ad topic', audience: 'Audience', device: 'Device'},
    order: {month: months},
    metrics: {
      spend: ['Ad spend', 'egp', r => sum(r, 'spend'), 'Media budget used'],
      impressions: ['Impressions', 'int', r => sum(r, 'impressions'), 'Ad displays, including repeats'],
      cpm: ['Cost per 1,000 views', 'egp', r => ratio(sum(r, 'spend') * 1000, sum(r, 'impressions')), 'Spend per 1,000 impressions'],
      clicks: ['Link clicks', 'int', r => sum(r, 'clicks'), 'Clicks through to course details'],
      ctr: ['Click-through rate', 'pct', r => ratio(sum(r, 'clicks'), sum(r, 'impressions')), 'Clicks divided by impressions'],
      visits: ['Page visits', 'int', r => sum(r, 'visits'), 'Clicks that loaded the page'],
      arrival: ['Arrival rate', 'pct', r => ratio(sum(r, 'visits'), sum(r, 'clicks')), 'Page visits divided by clicks'],
      enquiries: ['Enquiries', 'int', r => sum(r, 'enquiries'), 'Submitted interest forms'],
      conversion: ['Enquiry rate', 'pct', r => ratio(sum(r, 'enquiries'), sum(r, 'visits')), 'Forms divided by page visits'],
      cost: ['Cost per enquiry', 'egp', r => sum(r, 'enquiries') ? sum(r, 'spend') / sum(r, 'enquiries') : NaN, 'Spend divided by enquiries']
    },
    pages: [
      {
        id: 'dashboard', label: 'Dashboard', title: 'Campaign exposure', kpis: ['impressions', 'spend', 'cpm', 'clicks'],
        charts: [
          ['stack', 'Monthly impressions by platform', 'month', 'impressions', 'platform'],
          ['bar', 'Impressions by ad topic', 'theme', 'impressions'],
          ['donut', 'Ad spend by audience', 'audience', 'spend'],
          ['table', 'Exposure by platform', 'platform', 'spend', 'impressions', 'cpm', 'ctr']
        ],
        insight: 'Impressions count every ad display, including repeat views. Use them to compare exposure, then check how often people clicked before deciding which topics to promote.'
      },
      {
        id: 'engagement', label: 'Engagement', title: 'From clicks to visits', kpis: ['clicks', 'ctr', 'visits', 'arrival'],
        charts: [
          ['compare', 'Link clicks and page visits by month', 'month', 'clicks', 'visits'],
          ['bar', 'Click-through rate by audience', 'audience', 'ctr'],
          ['matrix', 'Click-through rate by topic and platform', 'theme', 'ctr', 'platform'],
          ['table', 'Landing page visits by device', 'device', 'clicks', 'visits', 'arrival']
        ],
        insight: 'Select an audience and compare devices. If many clicks fail to become page visits, check loading times and tracking before changing the ad copy.'
      },
      {
        id: 'effectiveness', label: 'Effectiveness', title: 'The cost of an enquiry', kpis: ['enquiries', 'conversion', 'cost', 'spend'],
        charts: [
          ['stack', 'Monthly enquiries by platform', 'month', 'enquiries', 'platform'],
          ['bar', 'Enquiry rate by ad topic', 'theme', 'conversion'],
          ['line', 'Enquiry rate by month', 'month', 'conversion'],
          ['table', 'Budget efficiency by platform', 'platform', 'spend', 'enquiries', 'conversion', 'cost']
        ],
        insight: 'Compare cost per enquiry with the number of forms submitted. A low cost can be promising, but a small number of enquiries makes the result less reliable.'
      }
    ]
  });
})();
