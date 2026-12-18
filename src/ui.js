import { t } from './i18n.js';

export function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') node.className = v;
    else if (k === 'html') node.innerHTML = v;
    else if (k.startsWith('on') && typeof v === 'function') {
      node.addEventListener(k.slice(2).toLowerCase(), v);
    } else if (v !== false && v !== null && v !== undefined) {
      node.setAttribute(k, v);
    }
  }
  for (const c of children.flat()) {
    if (c === null || c === undefined || c === false) continue;
    node.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
  }
  return node;
}

/* ---------- Toast ---------- */
let toastContainer;
export function toast(message, type = 'info') {
  if (!toastContainer) {
    toastContainer = el('div', { class: 'toast-container' });
    document.body.appendChild(toastContainer);
  }
  const node = el('div', { class: `toast toast-${type}` }, message);
  toastContainer.appendChild(node);
  setTimeout(() => node.remove(), 3500);
}

/* ---------- Loader ---------- */
export function loader() {
  return el('div', { class: 'loader' }, el('div', { class: 'spinner' }));
}

/* ---------- Empty state ---------- */
export function emptyState(message = t.no_data) {
  return el('div', { class: 'empty-state' },
    el('div', { class: 'icon' }, '📭'),
    el('p', {}, message)
  );
}

/* ---------- Stat card ---------- */
export function statCard(label, value, icon = '📊') {
  return el('div', { class: 'stat-card' },
    el('div', { class: 'stat-icon' }, icon),
    el('div', { class: 'stat-label' }, label),
    el('div', { class: 'stat-value' }, String(value ?? 0))
  );
}

/* ---------- Modal ---------- */
export function openModal({ title, body, footer }) {
  const backdrop = el('div', { class: 'modal-backdrop' });
  const close = () => backdrop.remove();

  const modal = el('div', { class: 'modal' },
    el('div', { class: 'modal-header' },
      el('div', { class: 'modal-title' }, title),
      el('button', { class: 'modal-close', onClick: close }, '×')
    ),
    el('div', { class: 'modal-body' }, body),
    footer ? el('div', { class: 'modal-footer' }, footer) : null
  );

  backdrop.appendChild(modal);
  backdrop.addEventListener('click', (e) => { if (e.target === backdrop) close(); });
  document.body.appendChild(backdrop);
  return { close, modal };
}

/* ---------- Confirm dialog ---------- */
export function confirmDialog(message = t.confirm_delete) {
  return new Promise((resolve) => {
    const footer = el('div', { class: 'flex gap-2' },
      el('button', { class: 'btn btn-secondary', onClick: () => { m.close(); resolve(false); } }, t.cancel),
      el('button', { class: 'btn btn-danger', onClick: () => { m.close(); resolve(true); } }, t.delete)
    );
    const m = openModal({ title: t.confirm_delete, body: el('p', {}, message), footer });
  });
}

/* ---------- Data table ---------- */
export function dataTable(columns, rows, onRowAction) {
  if (!rows || rows.length === 0) return emptyState();

  const thead = el('thead', {},
    el('tr', {}, ...columns.map((c) => el('th', {}, c.label)),
      onRowAction ? el('th', {}, t.actions) : null
    )
  );

  const tbody = el('tbody', {},
    ...rows.map((row) =>
      el('tr', {},
        ...columns.map((c) => el('td', {}, c.render ? c.render(row) : (row[c.key] ?? '—'))),
        onRowAction ? el('td', {}, ...onRowAction(row)) : null
      )
    )
  );

  return el('div', { class: 'table-wrap' },
    el('table', { class: 'data-table' }, thead, tbody)
  );
}

/* ---------- Badge ---------- */
export function badge(text, variant = 'muted') {
  return el('span', { class: `badge badge-${variant}` }, text);
}

/* ---------- Field helpers ---------- */
export function field(label, input) {
  return el('div', { class: 'form-group' },
    el('label', { class: 'form-label' }, label),
    input
  );
}

export function input(attrs = {}) {
  return el('input', { class: 'form-input', ...attrs });
}

export function select(options, attrs = {}) {
  const node = el('select', { class: 'form-select', ...attrs });
  for (const opt of options) {
    node.appendChild(el('option', { value: opt.value }, opt.label));
  }
  return node;
}

export function textarea(attrs = {}) {
  return el('textarea', { class: 'form-textarea', ...attrs });
}