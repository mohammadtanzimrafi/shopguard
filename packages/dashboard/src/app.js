// ShopGuard dashboard: renders data/index.json (built by packages/dashboard/build.ts) and the latest
// run summary of the selected target. No framework and no third-party code; text is never parsed as HTML.

const TREND_RUNS = 30;
const SVG_NS = 'http://www.w3.org/2000/svg';

const AREAS = [
  ['functional', 'Functional'],
  ['a11y', 'Accessibility'],
  ['visual', 'Visual'],
  ['performance', 'Performance'],
  ['security', 'Security'],
];
const STATUS_TEXT = { pass: 'pass', fail: 'fail', 'not-measured': 'not measured' };
const STATUS_ICON = { pass: '✓', fail: '✗', 'not-measured': '–' };

const percent = (value) => `${(value * 100).toFixed(value < 0.1 ? 2 : 1)}%`;
const integer = (value) => String(Math.round(value));
const millis = (value) => `${Math.round(value)} ms`;
const duration = (seconds) => (seconds >= 120 ? `${Math.round(seconds / 60)} min` : `${Math.round(seconds)} s`);

/** Trend cards: metric key in RunEntry.metrics, label, formatter, and the limit from the thresholds files. */
const TRENDS = [
  { key: 'passRate', label: 'Pass rate', format: percent },
  { key: 'flakyRate', label: 'Flaky rate', format: percent, limit: (t) => t.functional.maxFlakyRate },
  {
    key: 'newA11yViolations',
    label: 'New accessibility violations',
    format: integer,
    limit: (t) => t.a11y.maxNewViolations,
  },
  { key: 'visualDiffs', label: 'Visual diffs', format: integer, limit: (t) => t.visual.maxDiffs },
  { key: 'searchP95Ms', label: 'Search API p95', format: millis, limit: (t) => t.performance.searchP95Ms },
  { key: 'errorRate', label: 'Search API error rate', format: percent, limit: (t) => t.performance.maxErrorRate },
  { key: 'worstLcpMs', label: 'Slowest page LCP', format: millis, limit: (t) => t.performance.lcpMs },
  { key: 'zapHighMedium', label: 'ZAP high and medium alerts', format: integer },
  { key: 'durationSec', label: 'Suite duration', format: duration },
  { key: 'retries', label: 'Retries', format: integer },
];

const $ = (id) => document.getElementById(id);

/** Creates an element; children may be nodes, strings or nullish (skipped). */
function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(attrs)) {
    if (value !== undefined && value !== null && value !== false) node.setAttribute(name, value === true ? '' : value);
  }
  node.append(...children.flat().filter((child) => child !== undefined && child !== null && child !== false));
  return node;
}

function svg(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, String(value));
  return node;
}

const formatDate = (iso) =>
  new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' }).format(
    new Date(iso),
  ) + ' UTC';

function link(href, text) {
  return href ? el('a', { href }, text) : null;
}

function table(caption, headers, rows, emptyText = `No ${caption.toLowerCase()} in this run.`) {
  if (rows.length === 0) return el('p', { class: 'empty' }, emptyText);
  return el(
    'table',
    {},
    el('caption', { class: 'visually-hidden' }, caption),
    el(
      'thead',
      {},
      el(
        'tr',
        {},
        headers.map(([label, numeric]) => el('th', { scope: 'col', class: numeric ? 'num' : null }, label)),
      ),
    ),
    el(
      'tbody',
      {},
      rows.map((cells) =>
        el(
          'tr',
          {},
          cells.map((cell, i) => el('td', { class: headers[i][1] ? 'num' : null }, cell)),
        ),
      ),
    ),
  );
}

// ---- Sparklines ---------------------------------------------------------------------------------

