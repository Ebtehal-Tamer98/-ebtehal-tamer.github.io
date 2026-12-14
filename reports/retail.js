(() => {
  // Allocate integer totals proportionally and retain the exact demo totals after rounding.
  function allocate(rows, key, total, weight) {
    const denominator = rows.reduce((sum, row) => sum + weight(row), 0);
    let accumulated = 0;
    let assigned = 0;
    rows.forEach((row, i) => {
      accumulated += weight(row);
      const target = i === rows.length - 1 ? total : Math.round(total * accumulated / denominator);
      row[key] = target - assigned;
      assigned = target;
    });
  }
  const retail = [];
  const branches = [
    ['Branch A', 984367, 132091, 3062],
    ['Branch B', 1120352, 98147, 4682],
    ['Branch C', 698214, 81203, 2313],
    ['Branch D', 521103, 84563, 1496]
  ];
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const assortment = ['Olive oil','Coffee','Rice','Detergent','Pasta','Tea'];
  const retailCustomers = ['Members','Walk-ins','Wholesale'];
  branches.forEach(([branch, sales, profit, tx], b) => {
    const parts = [];
    for (let m = 0; m < 24; m++) {
      assortment.forEach((item, j) => {
        retailCustomers.forEach((customer, c) => {
          const discount = (m + j * 2 + c * 3 + b) % 4;
          const demand = [1.18, 1.16, 1.39, .81, 1.02, .74][j] *
            [1.61, 1.03, .55][c] * [.88, .94, 1.2, 1.05, 1.03, .91, 1.09, 1.04, .98, 1.06, 1.3, 1.24][m % 12] *
            (m < 12 ? .9 : 1.1) * (1 + discount * .15) * (1 + ((m + 5 * j + c + b * 3) % 7) * .07);
          parts.push({
            year: String(2024 + Math.floor(m / 12)), quarter: 'Q' + (1 + Math.floor((m % 12) / 3)),
            month: months[m % 12], branch, item, customer, discount: (discount * 5) + '%',
            demand, rate: discount * .05, itemPrice: [1.29, 1.11, .74, 1.24, .62, .85][j],
            basket: [1.12, .92, 1.86][c], profitability: [1.06, 1.28, .84, .98, .93, .95][j]
          });
        });
      });
    }
    allocate(parts, 'transactions', tx, r => r.demand);
    allocate(parts, 'sales', sales, r => r.transactions * r.itemPrice * r.basket * (1 - r.rate));
    allocate(parts, 'profit', profit, r => r.sales * (r.profitability - r.rate * 3.3));
    for (const r of parts) {
      if (!r.transactions) continue;
      r.savings = Math.round(r.sales * r.rate / (1 - r.rate));
      r.list = r.sales + r.savings;
      r.units = Math.round(r.transactions * r.basket * (1.9 + 1 / r.itemPrice));
      retail.push(r);
    }
  });
  register({
    id: 'hyperone', name: 'HyperOne', title: 'Retail performance', industry: 'Retail profitability', mark: 'H1',
    question: 'Which branches turn sales into profit?',
    story: 'I built a Power BI retail report to compare branch turnover, transaction volume and net profit. I then looked at customer mix and discount depth to explain why the busiest branch could retain less from each sale.',
    rows: retail,
    dimensions: { year: 'Year', quarter: 'Quarter', month: 'Month', branch: 'Branch', item: 'Item', customer: 'Customer type', discount: 'Discount' },
    order: {discount: ['0%', '5%', '10%', '15%']},
    metrics: {
      sales: ['Net sales', 'egp', r => sum(r, 'sales'), 'After customer discounts'],
      profit: ['Net profit', 'egp', r => sum(r, 'profit'), 'Sales less all costs'],
      revenueShare: ['Net margin', 'pct', r => ratio(sum(r, 'profit'), sum(r, 'sales')), 'Net profit divided by sales'],
      transactions: ['Transactions', 'int', r => sum(r, 'transactions'), 'Completed purchases'],
      units: ['Items sold', 'int', r => sum(r, 'units'), 'Total quantity purchased'],
      basket: ['Average transaction', 'egp', r => ratio(sum(r, 'sales'), sum(r, 'transactions')), 'Net sales per transaction'],
      profitPerTicket: ['Profit per purchase', 'egp', r => ratio(sum(r, 'profit'), sum(r, 'transactions')), 'Net profit per transaction'],
      savings: ['Discount value', 'egp', r => sum(r, 'savings'), 'Total customer savings'],
      discountRate: ['Discount rate', 'pct', r => ratio(sum(r, 'savings'), sum(r, 'list')), 'Savings divided by list value'],
      itemCount: ['Items per purchase', 'dec', r => ratio(sum(r, 'units'), sum(r, 'transactions')), 'Units per transaction']
    },
    pages: [
      {
        id: 'dashboard', label: 'Dashboard', title: 'Retail performance', kpis: ['sales', 'profit', 'transactions', 'basket'],
        charts: [
          ['stack', 'Net profit by quarter', 'period', 'profit', 'branch'],
          ['bar', 'Profit by item', 'item', 'profit'],
          ['matrix', 'Transaction volume by month and branch', 'month', 'transactions', 'branch'],
          ['donut', 'Profit by customer type', 'customer', 'profit']
        ],
        insight: 'Start with the largest contributor to net profit. Check its margin and average transaction value before committing more shelf space.'
      },
      {
        id: 'branches', label: 'Branches', title: 'Branch economics', kpis: ['profit', 'revenueShare', 'sales', 'profitPerTicket'],
        charts: [
          ['table', 'Sales and profit by branch', 'branch', 'sales', 'profit', 'revenueShare'],
          ['bar', 'Transactions by branch', 'branch', 'transactions'],
          ['matrix', 'Margin by branch and customer type', 'branch', 'revenueShare', 'customer'],
          ['line', 'Profit per purchase', 'period', 'profitPerTicket']
        ],
        insight: 'A branch can lead in transactions and still earn less from each purchase. Compare similar customer groups before changing its pricing.'
      },
      {
        id: 'items', label: 'Product mix', title: 'Item profitability', kpis: ['units', 'profit', 'revenueShare', 'itemCount'],
        charts: [
          ['stack', 'Items sold by quarter', 'period', 'units', 'item'],
          ['bar', 'Net margin by item', 'item', 'revenueShare'],
          ['table', 'Item economics', 'item', 'units', 'sales', 'profit'],
          ['donut', 'Profit by branch', 'branch', 'profit']
        ],
        insight: 'Use unit volume to plan replenishment and profit contribution to review shelf allocation. They can lead to different priorities.'
      },
      {
        id: 'discounts', label: 'Discounts', title: 'Promotion economics', kpis: ['discountRate', 'savings', 'profit', 'revenueShare'],
        charts: [
          ['matrix', 'Net margin by item and discount', 'item', 'revenueShare', 'discount'],
          ['bar', 'Profit by discount band', 'discount', 'profit'],
          ['table', 'Purchase economics by discount', 'discount', 'transactions', 'basket', 'profitPerTicket'],
          ['line', 'Total discount value over time', 'period', 'savings']
        ],
        insight: 'Compare the same item across discount bands. Test whether extra purchase volume is enough to offset the lower profit per purchase.'
      },
      {
        id: 'customers', label: 'Customers', title: 'Customer baskets', kpis: ['basket', 'itemCount', 'profitPerTicket', 'transactions'],
        charts: [
          ['stack', 'Purchases by quarter', 'period', 'transactions', 'customer'],
          ['donut', 'Sales by customer type', 'customer', 'sales'],
          ['table', 'Basket comparison', 'customer', 'basket', 'itemCount', 'profitPerTicket'],
          ['bar', 'Items per purchase by branch', 'branch', 'itemCount']
        ],
        insight: 'Separate a larger basket from a more profitable one. Check the discount and item mix before extending a member offer.'
      }
    ]
  });
})();

