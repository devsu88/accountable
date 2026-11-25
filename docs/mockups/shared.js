// Shared sample figures and chart helpers for the three mockups.
// Every mockup shows the same data, so they can be compared on design alone.
// "Today" is Nov 25, 2026.

const C = {
  midnight: '#073B4C', muted: '#4F6F7A', grid: '#E3EAEC', page: '#F0F4F5',
  sea: '#06D6A0', marigold: '#FFC145', coral: '#F78C6B', cerulean: '#118AB2',
  raspberry: '#EF476F', neutral: '#8A9BA1',
  seaText: '#047857', marigoldText: '#8A5A00', coralText: '#A8431F',
  ceruleanText: '#0E7490', raspberryText: '#B8264B',
};

const STAGES = {
  new:         { name: 'New',         color: C.sea,      tint: '#DAF9F1', text: C.seaText,      prob: 10 },
  qualified:   { name: 'Qualified',   color: C.marigold, tint: '#FFF6E3', text: C.marigoldText, prob: 25 },
  proposal:    { name: 'Proposal',    color: C.coral,    tint: '#FEEEE9', text: C.coralText,    prob: 50 },
  negotiation: { name: 'Negotiation', color: C.cerulean, tint: '#DBEDF3', text: C.ceruleanText, prob: 75 },
  won:         { name: 'Won',         color: C.midnight, tint: '#DAE2E4', text: C.midnight,     prob: 100 },
  lost:        { name: 'Lost',        color: C.neutral,  tint: '#EDF0F1', text: C.muted,        prob: 0 },
};
const OPEN_STAGES = ['new', 'qualified', 'proposal', 'negotiation'];
const ALL_STAGES = [...OPEN_STAGES, 'won', 'lost'];

const MONTHS = ['Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov'];
const REVENUE_K = [62, 48, 95, 71, 118, 84, 132, 104, 151, 126, 168, 186.5];
const WON_COUNT = [1, 1, 2, 1, 2, 1, 2, 2, 2, 1, 1, 4];
const LOST_COUNT = [1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1];

const KPI = {
  open: 1240000, openCount: 23, expected: 556400,
  wonMonth: 186500, wonMonthCount: 4, winRate: 71, won12: 20, lost12: 8,
};

// Value that reached each stage, deals created in the last 12 months (spec, concern 4).
const FUNNEL = [
  { key: 'new', value: 3420000, count: 52 },
  { key: 'qualified', value: 2610000, count: 41 },
  { key: 'proposal', value: 1930000, count: 31 },
  { key: 'negotiation', value: 1380000, count: 24 },
  { key: 'won', value: 1345500, count: 20 },
];

