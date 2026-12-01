import './panel.css';
import { analyzeSnapshot, normalizeDesignColor, type DesignAnalysis, type LayoutEntry, type TypographyEntry } from './analyze.ts';
import { exportCapture, exportDesign } from './export.ts';
import { labels as t, language } from './labels.ts';
import type { CaptureReply, CaptureRequest, CaptureSnapshot, MotionSample } from './schema.ts';

function svgIcon(body: string, size = 14): string {
  return `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

const icons = {
  shield: svgIcon('<path d="M8 2.2 12.8 4v3.4c0 3-2 5.2-4.8 6.4C5.2 12.6 3.2 10.4 3.2 7.4V4L8 2.2Z"/><path d="m6.1 8 1.3 1.3 2.6-2.7"/>', 12),
  scan: svgIcon('<path d="M5.5 2.5H4A1.5 1.5 0 0 0 2.5 4v1.5M10.5 2.5H12A1.5 1.5 0 0 1 13.5 4v1.5M13.5 10.5V12a1.5 1.5 0 0 1-1.5 1.5h-1.5M5.5 13.5H4A1.5 1.5 0 0 1 2.5 12v-1.5"/><circle cx="8" cy="8" r="2.2"/>', 15),
  refresh: svgIcon('<path d="M13 4.5A5.5 5.5 0 1 0 13.4 9"/><path d="M13 2.2v2.6h-2.6"/>', 14),
  viewport: svgIcon('<rect x="2" y="3" width="12" height="10" rx="2"/><path d="M9.5 3v10"/>', 14),
  record: svgIcon('<circle cx="8" cy="8" r="5.5"/><circle cx="8" cy="8" r="2.4" fill="currentColor" stroke="none"/>', 14),
  stop: svgIcon('<rect x="4.2" y="4.2" width="7.6" height="7.6" rx="1.5" fill="currentColor" stroke="none"/>', 14),
  chevron: svgIcon('<path d="m6 4.5 3.5 3.5L6 11.5"/>', 13),
  chevronDown: svgIcon('<path d="m4.5 6.2 3.5 3.6 3.5-3.6"/>', 12),
  file: svgIcon('<path d="M4 2.5h5.2L12.5 5.8v7.7a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-10a1 1 0 0 1 1-1Z"/><path d="M9 2.5V6h3.5"/>', 14),
  overview: svgIcon('<rect x="2.2" y="2.2" width="4.8" height="4.8" rx="1.2"/><rect x="9" y="2.2" width="4.8" height="4.8" rx="1.2"/><rect x="2.2" y="9" width="4.8" height="4.8" rx="1.2"/><rect x="9" y="9" width="4.8" height="4.8" rx="1.2"/>', 13),
  markdown: svgIcon('<path d="m5.5 5.2-2.8 2.8 2.8 2.8M10.5 5.2 13.3 8l-2.8 2.8M8.8 3.5l-1.6 9"/>', 13),
  palette: svgIcon('<circle cx="8" cy="8" r="5.6"/><circle cx="6.2" cy="6.4" r=".8" fill="currentColor" stroke="none"/><circle cx="9.8" cy="6.4" r=".8" fill="currentColor" stroke="none"/><circle cx="5.8" cy="9.6" r=".8" fill="currentColor" stroke="none"/><circle cx="9.6" cy="9.8" r="1.1" fill="currentColor" stroke="none"/>', 14),
  typography: svgIcon('<path d="M3 4.2V3h10v1.2M8 3v10M5.8 13h4.4"/>', 14),
  layout: svgIcon('<rect x="2.2" y="2.5" width="11.6" height="11" rx="1.6"/><path d="M2.2 6.2h11.6M6.8 6.2v7.3"/>', 14),
  motion: svgIcon('<path d="M2.5 11.2c1.8-5.5 3.6-7.7 5.5-7.7s3.2 4.8 5.5 2.5"/><circle cx="13.2" cy="6" r="1.2" fill="currentColor" stroke="none"/>', 14),
  reset: svgIcon('<path d="M3.2 6.5A5 5 0 1 1 4 11.2"/><path d="M3.2 3.4v3.2h3.2"/>', 12),
  download: svgIcon('<path d="M8 2.5v7.8M5 7.5 8 10.5l3-3"/><path d="M2.8 12.2v.6A1.2 1.2 0 0 0 4 14h8a1.2 1.2 0 0 0 1.2-1.2v-.6"/>', 14),
  copy: svgIcon('<rect x="5.5" y="5.5" width="7.8" height="7.8" rx="1.4"/><path d="M3.8 10.5h-.6A1.2 1.2 0 0 1 2 9.3V3.2A1.2 1.2 0 0 1 3.2 2h6.1a1.2 1.2 0 0 1 1.2 1.2v.6"/>', 14),
  json: svgIcon('<path d="M5.8 3c-1.1 0-1.6.6-1.6 1.6v1.8c0 .9-.4 1.6-1.4 1.6 1 0 1.4.7 1.4 1.6v1.8c0 1 .5 1.6 1.6 1.6M10.2 3c1.1 0 1.6.6 1.6 1.6v1.8c0 .9.4 1.6 1.4 1.6-1 0-1.4.7-1.4 1.6v1.8c0 1-.5 1.6-1.6 1.6"/>', 14),
};

document.documentElement.lang = language;
const app = document.querySelector<HTMLDivElement>('#app')!;
// Only our bundled labels and static SVG icons are interpolated into this template. Capture data enters via textContent.
app.innerHTML = `
<div class="shell">
  <header class="topbar">
    <div class="brand">
      <img class="brand-mark" src="./icons/128.png" width="22" height="22" alt="">
      <span class="brand-name">${t.product}</span>
    </div>
    <span class="local">${icons.shield}<span>${t.local}</span></span>
  </header>
  <main>
    <section class="capture-card" id="capture-card" data-state="empty" data-recording="false" aria-labelledby="capture-title">
      <div class="hero-emblem" id="hero-emblem" aria-hidden="true">
        <img src="./icons/128.png" width="44" height="44" alt="">
      </div>
      <div class="capture-heading">
        <div class="title-row">
          <span class="status-dot" aria-hidden="true"></span>
          <h1 id="capture-title">${t.emptyTitle}</h1>
        </div>
        <span id="recording-timer" class="recording-timer" role="timer" hidden></span>
      </div>
      <p id="capture-description" class="capture-description">${t.emptyBody}</p>
      <ul class="empty-pillars" id="empty-pillars" aria-hidden="true">
        <li>${icons.palette}<span>${t.palette}</span></li>
        <li>${icons.typography}<span>${t.typography}</span></li>
        <li>${icons.layout}<span>${t.layout}</span></li>
        <li>${icons.motion}<span>${t.motion}</span></li>
      </ul>
      <details class="context" id="context" hidden>
        <summary class="context-summary">
          <span class="summary-chevron" aria-hidden="true">${icons.chevron}</span>
          <span id="context-heading">${t.showContext}</span>
        </summary>
        <ul id="context-details"></ul>
      </details>
      <div class="capture-actions">
        <button type="button" class="capture" id="capture"><span class="btn-icon" id="capture-icon">${icons.scan}</span><span class="btn-label" id="capture-label">${t.capture}</span></button>
        <button type="button" class="capture-secondary" id="compare" hidden><span class="btn-icon">${icons.viewport}</span><span class="btn-label">${t.compare}</span></button>
        <button type="button" class="capture-secondary" id="record" hidden><span class="btn-icon" id="record-icon">${icons.record}</span><span class="btn-label" id="record-label">${t.record}</span></button>
      </div>
    </section>
    <section id="results" class="results" hidden>
      <div class="results-controls">
        <label class="document-name" for="document-name">
          <span class="field-label">${t.sourceLabel}</span>
          <span class="input-wrap">
            <span class="input-icon" aria-hidden="true">${icons.file}</span>
            <input id="document-name" maxlength="100" placeholder="${t.sourcePlaceholder}" autocomplete="off">
          </span>
        </label>
        <div class="view-toggle" id="view-tabs" role="tablist" aria-label="${t.resultViews}">
          <button type="button" id="summary-tab" role="tab" aria-controls="summary-view" aria-selected="true">${icons.overview}<span>${t.summary}</span></button>
          <button type="button" id="markdown-tab" role="tab" aria-controls="markdown-view" aria-selected="false" tabindex="-1">${icons.markdown}<span>${t.document}</span></button>
        </div>
      </div>
      <div id="summary-view" class="summary-view" role="tabpanel" aria-labelledby="summary-tab" tabindex="0"></div>
      <div id="markdown-view" class="preview" role="tabpanel" aria-labelledby="markdown-tab" hidden>
        <div class="code-frame">
          <textarea id="preview" aria-label="${t.previewLabel}" readonly wrap="soft" spellcheck="false"></textarea>
        </div>
      </div>
    </section>
  </main>
  <footer class="action-dock">
    <p class="status" id="status" role="status"></p>
    <div class="export-actions" id="export-actions" hidden>
      <button type="button" class="primary" id="download">${icons.download}<span>${t.save}</span></button>
      <button type="button" id="copy">${icons.copy}<span>${t.copy}</span></button>
      <button type="button" id="json" title="${t.aboutData}" aria-label="${t.aboutData}">${icons.json}<span>${t.data}</span></button>
    </div>
  </footer>
</div>`;

function element<T extends HTMLElement = HTMLElement>(id: string): T {
  return document.getElementById(id) as T;
}

const ui = {
  captureCard: element('capture-card'),
  heroEmblem: element('hero-emblem'),
  emptyPillars: element('empty-pillars'),
  title: element('capture-title'),
  description: element('capture-description'),
  capture: element<HTMLButtonElement>('capture'),
  captureIcon: element('capture-icon'),
  captureLabel: element('capture-label'),
  compare: element<HTMLButtonElement>('compare'),
  record: element<HTMLButtonElement>('record'),
  recordIcon: element('record-icon'),
  recordLabel: element('record-label'),
  timer: element('recording-timer'),
  status: element('status'),
  context: element<HTMLDetailsElement>('context'),
  contextHeading: element('context-heading'),
  contextDetails: element('context-details'),
  results: element('results'),
  name: element<HTMLInputElement>('document-name'),
  viewTabs: element('view-tabs'),
  summaryToggle: element<HTMLButtonElement>('summary-tab'),
  markdownToggle: element<HTMLButtonElement>('markdown-tab'),
  summary: element('summary-view'),
  markdown: element('markdown-view'),
  preview: element<HTMLTextAreaElement>('preview'),
  actions: element('export-actions'),
};

interface CapturedView {
  snapshot: CaptureSnapshot;
  target: PageTarget;
  analysis: DesignAnalysis;
}

interface PageTarget {
  tabId: number;
  documentId: string;
}

interface Recording {
  view: CapturedView;
  end: number;
  timer: number;
  finishing: boolean;
}

const maxViews = 5;
let views: CapturedView[] = [];
let overrides: Record<string, string> = {};
let currentTab: number | undefined;
let generation = 0;
let busy = false;
let mode: 'summary' | 'markdown' = 'summary';
let recording: Recording | undefined;

class PanelError extends Error {}

function notify(message = '', error = false) {
  ui.status.textContent = message;
  ui.status.dataset.error = String(error);
}

function displayError(error: unknown) {
  notify(error instanceof PanelError ? error.message : t.captureFailed, true);
}

function roleLabel(role: string) {
  return t.roleLabels[role] ?? role;
}

function viewDimensions(view: CapturedView) {
  return `${view.snapshot.context.width} × ${view.snapshot.context.height}`;
}

function markdown(): string {
  const primary = views[0];
  if (!primary) return '';
  return exportDesign(primary.analysis, {
    name: ui.name.value.trim() || t.sourcePlaceholder,
    additional: views.slice(1).map((view) => view.analysis),
    colorOverrides: overrides,
  });
}

function make<K extends keyof HTMLElementTagNameMap>(tag: K, content?: string, className?: string) {
  const node = document.createElement(tag);
  if (content) node.textContent = content;
  if (className) node.className = className;
  return node;
}

function makeSectionHeader(iconMarkup: string, title: string, count?: number, trailing?: HTMLElement) {
  const heading = make('div', undefined, 'section-heading');
  const left = make('div', undefined, 'section-title');
  const iconWrap = make('span', undefined, 'section-icon');
  iconWrap.innerHTML = iconMarkup;
  left.append(iconWrap, make('h2', title));
  if (count !== undefined && count > 0) {
    left.append(make('span', String(count), 'section-count'));
  }
  heading.append(left);
  if (trailing) heading.append(trailing);
  return heading;
}

function fontFamilyCategory(family: string): 'mono' | 'serif' | 'sans' {
  const lower = family.toLowerCase();
  if (/mono|consolas|courier|menlo|fira code|jetbrains/.test(lower)) return 'mono';
  if (/\bserif\b|georgia|times|garamond|palatino|songti|mincho/.test(lower) && !/sans-serif/.test(lower)) return 'serif';
  return 'sans';
}

function presentPalette(view: CapturedView) {
  const section = make('section', undefined, 'panel-section');
  section.dataset.section = 'palette';
  const palette = view.analysis.palette;
  if (palette.length === 0) {
    section.append(makeSectionHeader(icons.palette, t.palette), make('p', t.noPalette, 'hint'));
    return section;
  }
  const colors = new Set(palette.map(({ value }) => value));
  for (const sample of view.snapshot.samples) {
    if (colors.size >= 30) break;
    for (const rawColor of [sample.backgroundColor, sample.color, sample.borderColor, sample.fill]) {
      const color = normalizeDesignColor(rawColor);
      if (color && colors.size < 30) colors.add(color);
    }
  }
  const reset = make('button', undefined, 'reset-colors');
  reset.type = 'button';
  reset.id = 'reset-colors';
  const resetIcon = make('span', undefined, 'btn-icon');
  resetIcon.innerHTML = icons.reset;
  reset.append(resetIcon, make('span', t.resetColors));

  section.append(makeSectionHeader(icons.palette, t.palette, palette.length, reset));

  const card = make('div', undefined, 'palette');
  const strip = make('div', undefined, 'palette-strip');
  strip.setAttribute('aria-hidden', 'true');
  card.append(strip);

  const updateSwatches: Array<() => void> = [];
  const ordered = palette.filter(({ role }) => role === 'primary').concat(palette.filter(({ role }) => role !== 'primary'));
  for (const entry of ordered) {
    const colorRole = roleLabel(entry.role);
    const segment = make('span', undefined, 'palette-segment');
    if (entry.role === 'primary') segment.dataset.primary = 'true';
    strip.append(segment);

    const label = make('label', undefined, 'swatch-item');
    label.dataset.colorRole = entry.role;
    const swatch = make('span', undefined, 'swatch');
    const details = make('span', undefined, 'swatch-details');
    const basis = make('span', undefined, 'swatch-basis');
    basis.title = entry.basis;
    details.append(make('span', colorRole, 'swatch-role'), basis);

    const selectWrap = make('span', undefined, 'select-wrap');
    const select = make('select');
    select.setAttribute('aria-label', t.swatchRole(colorRole));
    const current = overrides[entry.role] ?? entry.value;
    for (const value of new Set([current, entry.value, ...colors])) {
      const option = make('option', value);
      option.value = value;
      select.append(option);
    }
    const chevron = make('span', undefined, 'select-chevron');
    chevron.setAttribute('aria-hidden', 'true');
    chevron.innerHTML = icons.chevronDown;
    selectWrap.append(select, chevron);

    const update = () => {
      const color = overrides[entry.role] ?? entry.value;
      const edited = color !== entry.value;
      select.value = color;
      swatch.style.backgroundColor = color;
      segment.style.backgroundColor = color;
      label.dataset.edited = String(edited);
      basis.dataset.source = edited ? 'edited' : entry.evidence;
      basis.textContent = edited ? t.editedColor : entry.evidence === 'declared' ? t.cssColor : t.sampledColor;
    };
    update();
    updateSwatches.push(update);
    select.addEventListener('change', () => {
      const color = normalizeDesignColor(select.value);
      if (!color) return;
      if (color === entry.value) delete overrides[entry.role];
      else overrides[entry.role] = color;
      update();
      reset.hidden = !card.querySelector('[data-edited="true"]');
      ui.preview.value = markdown();
    });
    label.append(swatch, details, selectWrap);
    card.append(label);
  }
  reset.hidden = !card.querySelector('[data-edited="true"]');
  reset.addEventListener('click', () => {
    const editedControl = card.querySelector<HTMLSelectElement>('[data-edited="true"] select');
    overrides = {};
    updateSwatches.forEach((update) => update());
    reset.hidden = true;
    ui.preview.value = markdown();
    editedControl?.focus();
  });
  section.append(card);
  return section;
}

function presentTypography(entries: TypographyEntry[]) {
  const items = entries.slice(0, 5);
  const section = make('section', undefined, 'panel-section');
  section.dataset.section = 'typography';
  section.append(makeSectionHeader(icons.typography, t.typography, items.length));
  if (items.length === 0) {
    section.append(make('p', t.noType, 'hint'));
    return section;
  }
  const list = make('ul', undefined, 'token-list type-list');
  for (const item of items) {
    const row = make('li', undefined, 'token-row type-row');
    const specimen = make('span', 'Aa', 'type-specimen');
    specimen.dataset.family = fontFamilyCategory(item.fontFamily);
    if (item.fontWeight !== null) specimen.style.fontWeight = String(item.fontWeight);
    specimen.setAttribute('aria-hidden', 'true');

    const main = make('div', undefined, 'token-main');
    main.append(
      make('strong', roleLabel(item.role), 'token-role'),
      make('span', item.fontFamily, 'token-sub'),
    );

    const metrics = make('div', undefined, 'token-metrics');
    metrics.append(make('span', item.fontSize, 'metric-primary'));
    const extra = item.fontWeight !== null && item.lineHeight
      ? `${item.fontWeight} / ${item.lineHeight}`
      : item.fontWeight !== null
        ? `w${item.fontWeight}`
        : item.lineHeight
          ? `lh ${item.lineHeight}`
          : '';
    if (extra) metrics.append(make('span', extra, 'metric-sub'));

    row.append(specimen, main, metrics);
    list.append(row);
  }
  section.append(list);
  return section;
}

function presentLayout(entries: LayoutEntry[]) {
  const items = entries.slice(0, 5);
  const section = make('section', undefined, 'panel-section');
  section.dataset.section = 'layout';
  section.append(makeSectionHeader(icons.layout, t.layout, items.length));
  if (items.length === 0) {
    section.append(make('p', t.noLayout, 'hint'));
    return section;
  }
  const list = make('ul', undefined, 'token-list layout-list');
  for (const item of items) {
    const row = make('li', undefined, 'token-row layout-row');
    row.append(make('strong', roleLabel(item.role), 'token-role'));
    const tags = make('div', undefined, 'pill-group');
    if (item.display) tags.append(make('span', item.display, 'pill pill-code'));
    tags.append(make('span', `${Math.round(item.width)}px`, 'pill'));
    if (item.columns !== null) tags.append(make('span', t.layoutColumns(item.columns), 'pill pill-accent'));
    row.append(tags);
    list.append(row);
  }
  section.append(list);
  return section;
}

function presentMotion(allViews: CapturedView[]) {
  const allMotion: Array<{ item: MotionSample; view: CapturedView }> = allViews.flatMap((view) =>
    view.analysis.motion.map((item) => ({ item, view })),
  );
  allMotion.sort((left, right) => Number(right.item.evidence === 'observed') - Number(left.item.evidence === 'observed'));
  const shown = allMotion.slice(0, 6);

  const section = make('section', undefined, 'panel-section');
  section.dataset.section = 'motion';
  section.append(makeSectionHeader(icons.motion, t.motion, allMotion.length));
  if (shown.length === 0) {
    section.append(make('p', t.noMotion, 'hint'));
    return section;
  }
  const list = make('ul', undefined, 'token-list motion-list');
  for (const { item, view } of shown) {
    const row = make('li', undefined, 'token-row motion-row');
    const top = make('div', undefined, 'motion-top');
    const left = make('div', undefined, 'motion-title');
    left.append(make('strong', roleLabel(item.role), 'token-role'));
    const badge = make('span', item.evidence === 'observed' ? t.observed : t.declared, 'evidence-badge');
    badge.dataset.evidence = item.evidence;
    left.append(badge);
    top.append(left);
    if (item.durationMs !== null) {
      top.append(make('span', `${Math.round(item.durationMs)}ms`, 'metric-primary'));
    }
    row.append(top);

    const details = [
      item.properties.join(', '),
      allViews.length > 1 ? viewDimensions(view) : '',
    ].filter(Boolean).join(' · ');
    if (details) row.append(make('span', details, 'token-sub motion-props'));
    list.append(row);
  }
  section.append(list);
  if (allMotion.length > shown.length) {
    section.append(make('p', t.extraCount(allMotion.length - shown.length), 'hint hint-trailing'));
  }
  return section;
}

function renderResults() {
  const primary = views[0];
  ui.results.hidden = !primary;
  ui.actions.hidden = !primary;
  if (!primary) {
    ui.summary.replaceChildren();
    ui.preview.value = '';
    return;
  }
  const analysis = primary.analysis;
  ui.summary.replaceChildren(
    presentPalette(primary),
    presentTypography(analysis.typography),
    presentLayout(analysis.layout),
    presentMotion(views),
  );
  setMode(mode);
}

function setMode(next: typeof mode) {
  mode = next;
  ui.summary.hidden = next !== 'summary';
  ui.markdown.hidden = next !== 'markdown';
  ui.summaryToggle.setAttribute('aria-selected', String(next === 'summary'));
  ui.markdownToggle.setAttribute('aria-selected', String(next === 'markdown'));
  ui.summaryToggle.tabIndex = next === 'summary' ? 0 : -1;
  ui.markdownToggle.tabIndex = next === 'markdown' ? 0 : -1;
  if (next === 'markdown') ui.preview.value = markdown();
}

function renderControls() {
  const primary = views[0];
  const isRecording = Boolean(recording);
  ui.captureCard.dataset.state = isRecording ? 'recording' : primary ? 'ready' : 'empty';
  ui.captureCard.dataset.recording = String(isRecording);
  ui.heroEmblem.hidden = Boolean(primary);
  ui.emptyPillars.hidden = Boolean(primary);
  ui.context.hidden = !primary;
  ui.capture.hidden = isRecording;
  ui.compare.hidden = !primary || isRecording;
  ui.record.hidden = !primary;
  ui.capture.disabled = busy;
  ui.captureLabel.textContent = primary ? t.recapture : t.capture;
  ui.captureIcon.innerHTML = primary ? icons.refresh : icons.scan;
  ui.compare.disabled = busy;
  ui.record.disabled = busy || Boolean(recording?.finishing);
  ui.record.classList.toggle('stop', isRecording);
  ui.recordLabel.textContent = recording?.finishing ? t.finishing : isRecording ? t.stop : t.record;
  ui.recordIcon.innerHTML = isRecording ? icons.stop : icons.record;
  ui.title.textContent = isRecording ? t.recordingTitle : primary ? t.readyTitle : t.emptyTitle;
  ui.description.hidden = Boolean(primary);
  ui.timer.hidden = !recording || recording.finishing;
  updateTimer();
  if (!primary) return;
  ui.contextHeading.textContent = `${viewDimensions(primary)} · ${t.showContext}`;
  const coverage = primary.snapshot.coverage;
  const context = primary.snapshot.context;
  const details = [t.elementCount(coverage.sampled), context.preferredTheme === 'dark' ? t.dark : t.light];
  if (context.reducedMotion) details.push(t.reduced);
  if (coverage.partial) details.push(t.limited);
  if (coverage.omittedFrames > 0) details.push(t.frames(coverage.omittedFrames));
  if (views.length > 1) details.push(`${t.comparison(views.length - 1)} (${views.slice(1).map(viewDimensions).join(', ')})`);
  ui.contextDetails.replaceChildren(...details.map((item) => make('li', item)));
}

function updateTimer() {
  if (!recording || recording.finishing) return;
  const remaining = Math.max(0, Math.ceil((recording.end - Date.now()) / 1000));
  const time = t.recordingTime(remaining);
  if (ui.timer.textContent !== time) ui.timer.textContent = time;
}

async function queryActiveTab(): Promise<chrome.tabs.Tab | undefined> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

async function requireActiveTab(): Promise<number> {
  const tab = await queryActiveTab();
  if (tab?.id === undefined || !tab.url) throw new PanelError(t.needPermission);
  const url = new URL(tab.url);
  if ((url.protocol !== 'http:' && url.protocol !== 'https:') || url.hostname === 'chromewebstore.google.com') {
    throw new PanelError(t.restricted);
  }
  currentTab = tab.id;
  return tab.id;
}

async function inject(tabId: number): Promise<PageTarget> {
  try {
    const [frame] = await chrome.scripting.executeScript({
      target: { tabId },
      files: ['collector.js'],
    });
    if (!frame?.documentId) throw new Error('Missing document ID.');
    return { tabId, documentId: frame.documentId };
  } catch {
    throw new PanelError(t.needPermission);
  }
}

async function request<T extends CaptureRequest['type']>(
  target: PageTarget,
  message: CaptureRequest & { type: T },
): Promise<Extract<CaptureReply, { ok: true; type: T }>> {
  const reply = await chrome.tabs.sendMessage(target.tabId, message, { documentId: target.documentId }) as CaptureReply | undefined;
  if (!reply?.ok || reply.type !== message.type) throw new PanelError(t.captureFailed);
  return reply as Extract<CaptureReply, { ok: true; type: T }>;
}

function createView(snapshot: CaptureSnapshot, target: PageTarget): CapturedView {
  return { snapshot, target, analysis: analyzeSnapshot(snapshot) };
}

function sameViewport(left: CaptureSnapshot['context'], right: CaptureSnapshot['context']) {
  return left.width === right.width && left.height === right.height &&
    left.preferredTheme === right.preferredTheme && left.reducedMotion === right.reducedMotion;
}

async function capture(append: boolean) {
  if (busy || recording) return;
  const attempt = ++generation;
  busy = true;
  notify(t.capturePending);
  renderControls();
  try {
    const tabId = await requireActiveTab();
    const target = await inject(tabId);
    const { snapshot } = await request(target, { type: 'capture' });
    const active = await queryActiveTab();
    if (generation !== attempt) return;
    if (active?.id !== tabId) throw new PanelError(t.stale);
    if (snapshot.samples.length === 0) throw new PanelError(t.noSamples);
    const next = createView(snapshot, target);
    const primary = views[0];
    const canAppend = append && primary?.target.tabId === tabId &&
      primary.target.documentId === target.documentId && primary.snapshot.documentKey === snapshot.documentKey;
    if (canAppend) {
      const prior = views.findIndex((view) => sameViewport(view.snapshot.context, snapshot.context));
      if (prior >= 0) {
        next.snapshot.motion = [...views[prior].snapshot.motion, ...snapshot.motion];
        next.analysis = analyzeSnapshot(next.snapshot);
        next.snapshot.motion = next.analysis.motion;
        views[prior] = next;
        if (prior === 0) {
          for (const role of Object.keys(overrides)) {
            const color = next.analysis.palette.find((entry) => entry.role === role);
            if (!color || color.value === overrides[role]) delete overrides[role];
          }
        }
        notify(t.sameViewport);
      } else {
        const atLimit = views.length === maxViews;
        views = atLimit ? [primary, ...views.slice(2), next] : [...views, next];
        notify(atLimit ? t.replacedViewport : t.added);
      }
    } else {
      if (primary && primary.target.documentId !== target.documentId) ui.name.value = '';
      views = [next];
      overrides = {};
      notify(append ? t.captureChanged : t.captured(snapshot.coverage.sampled));
    }
    renderResults();
  } catch (error) {
    if (generation === attempt) displayError(error);
  } finally {
    if (generation === attempt) {
      busy = false;
      renderControls();
    }
  }
}

async function finishRecording() {
  const session = recording;
  if (!session || session.finishing) return;
  session.finishing = true;
  window.clearInterval(session.timer);
  renderControls();
  try {
    const result = await request(session.view.target, { type: 'stop-recording' });
    if (recording !== session) return;
    if (result.documentKey !== session.view.snapshot.documentKey) throw new PanelError(t.newRecording);
    if (!sameViewport(session.view.snapshot.context, result.context)) throw new PanelError(t.recordingViewport);
    const recorded = result.motion.filter((item) => item.evidence === 'observed');
    session.view.snapshot.motion = [...session.view.snapshot.motion, ...recorded];
    session.view.analysis = analyzeSnapshot(session.view.snapshot);
    session.view.snapshot.motion = session.view.analysis.motion;
    notify(t.recorded(recorded.length));
    renderResults();
  } catch (error) {
    if (recording === session) displayError(error);
  } finally {
    if (recording === session) {
      recording = undefined;
      renderControls();
    }
  }
}

async function startRecording() {
  const primary = views[0];
  if (!primary || busy || recording) return;
  const attempt = ++generation;
  busy = true;
  notify();
  renderControls();
  try {
    const tabId = await requireActiveTab();
    const target = await inject(tabId);
    if (target.documentId !== primary.target.documentId) throw new PanelError(t.newRecording);
    const result = await request(target, { type: 'start-recording', durationMs: 8000 });
    if (generation !== attempt || result.documentKey !== primary.snapshot.documentKey) {
      void request(target, { type: 'stop-recording' }).catch(() => {});
      if (generation === attempt) throw new PanelError(t.newRecording);
      return;
    }
    const view = views.find((captured) => sameViewport(captured.snapshot.context, result.context));
    if (!view) {
      void request(target, { type: 'stop-recording' }).catch(() => {});
      throw new PanelError(t.recordingViewport);
    }
    recording = {
      view,
      end: Date.now() + result.durationMs,
      timer: window.setInterval(() => {
        if (recording && recording.end <= Date.now()) void finishRecording();
        else updateTimer();
      }, 250),
      finishing: false,
    };
    notify(t.recording);
  } catch (error) {
    if (generation === attempt) displayError(error);
  } finally {
    if (generation === attempt) {
      busy = false;
      renderControls();
    }
  }
}

function resetForNavigation() {
  generation++;
  busy = false;
  if (recording) {
    window.clearInterval(recording.timer);
    void request(recording.view.target, { type: 'stop-recording' }).catch(() => {});
  }
  recording = undefined;
  views = [];
  overrides = {};
  mode = 'summary';
  ui.name.value = '';
  ui.context.open = false;
  renderResults();
  renderControls();
  notify();
}

function download(filename: string, data: string, type: string) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const link = make('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  notify(t.downloaded);
}

ui.capture.addEventListener('click', () => void capture(false));
ui.compare.addEventListener('click', () => void capture(true));
ui.record.addEventListener('click', () => {
  if (recording) void finishRecording();
  else void startRecording();
});
ui.summaryToggle.addEventListener('click', () => setMode('summary'));
ui.markdownToggle.addEventListener('click', () => setMode('markdown'));
ui.viewTabs.addEventListener('keydown', (event) => {
  let next: typeof mode;
  if (event.key === 'Home') next = 'summary';
  else if (event.key === 'End') next = 'markdown';
  else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') next = mode === 'summary' ? 'markdown' : 'summary';
  else return;
  event.preventDefault();
  setMode(next);
  (next === 'summary' ? ui.summaryToggle : ui.markdownToggle).focus();
});
ui.name.addEventListener('input', () => { if (mode === 'markdown') ui.preview.value = markdown(); });
element('download').addEventListener('click', () => download('DESIGN.md', markdown(), 'text/markdown;charset=utf-8'));
element('json').addEventListener('click', () => {
  download('capture.json', exportCapture(views.map((view) => view.snapshot)), 'application/json');
});
element('copy').addEventListener('click', async () => {
  const attempt = generation;
  try {
    await navigator.clipboard.writeText(markdown());
    if (generation === attempt) notify(t.copied);
  } catch {
    if (generation !== attempt) return;
    setMode('markdown');
    ui.preview.focus();
    ui.preview.select();
    notify(t.copyFailed, true);
  }
});

chrome.tabs.onActivated.addListener(({ tabId }) => {
  if (currentTab === undefined || currentTab === tabId) return;
  void queryActiveTab().then((tab) => {
    if (tab?.id !== tabId || tabId === currentTab) return;
    resetForNavigation();
    currentTab = tabId;
  }).catch(() => {});
});
chrome.tabs.onUpdated.addListener((tabId, change) => {
  if (tabId === currentTab && (change.status === 'loading' || change.url !== undefined)) resetForNavigation();
});
chrome.tabs.onRemoved.addListener((tabId) => {
  if (tabId === currentTab) {
    resetForNavigation();
    currentTab = undefined;
  }
});