/** An inline SVG line of the values (oldest first) with a dashed limit line and a text alternative. */
function sparkline(values, { label, format, limit }) {
  const points = values.map((value, index) => ({ value, index })).filter((p) => typeof p.value === 'number');
  const width = 240;
  const height = 48;
  const pad = 4;
  const graph = svg('svg', {
    viewBox: `0 0 ${width} ${height}`,
    class: 'sparkline',
    role: 'img',
    preserveAspectRatio: 'none',
  });
  const title = svg('title');
  graph.append(title);

  if (points.length < 2) {
    title.textContent = `${label}: not enough runs for a trend.`;
    return graph;
  }
  const numbers = points.map((p) => p.value);
  const range = [...numbers, ...(limit === undefined ? [] : [limit])];
  const min = Math.min(...range);
  const max = Math.max(...range);
  const x = (index) => pad + (index / Math.max(values.length - 1, 1)) * (width - 2 * pad);
  const y = (value) => height - pad - ((value - min) / (max - min || 1)) * (height - 2 * pad);

  if (limit !== undefined) {
    graph.append(svg('line', { class: 'sparkline__limit', x1: pad, x2: width - pad, y1: y(limit), y2: y(limit) }));
  }
  graph.append(
    svg('polyline', { class: 'sparkline__line', points: points.map((p) => `${x(p.index)},${y(p.value)}`).join(' ') }),
  );
  const last = points[points.length - 1];
  graph.append(svg('circle', { class: 'sparkline__point', cx: x(last.index), cy: y(last.value), r: 3 }));

  title.textContent =
    `${label} over ${points.length} runs: from ${format(numbers[0])} to ${format(last.value)}, ` +
    `lowest ${format(Math.min(...numbers))}, highest ${format(Math.max(...numbers))}` +
    (limit === undefined ? '.' : `, limit ${format(limit)}.`);
  return graph;
}

// ---- Sections -----------------------------------------------------------------------------------

function renderLatest(entry) {
  const meta = [
    ['Run', entry.runId],
    ['Date', formatDate(entry.createdAt)],
    ['App version', entry.targetVersion],
    ['Profile', entry.profile],
    ['Commit', entry.commit.slice(0, 7)],
    ['Branch', entry.branch ?? '–'],
  ];
  $('latest-meta').replaceChildren(
    ...meta.map(([term, value]) => el('div', {}, el('dt', {}, term), el('dd', {}, value))),
  );
  $('latest-areas').replaceChildren(
    ...AREAS.map(([key, label]) => {
      const status = entry.areas[key];
      return el(
        'li',
        { class: `badge badge--${status}` },
        el('span', { 'aria-hidden': 'true' }, STATUS_ICON[status]),
        `${label}: ${STATUS_TEXT[status]}`,
      );
    }),
  );
  const links = [
    link(entry.links.allure, 'Allure report'),
    link(entry.links.run, 'CI run'),
    link(entry.file, 'Run summary JSON'),
  ];
  $('latest-links').replaceChildren(...links.filter(Boolean));
}

function renderTrends(entries, thresholds) {
  const recent = entries.slice(0, TREND_RUNS).reverse();
  $('trends-heading').textContent = `Trends over the last ${recent.length} ${recent.length === 1 ? 'run' : 'runs'}`;
  const cards = TRENDS.map((trend) => {
    const values = recent.map((entry) => entry.metrics[trend.key]);
    const latest = values.findLast((value) => typeof value === 'number');
    const limit = trend.limit?.(thresholds);
    return el(
      'article',
      { class: 'card' },
      el('h3', {}, trend.label),
      el('p', { class: 'card__value' }, latest === undefined ? 'not measured' : trend.format(latest)),
      el('p', { class: 'card__limit' }, limit === undefined ? 'Tracked, no limit' : `Limit ≤ ${trend.format(limit)}`),
      sparkline(values, { label: trend.label, format: trend.format, limit }),
    );
  });
  $('trend-cards').replaceChildren(...cards);
}

function renderDetails(summary, thresholds) {
  const lcp = Object.entries(summary.performance?.lcpMs ?? {});
  $('lcp-table').replaceChildren(
    table(
      'LCP measurements',
      [['Page'], ['LCP', true], ['CLS', true], ['Within budget']],
      lcp.map(([page, ms]) => [
        page,
        millis(ms),
        summary.performance?.clsScore?.[page]?.toFixed(3) ?? '–',
        ms <= thresholds.performance.lcpMs ? 'yes' : 'no',
      ]),
      'No Lighthouse results in this run.',
    ),
  );

  const zap = summary.security;
  $('zap-table').replaceChildren(
    zap
      ? table(
          'ZAP alerts',
          [['Risk'], ['Alerts', true]],
          [
            ['High', integer(zap.zapHigh)],
            ['Medium', integer(zap.zapMedium)],
            ['Low', integer(zap.zapLow)],
            ['Untriaged high and medium', integer(zap.untriaged)],
          ],
        )
      : el('p', { class: 'empty' }, 'No security scan in this run.'),
  );

  const functional = summary.functional;
  $('slowest-table').replaceChildren(
    table(
      'Slowest tests',
      [['Test'], ['Project'], ['Duration', true]],
      (functional?.slowest ?? []).map((t) => [t.title, t.project, millis(t.durationMs)]),
    ),
  );
  $('flaky-table').replaceChildren(
    table(
      'Flaky tests',
      [['Test'], ['Project'], ['Retries', true]],
      (functional?.flakyTests ?? []).map((t) => [t.title, t.project, integer(t.retries)]),
      'No flaky tests in this run.',
    ),
  );
}