(() => {
  const rows = [];
  const categories = [
    ['Electronics', 18650, 20888, ['Laptops', 'Phones', 'Tablets'], [729, 478, 295]],
    ['Home', 14900, 16092, ['Kitchen', 'Lighting', 'Storage'], [82, 53, 29]],
    ['Office', 10300, 11021, ['Printers', 'Stationery', 'Furniture'], [142, 20, 196]],
    ['Accessories', 10880, 11424, ['Cables', 'Headsets', 'Cases'], [18, 46, 21]]
  ];
  const cities = ['Cairo', 'Alexandria', 'Giza', 'Mansoura', 'Tanta'];
  // Distribute the portfolio's order and plan totals across independent dimensions.
  categories.forEach(([category, units, planned, subcategories, prices], c) => {
    const cells = [];
    for (let year = 2023; year <= 2025; year++) {
      for (let q = 1; q <= 4; q++) {
        cities.forEach((city, i) => subcategories.forEach((sub, j) => {
          const weight = [1.51, 1.28, 1.09, .95, .6][i] * [.91, .88, 1.03, 1.26][q-1] *
            [1.13, 1.02, .86][j] * (.84 + (year - 2023) * (.09 + (3 - c) * .02)) *
            (1 + ((year + q * 3 + i * 7 + j * 4 + c) % 11) * .03);
          cells.push({ year: String(year), quarter: 'Q' + q, city, category, sub, i, j, q, weight });
        }));
      }
    }
    const weights = cells.reduce((sum, x) => sum + x.weight, 0);
    let cumulative = 0;
    let priorUnits = 0;
    let priorPlan = 0;
    for (const cell of cells) {
      cumulative += cell.weight;
      const total = Math.round(units * cumulative / weights);
      const target = Math.round(total * planned / units);
      const qty = total - priorUnits;
      const sales = Math.round(qty * prices[cell.j] * (1.04 - cell.q * .021));
      const gross = Math.round(sales * ([.173, .307, .254, .351][c] + cell.j * .015));
      const profit = gross - Math.round(sales * (.074 + .005 * cell.i + cell.q * .002));
      rows.push({ ...cell, units: qty, planned: target - priorPlan, extra: target - priorPlan - qty, sales, gross, profit });
      priorUnits = total;
      priorPlan = target;
    }
  });
  register({
    id: 'carrefour', name: 'Carrefour', title: 'E-commerce demand', industry: 'Retail forecasting', mark: 'C',
    question: 'How much extra stock would we need if demand rose?',
    story: 'I used Power BI to compare online orders and profit by city and product line, then developed projections for sales, profit and quantity. This example shows how category demand feeds a replenishment plan.',
    rows,
    dimensions: {year: 'Year', quarter: 'Quarter', category: 'Category', sub: 'Subcategory', city: 'City'},
    metrics: {
      sales: ['Sales', 'usd', r => sum(r, 'sales'), 'Online merchandise value'],
      units: ['Units ordered', 'int', r => sum(r, 'units'), 'Baseline quantity'],
      gross: ['Gross profit', 'usd', r => sum(r, 'gross'), 'Sales less product costs'],
      profit: ['Net profit', 'usd', r => sum(r, 'profit'), 'After operating costs'],
      margin: ['Net margin', 'pct', r => ratio(sum(r, 'profit'), sum(r, 'sales')), 'Net profit divided by sales'],
      unitProfit: ['Profit per unit', 'usd', r => ratio(sum(r, 'profit'), sum(r, 'units')), 'Net profit per ordered unit'],
      plan: ['Planned units', 'int', r => sum(r, 'planned'), 'Base replenishment plan'],
      extra: ['Additional units', 'int', r => sum(r, 'extra'), 'Plan less observed demand'],
      uplift: ['Planned uplift', 'pct', r => ratio(sum(r, 'extra'), sum(r, 'units')), 'Extra units divided by baseline']
    },
    pages: [
      {
        id: 'dashboard', label: 'Dashboard', title: 'E-commerce performance', kpis: ['sales', 'profit', 'units', 'gross'],
        charts: [
          ['stack', 'Quarterly orders by category', 'period', 'units', 'category'],
          ['bar', 'Gross profit by category', 'category', 'gross'],
          ['line', 'Quantity ordered by year', 'year', 'units'],
          ['donut', 'Net profit by city', 'city', 'profit']
        ],
        insight: 'Compare where volume is growing with where profit accumulates. Use both measures to decide which categories need a closer inventory review.'
      },
      {
        id: 'products', label: 'Product mix', title: 'Category profitability', kpis: ['gross', 'profit', 'margin', 'unitProfit'],
        charts: [
          ['matrix', 'Profit per unit by category and city', 'category', 'unitProfit', 'city'],
          ['bar', 'Net profit by subcategory', 'sub', 'profit'],
          ['table', 'Category comparison', 'category', 'units', 'gross', 'profit', 'margin'],
          ['donut', 'Order volume by category', 'category', 'units']
        ],
        insight: 'A high selling price can make a product lead on total profit. Check profit per unit and margin alongside volume before increasing stock.'
      },
      {
        id: 'cities', label: 'Cities', title: 'Demand by city', kpis: ['units', 'sales', 'profit', 'margin'],
        charts: [
          ['stack', 'Sales by quarter and city', 'period', 'sales', 'city'],
          ['bar', 'Profit per unit by city', 'city', 'unitProfit'],
          ['matrix', 'Local demand by category', 'city', 'units', 'category'],
          ['donut', 'Share of units ordered', 'city', 'units']
        ],
        insight: 'Review each city’s category mix when assigning stock. Large order volumes and strong profit per unit can occur in different locations.'
      },
      {
        id: 'plan', label: 'Inventory plan', title: 'Replenishment plan', kpis: ['plan', 'units', 'extra', 'uplift'],
        charts: [
          ['compare', 'Ordered and planned units', 'category', 'units', 'plan'],
          ['bar', 'Extra units required by city', 'city', 'extra'],
          ['table', 'Planned quantities by category', 'category', 'units', 'plan', 'uplift'],
          ['scenario', 'Stress-test planned demand', 'category', 'plan', {
            label: 'Change to plan', min: -10, max: 30, initial: 0, step: 1, unit: '%',
            result: 'Revised units', format: 'int', calc: (r, v) => Math.round(sum(r, 'planned') * (1 + v / 100)),
            note: 'The slider applies an additional change to the selected plan. Confirm available stock and lead times before ordering.'
          }]
        ],
        insight: 'The demo plan adds 12% for electronics, 8% for home, 7% for office and 5% for accessories. Smaller selections reflect whole-unit rounding.'
      }
    ]
  });
})();