const DEALS = {
  new: [
    { name: 'Onboarding portal', org: 'Brightwell Clinics', value: 24000, close: 'Jan 15, 2027', who: 'AP' },
    { name: 'Warehouse analytics pilot', org: 'Corvid Logistics', value: 38000, close: 'Feb 2, 2027', who: 'DM' },
    { name: 'POS integration', org: 'Lantern Retail', value: 18500, close: 'Dec 18, 2026', who: 'SK' },
    { name: 'Staff scheduling app', org: 'Marlow Hotels', value: 42000, close: 'Mar 10, 2027', who: 'RT' },
    { name: 'Clinic booking app', org: 'Larkspur Health', value: 32000, close: 'Feb 20, 2027', who: 'GV' },
    { name: 'Shop-floor tablets', org: 'Northwind Fabrication', value: 27500, close: 'Jan 28, 2027', who: 'HC' },
    { name: 'Parent portal', org: 'Oakridge College', value: 32000, close: 'Mar 3, 2027', who: 'EW' },
  ],
  qualified: [
    { name: 'Data warehouse migration', org: 'Kestrel Finance', value: 85000, close: 'Dec 20, 2026', who: 'JL' },
    { name: 'Site safety reporting', org: 'Granite Build Co', value: 52000, close: 'Nov 18, 2026', who: 'MO', late: true },
    { name: 'Student records upgrade', org: 'Oakridge College', value: 46000, close: 'Jan 30, 2027', who: 'EW' },
    { name: 'Claims workflow', org: 'Larkspur Health', value: 48000, close: 'Nov 21, 2026', who: 'GV', late: true },
    { name: 'Dock scheduling', org: 'Harbor Freightways', value: 39000, close: 'Jan 12, 2027', who: 'NB' },
    { name: 'E-commerce replatform', org: 'Pinecrest Grocers', value: 28000, close: 'Feb 14, 2027', who: 'TF' },
  ],
  proposal: [
    { name: 'ERP connector', org: 'Northwind Fabrication', value: 120000, close: 'Dec 12, 2026', who: 'HC' },
    { name: 'Patient intake redesign', org: 'Brightwell Clinics', value: 64000, close: 'Nov 20, 2026', who: 'AP', late: true },
    { name: 'Loyalty platform', org: 'Lantern Retail', value: 58000, close: 'Jan 8, 2027', who: 'SK' },
    { name: 'Supplier portal', org: 'Granite Build Co', value: 55000, close: 'Dec 22, 2026', who: 'MO' },
    { name: 'Payroll integration', org: 'Corvid Logistics', value: 45000, close: 'Jan 19, 2027', who: 'DM' },
  ],
  negotiation: [
    { name: 'Fleet tracking rollout', org: 'Harbor Freightways', value: 145000, close: 'Dec 5, 2026', who: 'NB' },
    { name: 'Managed security, 3 years', org: 'Kestrel Finance', value: 96000, close: 'Nov 30, 2026', who: 'JL' },
    { name: 'Booking engine rebuild', org: 'Marlow Hotels', value: 72000, close: 'Nov 12, 2026', who: 'RT', late: true },
    { name: 'Telehealth rollout', org: 'Larkspur Health', value: 41000, close: 'Dec 15, 2026', who: 'GV' },
    { name: 'Campus wi-fi analytics', org: 'Oakridge College', value: 32000, close: 'Dec 9, 2026', who: 'EW' },
  ],
  won: [
    { name: 'Analytics dashboards', org: 'Pinecrest Grocers', value: 40000, close: 'Nov 24, 2026', who: 'TF' },
    { name: 'Inventory sync', org: 'Northwind Fabrication', value: 48000, close: 'Nov 19, 2026', who: 'HC' },
    { name: 'Support retainer', org: 'Oakridge College', value: 36000, close: 'Nov 6, 2026', who: 'EW' },
    { name: 'Route planning module', org: 'Corvid Logistics', value: 62500, close: 'Nov 3, 2026', who: 'DM' },
  ],
  lost: [
    { name: 'Kiosk refresh', org: 'Pinecrest Grocers', value: 28000, close: 'Nov 10, 2026', who: 'TF' },
    { name: 'Billing system audit', org: 'Granite Build Co', value: 22000, close: 'Sep 22, 2026', who: 'MO' },
  ],
};

const dueNote = f => f.note === f.due ? '' : f.note;
const FOLLOW_UPS = {
  overdue: [
    { type: 'email', desc: 'Send revised pricing for year two', rec: 'Booking engine rebuild', due: 'Nov 19', note: '6 days overdue' },
    { type: 'call', desc: 'Call to confirm the site visit date', rec: 'Marta Okafor', due: 'Nov 21', note: '4 days overdue' },
    { type: 'note', desc: 'Chase the signed NDA', rec: 'Patient intake redesign', due: 'Nov 24', note: '1 day overdue' },
  ],
  upcoming: [
    { type: 'call', desc: 'Demo the route planner to the ops leads', rec: 'Fleet tracking rollout', due: 'Today', note: 'Today' },
    { type: 'email', desc: 'Send security questionnaire answers', rec: 'Managed security, 3 years', due: 'Nov 26', note: 'Tomorrow' },
    { type: 'call', desc: 'Check budget sign-off', rec: 'Daniel Mercer', due: 'Nov 28', note: 'In 3 days' },
    { type: 'email', desc: 'Send the Corvid case study', rec: 'Data warehouse migration', due: 'Dec 1', note: 'In 6 days' },
  ],
};