function renderRuns(entries) {
  const rows = entries
    .slice(0, TREND_RUNS)
    .map((entry) => [
      formatDate(entry.createdAt),
      el('a', { href: entry.file }, entry.runId),
      entry.targetVersion,
      entry.profile,
      el('span', { class: `badge badge--${entry.status}` }, `${STATUS_ICON[entry.status]} ${entry.status}`),
      entry.metrics.passRate === undefined ? '–' : percent(entry.metrics.passRate),
      entry.metrics.failed === undefined ? '–' : integer(entry.metrics.failed),
      el('span', {}, ...[link(entry.links.allure, 'Allure'), ' ', link(entry.links.run, 'CI')].filter(Boolean)),
    ]);
  $('runs-table').replaceChildren(
    table(
      'Recent runs',
      [['Date'], ['Run'], ['Version'], ['Profile'], ['Gate'], ['Pass rate', true], ['Failed', true], ['Links']],
      rows,
    ),
  );
}

// ---- State and loading --------------------------------------------------------------------------

function readSelection() {
  const params = new URLSearchParams(location.hash.slice(1));
  return { target: params.get('target'), version: params.get('version') ?? '' };
}

function writeSelection({ target, version }) {
  const params = new URLSearchParams({ target, ...(version && { version }) });
  history.replaceState(null, '', `#${params}`);
}

function fillSelect(select, options, selected) {
  select.replaceChildren(
    ...options.map(([value, label]) => el('option', { value, selected: value === selected }, label)),
  );
}

function showSections(visible) {
  for (const id of ['latest', 'trends', 'details', 'runs']) $(id).hidden = !visible;
}

async function fetchJson(url) {
  const response = await fetch(url, { cache: 'no-cache' });
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  return response.json();
}

async function render(index, selection) {
  const allRuns = index.targets[selection.target] ?? [];
  const versions = [...new Set(allRuns.map((entry) => entry.targetVersion))];
  const version = versions.includes(selection.version) ? selection.version : '';
  fillSelect($('version-select'), [['', 'All versions'], ...versions.map((v) => [v, v])], version);
  writeSelection({ target: selection.target, version });

  const entries = version ? allRuns.filter((entry) => entry.targetVersion === version) : allRuns;
  if (entries.length === 0) {
    showSections(false);
    $('status').textContent = `No runs recorded for ${selection.target} yet.`;
    return;
  }
  const latest = entries[0];
  renderLatest(latest);
  renderTrends(entries, index.thresholds);
  renderRuns(entries);
  showSections(true);
  $('status').textContent =
    `Showing ${entries.length} ${entries.length === 1 ? 'run' : 'runs'} of ${selection.target}.`;

  try {
    renderDetails(await fetchJson(latest.file), index.thresholds);
  } catch (error) {
    $('details').hidden = true;
    console.warn('Run details unavailable', error);
  }
}

async function main() {
  let index;
  try {
    index = await fetchJson('data/index.json');
  } catch (error) {
    $('status').textContent =
      'The dashboard data could not be loaded. Run `npm run dashboard:build` and serve the site folder.';
    console.error(error);
    return;
  }
  $('generated').textContent = `Last built ${formatDate(index.generatedAt)}.`;

  const targets = Object.keys(index.targets).sort();
  if (targets.length === 0) {
    $('status').textContent = 'No runs recorded yet. The first main-branch or nightly run publishes here.';
    return;
  }
  const initial = readSelection();
  const selection = {
    target: targets.includes(initial.target) ? initial.target : targets[0],
    version: initial.version,
  };
  fillSelect(
    $('target-select'),
    targets.map((t) => [t, t]),
    selection.target,
  );

  $('target-select').addEventListener('change', (event) => {
    selection.target = event.target.value;
    selection.version = '';
    render(index, selection);
  });
  $('version-select').addEventListener('change', (event) => {
    selection.version = event.target.value;
    render(index, selection);
  });
  await render(index, selection);
}

main();