(() => {
  const cities = ['Chicago', 'New York', 'Austin', 'Seattle', 'Denver'];
  const products = ['Laptop', 'Phone', 'Monitor', 'Headphones', 'USB cable'];
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const hours = Array.from({length: 24}, (_, h) => String(h).padStart(2, '0') + ':00');
  const rows = [];
  // Deterministic sampling spreads orders across the day and preserves peak-hour effects.
  for (let m = 0; m < 24; m++) {
    cities.forEach((city, c) => products.forEach((product, p) => {
      const itemPrice = [1109, 638, 284, 93, 17][p];
      for (let h = 0; h < 24; h++) {
        const hour = hours[h];
        const demand = .19 + 1.41 * Math.exp(-Math.pow((h - 13) / 2.35, 2)) +
          1.87 * Math.exp(-Math.pow((h - 19) / 2.74, 2));
        const volume = [1.42,1.64,.88,1.31,.91][c] * [1.68,2.47,2.14,5.71,9.22][p] *
          [.83,.91,.93,1.02,.95,1.09,1.04,1.08,1.25,1.03,1.57,1.49][m%12] * demand *
          (m < 12 ? .93 : 1.10) * (.72 + ((p*7 + m*5 + c*17 + h*3) % 13) * .047);
        const units = Math.max(1, Math.round(volume));
        const sales = Math.round(units * itemPrice * (1 - ((m + p + c + h) % 5) * .015));
        const daypart = h < 6 ? 'Overnight' : h < 12 ? 'Morning' : h < 18 ? 'Afternoon' : 'Evening';
        rows.push({year: String(2024 + Math.floor(m / 12)), quarter: 'Q' + (1 + Math.floor(m % 12 / 3)),
          month: months[m%12], city, product, hour, daypart, units, sales});
      }
    }));
  }
  register({
    id: 'sales', name: 'Sales Data Analysis', title: 'Product and city sales', industry: 'Commercial analytics', mark: 'SD',
    question: 'Which products drive sales at the busiest hours?',
    story: 'I linked product demand, city sales and order time in a Power BI report. Comparing revenue with quantities helped me separate products that drive turnover from those that drive fulfillment volume.',
    rows,
    dimensions: {year: 'Year', quarter: 'Quarter', month: 'Month', city: 'City', product: 'Product', daypart: 'Time of day', hour: 'Order hour'},
    order: {hour: hours, daypart: ['Overnight','Morning','Afternoon','Evening']},
    metrics: {
      sales: ['Total sales', 'usd', r => sum(r, 'sales'), 'Merchandise revenue'],
      units: ['Units ordered', 'int', r => sum(r, 'units'), 'Quantity ordered'],
      cities: ['Cities', 'int', r => unique(r, 'city'), 'Distinct sales locations'],
      products: ['Products', 'int', r => unique(r, 'product'), 'Distinct product lines'],
      price: ['Revenue per unit', 'usd', r => ratio(sum(r, 'sales'), sum(r, 'units')), 'Sales divided by quantity'],
      perCity: ['Sales per city', 'usd', r => ratio(sum(r, 'sales'), unique(r, 'city')), 'Average across selected cities'],
      perHour: ['Units per hour slot', 'dec', r => ratio(sum(r,'units'), unique(r,'hour')), 'Mean of selected hour totals']
    },
    pages: [
      {
        id: 'dashboard', label: 'Dashboard', title: 'Sales dashboard', kpis: ['sales', 'units', 'products', 'cities'],
        charts: [
          ['stack', 'Product sales by quarter', 'period', 'sales', 'product'],
          ['bar', 'Units ordered by product', 'product', 'units'],
          ['line', 'Sales by calendar month', 'month', 'sales'],
          ['donut', 'Revenue by city', 'city', 'sales']
        ],
        insight: 'Compare high-volume items with the largest sources of sales. One ranking informs stock handling and the other helps prioritize revenue protection.'
      },
      {
        id: 'products', label: 'Products', title: 'Volume and value', kpis: ['units', 'sales', 'price', 'products'],
        charts: [
          ['table', 'Product comparison', 'product', 'units', 'sales', 'price'],
          ['donut', 'Product revenue shares', 'product', 'sales'],
          ['matrix', 'Quantity by city and product', 'city', 'units', 'product'],
          ['bar', 'Revenue per unit', 'product', 'price']
        ],
        insight: 'To plan stock, start with units ordered. To estimate the sales at risk from a stockout, also consider the value of each unit.'
      },
      {
        id: 'cities', label: 'City performance', title: 'City sales', kpis: ['perCity', 'cities', 'sales', 'units'],
        charts: [
          ['stack', 'Sales by quarter and city', 'period', 'sales', 'city'],
          ['bar', 'Revenue per unit by city', 'city', 'price'],
          ['matrix', 'Sales by city and time of day', 'city', 'sales', 'daypart'],
          ['donut', 'Unit volume by city', 'city', 'units']
        ],
        insight: 'Check whether a city’s revenue lead comes from more units or from higher-value products. Filter the product mix to compare like for like.'
      },
      {
        id: 'hours', label: 'Order timing', title: 'Sales by hour', kpis: ['sales', 'units', 'perHour', 'price'],
        charts: [
          ['line', 'Sales by order hour', 'hour', 'sales'],
          ['bar', 'Volume by time of day', 'daypart', 'units'],
          ['matrix', 'Product demand by time of day', 'product', 'units', 'daypart'],
          ['donut', 'Revenue by time of day', 'daypart', 'sales']
        ],
        insight: 'Each hour combines all selected dates. Compare the midday and evening peaks by city before scheduling fulfillment staff.'
      }
    ]
  });
})();