const RECENT = [
  { type: 'stage', from: 'negotiation', to: 'won', deal: 'Analytics dashboards', org: 'Pinecrest Grocers', when: '2 hours ago' },
  { type: 'call', desc: 'Walked through the rollout timeline with Nadia Bose', rec: 'Fleet tracking rollout', when: '5 hours ago' },
  { type: 'email', desc: 'Sent revised proposal with 3-year pricing', rec: 'ERP connector', when: 'Yesterday' },
  { type: 'stage', from: 'qualified', to: 'proposal', deal: 'Patient intake redesign', org: 'Brightwell Clinics', when: 'Yesterday' },
  { type: 'note', desc: 'Budget approved for Q1, waiting on procurement', rec: 'Jordan Lee', when: '2 days ago' },
  { type: 'stage', from: 'new', to: 'qualified', deal: 'Claims workflow', org: 'Larkspur Health', when: '3 days ago' },
];

// ---------- formatting ----------
const money = v => '$' + Math.round(v).toLocaleString('en-US');
const short = v => v >= 1e6 ? '$' + (v / 1e6).toFixed(2).replace(/0$/, '') + 'M'
  : v >= 1e3 ? '$' + (v / 1e3).toFixed(1).replace(/\.0$/, '') + 'K' : money(v);
const sum = (list, f = d => d.value) => list.reduce((a, d) => a + f(d), 0);

// ---------- icons (Lucide paths, inline) ----------
const ICONS = {
  dashboard: '<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>',
  building: '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4M8 6h.01M16 6h.01M12 6h.01M12 10h.01M12 14h.01M16 10h.01M16 14h.01M8 10h.01M8 14h.01"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  deals: '<path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>',
  pipeline: '<rect x="3" y="3" width="5" height="18" rx="1"/><rect x="10" y="3" width="5" height="12" rx="1"/><rect x="17" y="3" width="4" height="7" rx="1"/>',
  call: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>',
  email: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
  note: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M16 13H8M16 17H8M10 9H8"/>',
  stage: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  filter: '<path d="M22 3H2l8 9.46V19l4 2v-8.54z"/>',
};
const icon = (name, size = 18, stroke = 'currentColor', width = 2) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;

// ---------- charts (inline SVG) ----------
function smoothPath(pts) {
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], xm = (x0 + x1) / 2;
    d += ` C${xm},${y0} ${xm},${y1} ${x1},${y1}`;
  }
  return d;
}

function lineChart({ width = 640, height = 240, color = C.sea, stroke = C.seaText, fill = true,
  dots = 'last', max = 200, ticks = [0, 50, 100, 150, 200], label = 'Revenue won by month' } = {}) {
  const pad = { l: 52, r: 20, t: 18, b: 30 };
  const x = i => pad.l + i * (width - pad.l - pad.r) / (MONTHS.length - 1);
  const y = v => pad.t + (1 - v / max) * (height - pad.t - pad.b);
  const pts = REVENUE_K.map((v, i) => [x(i), y(v)]);
  const line = smoothPath(pts);
  const id = 'g' + Math.random().toString(36).slice(2, 7);
  let s = `<svg viewBox="0 0 ${width} ${height}" width="100%" role="img" aria-label="${label}">`;
  s += `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".28"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>`;
  ticks.forEach(t => {
    s += `<line x1="${pad.l}" x2="${width - pad.r}" y1="${y(t)}" y2="${y(t)}" stroke="${C.grid}" ${t ? 'stroke-dasharray="3 4"' : ''}/>`;
    s += `<text x="${pad.l - 10}" y="${y(t) + 4}" text-anchor="end" class="axis">${t ? '$' + t + 'K' : '$0'}</text>`;
  });
  MONTHS.forEach((m, i) => { s += `<text x="${x(i)}" y="${height - 8}" text-anchor="middle" class="axis">${m}</text>`; });
  if (fill) s += `<path d="${line} L${x(11)},${y(0)} L${x(0)},${y(0)} Z" fill="url(#${id})"/>`;
  s += `<path d="${line}" fill="none" stroke="${stroke}" stroke-width="2.5" stroke-linecap="round"/>`;
  pts.forEach(([px, py], i) => {
    if (dots === 'all' || i === 11) s += `<circle cx="${px}" cy="${py}" r="${i === 11 ? 5 : 3.5}" fill="#fff" stroke="${stroke}" stroke-width="2.5"/>`;
  });
  const [lx, ly] = pts[11];
  s += `<g transform="translate(${lx - 88},${ly - 13})"><rect width="72" height="26" rx="8" fill="${C.midnight}"/><text x="36" y="17" text-anchor="middle" class="tip">$186.5K</text></g>`;
  return s + '</svg>';
}

