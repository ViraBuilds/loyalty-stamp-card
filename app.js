(() => {
'use strict';
const KEY = 'loyalty_stamp_card_v1';
const ALPHA = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const THEMES = { espresso: '#9A3412', matcha: '#166534', cobalt: '#1D4ED8', berry: '#9D174D', charcoal: '#1F2937' };
const clampN = v => { const n = parseInt(v, 10); return Number.isFinite(n) ? Math.min(12, Math.max(5, n)) : 8; };
const hexCol = (v, fb = '#9A3412') => typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v.trim()) ? v.trim().toUpperCase() : fb;
const norm = s => (typeof s === 'string' ? s.trim().toUpperCase() : '');
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
function prefixFor(name) {
  const w = String(name || '').toUpperCase().replace(/[^A-Z0-9\s]/g, ' ').trim().split(/\s+/).filter(Boolean);
  if (w.length >= 2) return w.slice(0, 3).map(x => x[0]).join('');
  if (w.length === 1 && w[0].length >= 2) return w[0].slice(0, 3);
  return 'LSC';
}
function genCode(list, biz, rng = Math.random, max = 200) {
  const used = new Set((list || []).map(c => norm(c.code)));
  const pfx = prefixFor(biz);
  for (let i = 0; i < max; i++) {
    let s = '';
    for (let j = 0; j < 4; j++) s += ALPHA[Math.min(ALPHA.length - 1, Math.max(0, Math.floor(rng() * ALPHA.length)))];
    const code = pfx + '-' + s;
    if (!used.has(code)) return code;
  }
  throw new Error('Could not generate unique code.');
}
function defSettings(o = {}) {
  const t = THEMES[o.accentTheme] ? o.accentTheme : (o.accentTheme === 'custom' ? 'custom' : 'espresso');
  return {
    businessName: typeof o.businessName === 'string' ? o.businessName.slice(0, 60) : 'Northside Roasters',
    rewardText: typeof o.rewardText === 'string' ? o.rewardText.slice(0, 80) : 'Free regular coffee or pastry',
    stampsNeeded: clampN(o.stampsNeeded !== undefined ? o.stampsNeeded : 8),
    accentTheme: t,
    accentColor: hexCol(o.accentColor, THEMES[t] || '#9A3412'),
    termsNote: typeof o.termsNote === 'string' ? o.termsNote.slice(0, 120) : 'One stamp per visit. Valid in-store only.'
  };
}
function sampleState(now = new Date().toISOString()) {
  return {
    version: 1, isSampleData: true, settings: defSettings(), customers: [
      { id: 'smp-1', code: 'NR-7K4M', name: 'Maya Lin (Sample)', stamps: 8, rewardsRedeemed: 1, lifetimeStamps: 16, createdAt: now, updatedAt: now },
      { id: 'smp-2', code: 'NR-3P9W', name: 'David Okafor (Sample)', stamps: 6, rewardsRedeemed: 0, lifetimeStamps: 6, createdAt: now, updatedAt: now },
      { id: 'smp-3', code: 'NR-8B2X', name: 'Samira Patel (Sample)', stamps: 2, rewardsRedeemed: 2, lifetimeStamps: 18, createdAt: now, updatedAt: now }
    ]
  };
}
function emptyState(o = {}) {
  return {
    version: 1, isSampleData: false,
    settings: defSettings({ businessName: o.businessName || '', rewardText: o.rewardText || '', stampsNeeded: o.stampsNeeded || 8, accentTheme: o.accentTheme || 'espresso', accentColor: o.accentColor || '#9A3412', termsNote: o.termsNote || '' }),
    customers: []
  };
}
function addCustomer(st, name = '', rng = Math.random, now = new Date().toISOString()) {
  const code = genCode(st.customers, st.settings.businessName, rng);
  const c = { id: 'c-' + Date.now().toString(36) + '-' + Math.floor(rng() * 1e6).toString(36), code, name: typeof name === 'string' ? name.trim().slice(0, 60) : '', stamps: 0, rewardsRedeemed: 0, lifetimeStamps: 0, createdAt: now, updatedAt: now };
  return { ok: true, state: { ...st, customers: [c, ...st.customers] }, customer: c };
}
function stampByCode(st, raw, now = new Date().toISOString()) {
  const code = norm(raw);
  if (!code) return { ok: false, error: 'Enter a customer code.' };
  const i = st.customers.findIndex(c => norm(c.code) === code);
  if (i < 0) return { ok: false, error: `Unknown code "${code}".` };
  const t = st.customers[i], need = clampN(st.settings.stampsNeeded);
  if (t.stamps >= need) return { ok: false, alreadyFull: true, customer: t, error: `Card ${t.code} is full (${t.stamps}/${need}). Redeem first.` };
  const upd = { ...t, stamps: t.stamps + 1, lifetimeStamps: t.lifetimeStamps + 1, updatedAt: now };
  const list = st.customers.slice(); list[i] = upd;
  return { ok: true, state: { ...st, customers: list }, customer: upd, isFull: upd.stamps >= need };
}
function redeemReward(st, keyRaw, now = new Date().toISOString()) {
  const k = norm(keyRaw);
  if (!k) return { ok: false, error: 'No customer selected.' };
  const i = st.customers.findIndex(c => norm(c.code) === k || norm(c.id) === k);
  if (i < 0) return { ok: false, error: 'Customer not found.' };
  const t = st.customers[i], need = clampN(st.settings.stampsNeeded);
  if (t.stamps < need) return { ok: false, notFull: true, customer: t, error: `Cannot redeem ${t.code}: ${t.stamps}/${need} stamps (incomplete or already redeemed).` };
  const upd = { ...t, stamps: 0, rewardsRedeemed: t.rewardsRedeemed + 1, updatedAt: now };
  const list = st.customers.slice(); list[i] = upd;
  return { ok: true, state: { ...st, customers: list }, customer: upd };
}
function delCustomer(st, keyRaw) {
  const k = norm(keyRaw), i = st.customers.findIndex(c => norm(c.code) === k || norm(c.id) === k);
  if (i < 0) return { ok: false, error: 'Customer not found.' };
  return { ok: true, state: { ...st, customers: st.customers.filter((_, x) => x !== i) }, removed: st.customers[i] };
}
function getTotals(st) {
  let stampsIssued = 0, rewardsRedeemed = 0;
  for (const c of st.customers || []) { stampsIssued += +c.lifetimeStamps || 0; rewardsRedeemed += +c.rewardsRedeemed || 0; }
  return { totalCustomers: (st.customers || []).length, stampsIssued, rewardsRedeemed };
}
const csvCell = v => { const s = v == null ? '' : String(v); return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
function exportCsv(st) {
  const need = clampN(st.settings.stampsNeeded);
  const rows = [['Code', 'Name', 'Current Stamps', 'Stamps Needed', 'Status', 'Rewards Redeemed', 'Lifetime Stamps', 'Created At', 'Updated At'].map(csvCell).join(',')];
  for (const c of st.customers) {
    rows.push([c.code, c.name || '', c.stamps, need, c.stamps >= need ? 'Ready to Redeem' : 'In Progress', c.rewardsRedeemed, c.lifetimeStamps, c.createdAt || '', c.updatedAt || ''].map(csvCell).join(','));
  }
  return rows.join('\r\n');
}
function exportJson(st, now = new Date().toISOString()) {
  return JSON.stringify({ app: 'loyalty-stamp-card', version: 1, exportedAt: now, state: { version: 1, isSampleData: !!st.isSampleData, settings: defSettings(st.settings), customers: (st.customers || []).map(c => ({ id: String(c.id), code: norm(c.code), name: String(c.name || ''), stamps: +c.stamps || 0, rewardsRedeemed: +c.rewardsRedeemed || 0, lifetimeStamps: +c.lifetimeStamps || 0, createdAt: String(c.createdAt || now), updatedAt: String(c.updatedAt || now) })) } }, null, 2);
}
function importJson(txt) {
  if (typeof txt !== 'string' || !txt.trim()) return { ok: false, error: 'Empty file.' };
  let p; try { p = JSON.parse(txt); } catch (_) { return { ok: false, error: 'Invalid JSON.' }; }
  if (!p || typeof p !== 'object' || Array.isArray(p)) return { ok: false, error: 'Backup must be a JSON object.' };
  const cand = p.state && typeof p.state === 'object' ? p.state : p;
  if (!cand.settings || typeof cand.settings !== 'object' || !Array.isArray(cand.customers)) return { ok: false, error: 'Missing settings or customers.' };
  const n = Number(cand.settings.stampsNeeded);
  if (!Number.isInteger(n) || n < 5 || n > 12) return { ok: false, error: 'stampsNeeded must be 5-12.' };
  if (typeof cand.settings.businessName !== 'string' || typeof cand.settings.rewardText !== 'string') return { ok: false, error: 'Invalid settings.' };
  const seen = new Set(), out = [], fb = new Date().toISOString();
  for (let i = 0; i < cand.customers.length; i++) {
    const x = cand.customers[i];
    if (!x || typeof x !== 'object') return { ok: false, error: `Bad customer #${i + 1}.` };
    const code = norm(x.code);
    if (!/^[A-Z0-9-]{3,20}$/.test(code)) return { ok: false, error: `Bad code #${i + 1}.` };
    if (seen.has(code)) return { ok: false, error: `Duplicate code "${code}".` };
    seen.add(code);
    const st = Number(x.stamps), rd = Number(x.rewardsRedeemed), lt = x.lifetimeStamps !== undefined ? Number(x.lifetimeStamps) : st;
    if (!Number.isInteger(st) || st < 0 || !Number.isInteger(rd) || rd < 0 || !Number.isInteger(lt) || lt < st) return { ok: false, error: `Bad counts for "${code}".` };
    out.push({ id: typeof x.id === 'string' && x.id.trim() ? x.id.trim() : `imp-${i + 1}-${code}`, code, name: typeof x.name === 'string' ? x.name.trim().slice(0, 60) : '', stamps: st, rewardsRedeemed: rd, lifetimeStamps: lt, createdAt: typeof x.createdAt === 'string' ? x.createdAt : fb, updatedAt: typeof x.updatedAt === 'string' ? x.updatedAt : fb });
  }
  return { ok: true, state: { version: 1, isSampleData: !!cand.isSampleData, settings: defSettings(cand.settings), customers: out } };
}
function buildQr(code) {
  const fn = typeof globalThis !== 'undefined' ? globalThis.qrcode : undefined;
  if (typeof fn === 'function') {
    try {
      const q = fn(0, 'M'); q.addData(code); q.make();
      const n = q.getModuleCount(); let d = '';
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c},${r}h1v1h-1z`;
      return { mode: 'qr', html: `<svg class="qr-svg" viewBox="-2 -2 ${n + 4} ${n + 4}" role="img" aria-label="QR ${esc(code)}"><rect x="-2" y="-2" width="${n + 4}" height="${n + 4}" fill="#fff"/><path d="${d}" fill="#111827"/></svg>` };
    } catch (_) {}
  }
  return { mode: 'fallback', html: `<div class="qr-fb" aria-label="Code ${esc(code)}"><span>CODE</span><strong>${esc(code)}</strong></div>` };
}
const api = { KEY, THEMES, clampN, hexCol, norm, prefixFor, genCode, defSettings, sampleState, emptyState, addCustomer, stampByCode, redeemReward, delCustomer, getTotals, exportCsv, exportJson, importJson, buildQr };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof document === 'undefined') return;
const $ = id => document.getElementById(id);
let state = load(), selId = state.customers[0] ? state.customers[0].id : null, qText = '', fMode = 'all', tTimer, onOk, lastEl;
function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) { const s = sampleState(); save(s); return s; }
    const r = importJson(raw);
    if (r.ok) return r.state;
  } catch (_) {}
  return sampleState();
}
function save(s = state) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); $('s-sav').textContent = 'Autosaved'; }
  catch (_) { $('s-sav').textContent = 'No storage'; }
}
function toast(msg, type = '') {
  const el = $('toast'); el.textContent = msg;
  el.className = `toast t-on ${type === 'ok' ? 't-ok' : type === 'err' ? 't-err' : ''}`;
  clearTimeout(tTimer); tTimer = setTimeout(() => { el.className = 'toast'; }, 4000);
}
function setMsg(msg, type = '') {
  const el = $('q-msg'); el.textContent = msg;
  el.className = `msg ${type ? 'msg-' + type : ''}`;
}
function cardHtml(c, pr = false) {
  const need = clampN(state.settings.stampsNeeded), got = Math.min(c.stamps, need), full = c.stamps >= need;
  const biz = state.settings.businessName.trim() || 'Loyalty Card', rew = state.settings.rewardText.trim() || 'Free reward', trm = state.settings.termsNote.trim();
  let cs = '';
  for (let i = 0; i < need; i++) {
    cs += i < got ? '<span class="sc sc-on" aria-hidden="true"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.6"><polyline points="20 6 9 17 4 12"/></svg></span>' : '<span class="sc sc-off" aria-hidden="true"></span>';
  }
  return `<article class="card ${pr ? 'card-pr' : ''} ${full ? 'card-full' : ''}" aria-label="Card ${esc(c.code)}"><div class="c-top"><div><p class="c-biz">${esc(biz)}</p><p class="c-rew">Reward: ${esc(rew)}</p></div><div class="c-qr">${buildQr(c.code).html}</div></div><div class="sgrid" role="img" aria-label="${got} of ${need} stamps">${cs}</div><div class="c-bot"><div><span class="c-name">${esc(c.name || 'Valued Customer')}</span><span class="c-code">${esc(c.code)}</span></div><div class="c-prog"><span>${got} / ${need}</span>${full ? '<span class="badge b-rdy">Ready</span>' : ''}</div></div>${trm ? `<p class="c-trm">${esc(trm)}</p>` : ''}</article>`;
}
function renderPreview() {
  const box = $('card-prev'), c = state.customers.find(x => x.id === selId) || state.customers[0];
  if (!c) { box.innerHTML = '<div class="empty"><strong>No stamp card selected</strong><p>Create a customer above to generate a code and QR card.</p></div>'; return; }
  selId = c.id;
  const full = c.stamps >= clampN(state.settings.stampsNeeded);
  box.innerHTML = `<div class="prev-wrap">${cardHtml(c, false)}</div><div class="prev-acts"><button type="button" class="b bp bs" data-a="stamp" data-c="${esc(c.code)}">+1 Stamp</button><button type="button" class="b ${full ? 'ba' : 'bo'} bs" data-a="redeem" data-c="${esc(c.code)}">Redeem Reward</button><button type="button" class="b bo bs" data-a="print1" data-i="${esc(c.id)}">Print Card</button></div>`;
}
function renderLedger() {
  const el = $('l-list'), need = clampN(state.settings.stampsNeeded), q = qText.trim().toLowerCase();
  if (!state.customers.length) { el.innerHTML = '<div class="empty"><strong>Ledger is empty</strong><p>Add your first customer above to issue a card.</p></div>'; return; }
  const list = state.customers.filter(c => (!q || c.code.toLowerCase().includes(q) || (c.name && c.name.toLowerCase().includes(q))) && (fMode === 'all' || (fMode === 'ready' ? c.stamps >= need : c.stamps < need)));
  if (!list.length) { el.innerHTML = '<div class="empty"><strong>No matching customers</strong><p>Clear your search or filter.</p></div>'; return; }
  el.innerHTML = list.map(c => {
    const full = c.stamps >= need, pct = Math.min(100, Math.round((c.stamps / need) * 100));
    return `<div class="l-row ${c.id === selId ? 'l-sel' : ''}"><div class="l-info"><div class="l-top"><button type="button" class="l-btn" data-a="sel" data-i="${esc(c.id)}">${esc(c.name || 'Unnamed customer')}</button><span class="c-pill">${esc(c.code)}</span>${full ? '<span class="badge b-rdy">Ready</span>' : ''}</div><div class="l-meta"><span><strong>${c.stamps}</strong> / ${need} stamps</span><span>Redeemed: <strong>${c.rewardsRedeemed}</strong></span><span>Issued: ${c.lifetimeStamps}</span></div><div class="track" aria-hidden="true"><div class="fill" style="width:${pct}%"></div></div></div><div class="l-acts"><button type="button" class="b bp bx" data-a="stamp" data-c="${esc(c.code)}">+1 Stamp</button><button type="button" class="b ${full ? 'ba' : 'bo'} bx" data-a="redeem" data-c="${esc(c.code)}">Redeem</button><button type="button" class="b bg bx" data-a="del" data-i="${esc(c.id)}" aria-label="Delete ${esc(c.code)}"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6m5 5v6m4-6v6"/></svg></button></div></div>`;
  }).join('');
}
function renderPrint(oneId = null) {
  const cards = oneId ? state.customers.filter(c => c.id === oneId) : state.customers;
  $('p-cards').innerHTML = cards.length ? `<div class="pgrid">${cards.map(c => cardHtml(c, true)).join('')}</div>` : '<p>No cards.</p>';
  const need = clampN(state.settings.stampsNeeded), biz = state.settings.businessName.trim() || 'Our Loyalty Program', rew = state.settings.rewardText.trim() || 'Free reward', trm = state.settings.termsNote.trim();
  let cs = '';
  for (let i = 1; i <= need; i++) cs += `<span class="p-circ" aria-hidden="true">${i}</span>`;
  $('p-poster').innerHTML = `<div class="poster"><div class="p-tag">LOYALTY STAMP CARD</div><h1 class="p-biz">${esc(biz)}</h1><p class="p-col">Collect <strong>${need} stamps</strong></p><div class="p-circs">${cs}</div><div class="p-rew"><span class="p-rlbl">YOUR REWARD</span><p class="p-rtxt">${esc(rew)}</p></div>${trm ? `<p class="p-trm">${esc(trm)}</p>` : ''}<p class="p-ftr">Ask at the counter for your stamp card or QR code.</p></div>`;
}
function renderAll() {
  const col = hexCol(state.settings.accentColor, '#9A3412'), r = parseInt(col.slice(1, 3), 16), g = parseInt(col.slice(3, 5), 16), b = parseInt(col.slice(5, 7), 16), rs = document.documentElement.style;
  rs.setProperty('--a', col); rs.setProperty('--as', `rgba(${r},${g},${b},.11)`); rs.setProperty('--ab', `rgba(${r},${g},${b},.28)`);
  if ($('s-biz').value !== state.settings.businessName) $('s-biz').value = state.settings.businessName;
  if ($('s-rew').value !== state.settings.rewardText) $('s-rew').value = state.settings.rewardText;
  $('s-num').value = String(clampN(state.settings.stampsNeeded)); $('s-col').value = col;
  if ($('s-trm').value !== state.settings.termsNote) $('s-trm').value = state.settings.termsNote;
  document.querySelectorAll('.sw').forEach(x => { const on = x.dataset.t === state.settings.accentTheme; x.setAttribute('aria-pressed', on ? 'true' : 'false'); x.classList.toggle('sw-on', on); });
  const tot = getTotals(state);
  $('st-cust').textContent = tot.totalCustomers; $('st-stmp').textContent = tot.stampsIssued; $('st-red').textContent = tot.rewardsRedeemed;
  $('smp-bar').hidden = !state.isSampleData;
  renderPreview(); renderLedger(); renderPrint();
}
function confirmDlg(t, m, lbl, danger, fn) {
  lastEl = document.activeElement; $('dlg-t').textContent = t; $('dlg-m').textContent = m;
  const ok = $('dlg-ok'); ok.textContent = lbl; ok.className = `b ${danger ? 'bd' : 'ba'}`;
  onOk = fn; $('dlg').hidden = false; ok.focus();
}
function closeDlg() { $('dlg').hidden = true; onOk = null; if (lastEl && lastEl.focus) lastEl.focus(); }
function doPrint(mode, oneId = null) {
  if (mode === 'cards' && !state.customers.length) return toast('Add a customer card first.', 'err');
  renderPrint(oneId); document.body.dataset.pr = mode;
  const done = () => { delete document.body.dataset.pr; renderPrint(null); window.removeEventListener('afterprint', done); };
  window.addEventListener('afterprint', done); window.print();
  setTimeout(() => { if (document.body.dataset.pr) done(); }, 900);
}
function doStamp(code) {
  const res = stampByCode(state, code);
  if (!res.ok) { setMsg(res.error, 'err'); return toast(res.error, 'err'); }
  state = res.state; selId = res.customer.id; save(); renderAll();
  const need = clampN(state.settings.stampsNeeded), m = res.isFull ? `Stamped ${res.customer.code} (${res.customer.stamps}/${need}) - Reward ready!` : `Stamped ${res.customer.code} (${res.customer.stamps}/${need}).`;
  setMsg(m, 'ok'); toast(m, 'ok');
}
function doRedeem(code) {
  const c = state.customers.find(x => norm(x.code) === norm(code));
  if (!c) return toast('Unknown customer code.', 'err');
  const need = clampN(state.settings.stampsNeeded);
  if (c.stamps < need) { const r = redeemReward(state, code); setMsg(r.error, 'err'); return toast(r.error, 'err'); }
  confirmDlg('Redeem Reward', `Redeem "${state.settings.rewardText || 'reward'}" for ${c.name || c.code}? Stamps reset ${c.stamps}/${need} -> 0.`, 'Confirm Redeem', false, () => {
    const r = redeemReward(state, c.code);
    if (!r.ok) { setMsg(r.error, 'err'); return toast(r.error, 'err'); }
    state = r.state; selId = r.customer.id; save(); renderAll();
    const m = `Redeemed ${r.customer.code}. Reset to 0/${need} (total: ${r.customer.rewardsRedeemed}).`;
    setMsg(m, 'ok'); toast(m, 'ok');
  });
}
function doDelete(id) {
  const c = state.customers.find(x => x.id === id); if (!c) return;
  confirmDlg('Delete Card', `Remove ${c.name || 'Unnamed'} (${c.code}) from ledger?`, 'Delete', true, () => {
    const r = delCustomer(state, id); if (!r.ok) return toast(r.error, 'err');
    state = r.state; if (selId === id) selId = state.customers[0] ? state.customers[0].id : null;
    save(); renderAll(); toast(`Deleted ${r.removed.code}.`);
  });
}
function dl(name, txt, mime) {
  const u = URL.createObjectURL(new Blob([txt], { type: mime })), a = document.createElement('a');
  a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 900);
}
document.addEventListener('DOMContentLoaded', () => {
  const sel = $('s-num');
  for (let i = 5; i <= 12; i++) { const o = document.createElement('option'); o.value = i; o.textContent = i + (i === 8 ? ' stamps (default)' : ' stamps'); sel.appendChild(o); }
  const upd = p => { state = { ...state, settings: defSettings({ ...state.settings, ...p }) }; save(); renderAll(); };
  $('s-biz').addEventListener('input', e => upd({ businessName: e.target.value }));
  $('s-rew').addEventListener('input', e => upd({ rewardText: e.target.value }));
  sel.addEventListener('change', e => upd({ stampsNeeded: e.target.value }));
  $('s-trm').addEventListener('input', e => upd({ termsNote: e.target.value }));
  $('s-col').addEventListener('input', e => upd({ accentTheme: 'custom', accentColor: e.target.value }));
  document.querySelectorAll('.sw').forEach(b => b.addEventListener('click', () => { const t = b.dataset.t; if (THEMES[t]) upd({ accentTheme: t, accentColor: THEMES[t] }); }));
  $('add-form').addEventListener('submit', e => {
    e.preventDefault();
    try { const r = addCustomer(state, $('add-name').value); state = r.state; selId = r.customer.id; $('add-name').value = ''; save(); renderAll(); toast(`Created ${r.customer.code}.`, 'ok'); }
    catch (err) { toast(err.message || 'Error creating card.', 'err'); }
  });
  $('q-form').addEventListener('submit', e => { e.preventDefault(); doStamp($('q-code').value); });
  $('q-red').addEventListener('click', () => { const c = norm($('q-code').value); if (!c) { setMsg('Enter a customer code.', 'err'); return toast('Enter a customer code.', 'err'); } doRedeem(c); });
  $('l-q').addEventListener('input', e => { qText = e.target.value; renderLedger(); });
  $('l-f').addEventListener('change', e => { fMode = e.target.value; renderLedger(); });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-a]'); if (!b) return;
    const a = b.dataset.a;
    if (a === 'stamp') doStamp(b.dataset.c);
    else if (a === 'redeem') doRedeem(b.dataset.c);
    else if (a === 'del') doDelete(b.dataset.i);
    else if (a === 'sel') { selId = b.dataset.i; renderPreview(); renderLedger(); }
    else if (a === 'print1') doPrint('cards', b.dataset.i);
  });
  $('hd-pc').addEventListener('click', () => doPrint('cards'));
  $('hd-pp').addEventListener('click', () => doPrint('poster'));
  $('hd-csv').addEventListener('click', () => { dl(`loyalty-ledger-${new Date().toISOString().slice(0, 10)}.csv`, exportCsv(state), 'text/csv;charset=utf-8'); toast('Exported CSV.', 'ok'); });
  $('hd-exp').addEventListener('click', () => { dl(`loyalty-backup-${new Date().toISOString().slice(0, 10)}.json`, exportJson(state), 'application/json;charset=utf-8'); toast('Downloaded JSON backup.', 'ok'); });
  $('hd-imp').addEventListener('click', () => { $('imp-file').value = ''; $('imp-file').click(); });
  $('imp-file').addEventListener('change', e => {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    const rd = new FileReader();
    rd.onload = () => {
      const r = importJson(String(rd.result || ''));
      if (!r.ok) return toast(`Import failed: ${r.error}`, 'err');
      state = { ...r.state, isSampleData: false }; selId = state.customers[0] ? state.customers[0].id : null;
      save(); renderAll(); toast(`Imported ${state.customers.length} customer(s).`, 'ok');
    };
    rd.readAsText(f);
  });
  $('smp-clr').addEventListener('click', () => confirmDlg('Clear Sample Data', 'Remove sample cafe cards and start empty?', 'Start Fresh', true, () => { state = emptyState(); selId = null; save(); renderAll(); toast('Sample cleared.'); }));
  $('dlg-no').addEventListener('click', closeDlg);
  $('dlg-ok').addEventListener('click', () => { const fn = onOk; closeDlg(); if (fn) fn(); });
  $('dlg').addEventListener('click', e => { if (e.target === $('dlg')) closeDlg(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('dlg').hidden) closeDlg(); });
  renderAll();
});
})();