function barChart({ width = 640, height = 220, won = C.midnight, lost = C.neutral, max = 5, radius = 4,
  barW = 12, gap = 3, stacked = false, label = 'Deals won and lost by month' } = {}) {
  const pad = { l: 36, r: 12, t: 14, b: 30 };
  const slot = (width - pad.l - pad.r) / MONTHS.length;
  const y = v => pad.t + (1 - v / max) * (height - pad.t - pad.b);
  let s = `<svg viewBox="0 0 ${width} ${height}" width="100%" role="img" aria-label="${label}">`;
  for (let t = 0; t <= max; t++) {
    s += `<line x1="${pad.l}" x2="${width - pad.r}" y1="${y(t)}" y2="${y(t)}" stroke="${C.grid}" ${t ? 'stroke-dasharray="3 4"' : ''}/>`;
    s += `<text x="${pad.l - 10}" y="${y(t) + 4}" text-anchor="end" class="axis">${t}</text>`;
  }
  MONTHS.forEach((m, i) => {
    const cx = pad.l + slot * i + slot / 2;
    if (stacked) {
      const w = WON_COUNT[i], l = LOST_COUNT[i], bx = cx - barW / 2;
      if (w) s += `<rect x="${bx}" y="${y(w)}" width="${barW}" height="${y(0) - y(w)}" rx="${radius}" fill="${won}"/>`;
      if (l) s += `<rect x="${bx}" y="${y(w + l) }" width="${barW}" height="${y(w) - y(w + l) - 2}" rx="${radius}" fill="${lost}"/>`;
      s += `<text x="${cx}" y="${height - 8}" text-anchor="middle" class="axis">${m}</text>`;
      return;
    }
    const bars = [[WON_COUNT[i], won], [LOST_COUNT[i], lost]];
    bars.forEach(([v, col], j) => {
      if (!v) return;
      const bx = cx - barW - gap / 2 + j * (barW + gap);
      s += `<rect x="${bx}" y="${y(v)}" width="${barW}" height="${y(0) - y(v)}" rx="${radius}" fill="${col}"/>`;
    });
    s += `<text x="${cx}" y="${height - 8}" text-anchor="middle" class="axis">${m}</text>`;
  });
  return s + '</svg>';
}

function sparkline(values, { width = 120, height = 36, stroke = C.seaText } = {}) {
  const max = Math.max(...values), min = Math.min(...values);
  const pts = values.map((v, i) => [2 + i * (width - 4) / (values.length - 1), 4 + (1 - (v - min) / (max - min || 1)) * (height - 8)]);
  return `<svg viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" aria-hidden="true"><path d="${smoothPath(pts)}" fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round"/></svg>`;
}

const chip = key => `<span class="chip" style="background:${STAGES[key].tint};color:${STAGES[key].text}">${STAGES[key].name}</span>`;
const lateChip = '<span class="chip late">Late</span>';
