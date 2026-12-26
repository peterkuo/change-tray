'use strict';

// Pure currency definitions & integer minor-unit math (zero floating-point drift).
const PRESET_CURRENCIES = {
  TWD: {
    code: 'TWD',
    symbol: 'NT$',
    decimals: 0,
    denoms: [
      { value: 1000, label: '1000', type: 'bill', scale: 1.00, bg: '#2f5270', edge: '#6d92b3', ink: '#f2f5f8', stripe: '#487094' },
      { value: 500,  label: '500',  type: 'bill', scale: 0.94, bg: '#734836', edge: '#ab7860', ink: '#f7f1ea', stripe: '#8f5e48' },
      { value: 100,  label: '100',  type: 'bill', scale: 0.87, bg: '#8c3939', edge: '#c46a66', ink: '#faf1ee', stripe: '#a84b49' },
      { value: 50,   label: '50',   type: 'coin', scale: 1.00, bg: '#c49d4e', edge: '#e6c982', ink: '#261b08', ring: '#9c7830' },
      { value: 10,   label: '10',   type: 'coin', scale: 0.91, bg: '#aeb4bc', edge: '#dbe0e6', ink: '#1d2228', ring: '#7b828c' },
      { value: 5,    label: '5',    type: 'coin', scale: 0.80, bg: '#9ba1aa', edge: '#cbd0d6', ink: '#1c2026', ring: '#6e747d' },
      { value: 1,    label: '1',    type: 'coin', scale: 0.72, bg: '#a8744f', edge: '#cf9e76', ink: '#221308', ring: '#7c5132' }
    ]
  },
  JPY: {
    code: 'JPY',
    symbol: '¥',
    decimals: 0,
    denoms: [
      { value: 10000, label: '10000', type: 'bill', scale: 1.00, bg: '#695240', edge: '#a68b72', ink: '#f6f1ea', stripe: '#826853' },
      { value: 5000,  label: '5000',  type: 'bill', scale: 0.95, bg: '#5a4966', edge: '#9682a6', ink: '#f5f2f7', stripe: '#735f82' },
      { value: 1000,  label: '1000',  type: 'bill', scale: 0.90, bg: '#325a70', edge: '#6f9cb3', ink: '#eff5f8', stripe: '#46748c' },
      { value: 500,   label: '500',   type: 'coin', scale: 1.00, bg: '#c0aa6a', edge: '#e3d199', ink: '#241c09', ring: '#8e7a40' },
      { value: 100,   label: '100',   type: 'coin', scale: 0.88, bg: '#b4bac2', edge: '#e0e4e9', ink: '#1d2126', ring: '#7f868f' },
      { value: 50,    label: '50',    type: 'coin', scale: 0.82, bg: '#9fa5ae', edge: '#ced4db', ink: '#1b1f24', ring: '#6e757f' },
      { value: 10,    label: '10',    type: 'coin', scale: 0.90, bg: '#966141', edge: '#bf8966', ink: '#f7ece4', ring: '#693f26' },
      { value: 5,     label: '5',     type: 'coin', scale: 0.84, bg: '#b89b52', edge: '#dac27f', ink: '#231906', ring: '#876f32' },
      { value: 1,     label: '1',     type: 'coin', scale: 0.72, bg: '#bcc2c9', edge: '#e4e8ec', ink: '#212529', ring: '#8d949c' }
    ]
  },
  USD: {
    code: 'USD',
    symbol: '$',
    decimals: 2,
    denoms: [
      { value: 10000, label: '100', type: 'bill', scale: 1.00, bg: '#3c5749', edge: '#7a9e8b', ink: '#f1f5f2', stripe: '#517361' },
      { value: 5000,  label: '50',  type: 'bill', scale: 0.96, bg: '#4e5948', edge: '#899982', ink: '#f2f5f0', stripe: '#64735d' },
      { value: 2000,  label: '20',  type: 'bill', scale: 0.92, bg: '#3d594c', edge: '#799c8b', ink: '#f1f5f3', stripe: '#517564' },
      { value: 1000,  label: '10',  type: 'bill', scale: 0.89, bg: '#5a5343', edge: '#988f79', ink: '#f5f3ee', stripe: '#736a56' },
      { value: 500,   label: '5',   type: 'bill', scale: 0.86, bg: '#4b574b', edge: '#839483', ink: '#f1f4f1', stripe: '#617061' },
      { value: 100,   label: '1',   type: 'bill', scale: 0.82, bg: '#435243', edge: '#798c79', ink: '#eff3ef', stripe: '#586b58' },
      { value: 25,    label: '25¢', type: 'coin', scale: 0.98, bg: '#b2b8c0', edge: '#dce0e5', ink: '#1d2228', ring: '#7d848e' },
      { value: 10,    label: '10¢', type: 'coin', scale: 0.72, bg: '#a4aab3', edge: '#cfd4da', ink: '#1c2026', ring: '#727982' },
      { value: 5,     label: '5¢',  type: 'coin', scale: 0.86, bg: '#a8aeb6', edge: '#d3d7dc', ink: '#1d2126', ring: '#757c85' },
      { value: 1,     label: '1¢',  type: 'coin', scale: 0.78, bg: '#a8704e', edge: '#cf9a77', ink: '#f8ede6', ring: '#784c31' }
    ]
  },
  EUR: {
    code: 'EUR',
    symbol: '€',
    decimals: 2,
    denoms: [
      { value: 10000, label: '100', type: 'bill', scale: 1.00, bg: '#3e6347', edge: '#7aa684', ink: '#f1f6f2', stripe: '#527d5c' },
      { value: 5000,  label: '50',  type: 'bill', scale: 0.95, bg: '#8a5233', edge: '#c28663', ink: '#f8f2ee', stripe: '#a66946' },
      { value: 2000,  label: '20',  type: 'bill', scale: 0.90, bg: '#325a7a', edge: '#6d99ba', ink: '#eff4f8', stripe: '#467396' },
      { value: 1000,  label: '10',  type: 'bill', scale: 0.86, bg: '#853c3c', edge: '#bd6e6e', ink: '#f8f0f0', stripe: '#a15050' },
      { value: 500,   label: '5',   type: 'bill', scale: 0.82, bg: '#5a6066', edge: '#9198a1', ink: '#f2f4f5', stripe: '#707780' },
      { value: 200,   label: '2',   type: 'coin', scale: 1.00, bg: '#c0a35b', edge: '#dfe3e8', ink: '#221c0b', ring: '#8e773c' },
      { value: 100,   label: '1',   type: 'coin', scale: 0.91, bg: '#b4bac2', edge: '#d9be76', ink: '#1d2126', ring: '#808790' },
      { value: 50,    label: '50c', type: 'coin', scale: 0.93, bg: '#c2a357', edge: '#e3c882', ink: '#241c09', ring: '#917633' },
      { value: 20,    label: '20c', type: 'coin', scale: 0.86, bg: '#ba9b52', edge: '#dcc07a', ink: '#241b08', ring: '#897030' },
      { value: 10,    label: '10c', type: 'coin', scale: 0.78, bg: '#b0914b', edge: '#d4b873', ink: '#221907', ring: '#80672c' },
      { value: 5,     label: '5c',  type: 'coin', scale: 0.82, bg: '#9e6242', edge: '#c98c6b', ink: '#f7eee8', ring: '#6f422a' },
      { value: 1,     label: '1c',  type: 'coin', scale: 0.70, bg: '#91583a', edge: '#ba8163', ink: '#f6ede7', ring: '#643b25' }
    ]
  },
  HKD: {
    code: 'HKD',
    symbol: 'HK$',
    decimals: 2,
    denoms: [
      { value: 100000, label: '1000', type: 'bill', scale: 1.00, bg: '#8a6b35', edge: '#c4a468', ink: '#f8f4eb', stripe: '#a68549' },
      { value: 50000,  label: '500',  type: 'bill', scale: 0.95, bg: '#305875', edge: '#6a96b5', ink: '#f0f5f8', stripe: '#437091' },
      { value: 10000,  label: '100',  type: 'bill', scale: 0.90, bg: '#8c3b3d', edge: '#c46c6e', ink: '#faf1f1', stripe: '#a84d50' },
      { value: 5000,   label: '50',   type: 'bill', scale: 0.86, bg: '#366353', edge: '#6fa18e', ink: '#f0f6f3', stripe: '#4a7d6a' },
      { value: 2000,   label: '20',   type: 'bill', scale: 0.82, bg: '#3c4e75', edge: '#758ab5', ink: '#f1f3f8', stripe: '#516691' },
      { value: 1000,   label: '10',   type: 'coin', scale: 0.98, bg: '#c2a45a', edge: '#dce0e6', ink: '#241c09', ring: '#8e7535' },
      { value: 500,    label: '5',    type: 'coin', scale: 1.00, bg: '#aeb4bc', edge: '#d9dde3', ink: '#1d2126', ring: '#7a818a' },
      { value: 200,    label: '2',    type: 'coin', scale: 0.90, bg: '#9fa6af', edge: '#cdd3da', ink: '#1b1f24', ring: '#6e747d' },
      { value: 100,    label: '1',    type: 'coin', scale: 0.84, bg: '#9aa0a8', edge: '#c8cdd4', ink: '#1c2025', ring: '#6b7078' },
      { value: 50,     label: '50¢',  type: 'coin', scale: 0.78, bg: '#b89448', edge: '#d9bc75', ink: '#231a07', ring: '#876a2c' },
      { value: 20,     label: '20¢',  type: 'coin', scale: 0.74, bg: '#a88742', edge: '#cbb06e', ink: '#221807', ring: '#7a6028' },
      { value: 10,     label: '10¢',  type: 'coin', scale: 0.68, bg: '#9b7b3c', edge: '#c0a263', ink: '#211706', ring: '#6f5624' }
    ]
  }
};

const BILL_PALETTE = [
  { bg: '#2f5270', edge: '#6d92b3', ink: '#f2f5f8', stripe: '#487094' },
  { bg: '#734836', edge: '#ab7860', ink: '#f7f1ea', stripe: '#8f5e48' },
  { bg: '#8c3939', edge: '#c46a66', ink: '#faf1ee', stripe: '#a84b49' },
  { bg: '#3c5749', edge: '#7a9e8b', ink: '#f1f5f2', stripe: '#517361' },
  { bg: '#5a4966', edge: '#9682a6', ink: '#f5f2f7', stripe: '#735f82' }
];

const COIN_PALETTE = [
  { bg: '#c49d4e', edge: '#e6c982', ink: '#261b08', ring: '#9c7830' },
  { bg: '#aeb4bc', edge: '#dbe0e6', ink: '#1d2228', ring: '#7b828c' },
  { bg: '#9ba1aa', edge: '#cbd0d6', ink: '#1c2026', ring: '#6e747d' },
  { bg: '#a8744f', edge: '#cf9e76', ink: '#221308', ring: '#7c5132' }
];

function parseCustomDenomList(raw, decimals) {
  if (typeof raw !== 'string') return [];
  const factor = decimals === 2 ? 100 : 1;
  const seen = new Set();
  const out = [];
  for (const part of raw.split(/[,，\s]+/)) {
    const clean = part.trim();
    if (!clean || !/^\d+(?:\.\d{1,2})?$/.test(clean)) continue;
    const minor = Math.round(Number(clean) * factor);
    if (!Number.isSafeInteger(minor) || minor <= 0 || minor > 100_000_000) continue;
    if (seen.has(minor)) continue;
    seen.add(minor);
    out.push({ minor, text: clean });
  }
  return out.sort((a, b) => b.minor - a.minor);
}

function buildCustomCurrency(cfg) {
  const symbol = (typeof cfg?.symbol === 'string' ? cfg.symbol.trim().slice(0, 6) : '') || '$';
  const decimals = Number(cfg?.decimals) === 2 ? 2 : 0;
  const bills = parseCustomDenomList(cfg?.billsText || '1000, 500, 100', decimals);
  const coins = parseCustomDenomList(cfg?.coinsText || '50, 10, 5, 1', decimals);
  const denoms = [];
  const used = new Set();

  bills.slice(0, 8).forEach((item, i) => {
    if (used.has(item.minor)) return;
    used.add(item.minor);
    const pal = BILL_PALETTE[i % BILL_PALETTE.length];
    denoms.push({
      value: item.minor,
      label: formatDenomLabel(item.minor, decimals),
      type: 'bill',
      scale: Math.max(0.78, 1.0 - i * 0.045),
      ...pal
    });
  });

  coins.slice(0, 8).forEach((item, i) => {
    if (used.has(item.minor)) return;
    used.add(item.minor);
    const pal = COIN_PALETTE[i % COIN_PALETTE.length];
    denoms.push({
      value: item.minor,
      label: formatDenomLabel(item.minor, decimals),
      type: 'coin',
      scale: Math.max(0.68, 1.0 - i * 0.065),
      ...pal
    });
  });

  if (!denoms.length) return PRESET_CURRENCIES.TWD;
  denoms.sort((a, b) => b.value - a.value);
  return { code: 'CUSTOM', symbol, decimals, denoms };
}

function formatDenomLabel(minor, decimals) {
  if (decimals === 0) return String(minor);
  if (minor % 100 === 0) return String(minor / 100);
  return (minor / 100).toFixed(2).replace(/0$/, '');
}

function formatMoney(minor, currency) {
  const safe = Number.isFinite(minor) ? Math.trunc(minor) : 0;
  const neg = safe < 0;
  const abs = Math.abs(safe);
  const decimals = currency?.decimals === 2 ? 2 : 0;
  const symbol = currency?.symbol || '';
  const body = decimals === 2
    ? (abs / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : abs.toLocaleString('en-US');
  const sep = /^[A-Za-z]{2,}\$$/.test(symbol) ? ' ' : '';
  return (neg ? '−' : '') + symbol + sep + body;
}

function formatPlainAmount(minor, currency) {
  const safe = Math.max(0, Math.trunc(Number(minor) || 0));
  const decimals = currency?.decimals === 2 ? 2 : 0;
  return decimals === 2
    ? (safe / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : safe.toLocaleString('en-US');
}

function getCurrency(code, customCfg) {
  if (code === 'CUSTOM') return buildCustomCurrency(customCfg);
  return PRESET_CURRENCIES[code] || PRESET_CURRENCIES.TWD;
}

function gcd(a, b) {
  let x = Math.abs(Math.trunc(a));
  let y = Math.abs(Math.trunc(b));
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x || 1;
}

// Parse user-typed due string into integer minor units.
// For 2-decimal currencies, "5" => 500 ($5.00), "12.5" => 1250 ($12.50), ".75" => 75 ($0.75).
function parseDueInputMinor(raw, decimals) {
  if (typeof raw !== 'string' || !raw) return 0;
  if (decimals !== 2) {
    const clean = raw.replace(/\D/g, '');
    if (!clean) return 0;
    const n = Number(clean);
    return Number.isSafeInteger(n) && n >= 0 ? n : 0;
  }
  const match = /^(\d*)(?:\.(\d{0,2}))?$/.exec(raw);
  if (!match) return 0;
  const whole = match[1] ? Number(match[1]) : 0;
  const fracStr = (match[2] || '').padEnd(2, '0');
  const frac = Number(fracStr);
  const total = whole * 100 + frac;
  return Number.isSafeInteger(total) && total >= 0 ? total : 0;
}

function formatDueInputDisplay(raw, currency) {
  const decimals = currency?.decimals === 2 ? 2 : 0;
  const minor = parseDueInputMinor(raw, decimals);
  if (decimals !== 2 || !raw || !raw.includes('.')) {
    return formatMoney(minor, currency);
  }
  const [wholePart, fracPart = ''] = raw.split('.');
  const wholeNum = wholePart ? Number(wholePart) : 0;
  const symbol = currency?.symbol || '';
  const sep = /^[A-Za-z]{2,}\$$/.test(symbol) ? ' ' : '';
  return symbol + sep + wholeNum.toLocaleString('en-US') + '.' + fracPart;
}

// Bounded DP change breakdown (minimum pieces, largest denominations on ties, minimum remainder if exact is impossible).
function calculateChange(amountMinor, currency, disabledSet) {
  const target = Math.max(0, Math.trunc(Number(amountMinor) || 0));
  const disabled = disabledSet instanceof Set ? disabledSet : new Set(disabledSet || []);
  const active = [...currency.denoms]
    .filter(d => !disabled.has(d.value) && d.value > 0)
    .sort((a, b) => b.value - a.value);

  if (target === 0 || active.length === 0) {
    return { total: target, items: [], counts: {}, remainder: target };
  }

  if (active.length === 1) {
    const d = active[0];
    const n = Math.floor(target / d.value);
    const items = n > 0 ? [{ denom: d, count: n }] : [];
    const counts = n > 0 ? { [d.value]: n } : {};
    return { total: target, items, counts, remainder: target - n * d.value };
  }

  // Compress by GCD of active denominations to keep DP table tiny (e.g. HKD without cents => gcd=100).
  let g = active[0].value;
  for (let i = 1; i < active.length; i++) g = gcd(g, active[i].value);
  const scaledDenoms = active.map(d => d.value / g);
  const remFromGcd = target % g;
  const scaledTarget = Math.floor(target / g);

  const DP_LIMIT = 20000;
  let preLargest = 0;
  let dpTarget = scaledTarget;
  if (dpTarget > DP_LIMIT) {
    const maxD = scaledDenoms[0];
    const reserve = Math.min(DP_LIMIT, Math.max(maxD * 4, 2000));
    preLargest = Math.floor((dpTarget - reserve) / maxD);
    dpTarget -= preLargest * maxD;
  }

  const INF = 0x3fffffff;
  const dp = new Int32Array(dpTarget + 1);
  const parent = new Int16Array(dpTarget + 1);
  dp.fill(INF);
  parent.fill(-1);
  dp[0] = 0;

  for (let x = 1; x <= dpTarget; x++) {
    let bestPieces = INF;
    let bestIdx = -1;
    for (let i = 0; i < scaledDenoms.length; i++) {
      const dv = scaledDenoms[i];
      if (dv <= x) {
        const cand = dp[x - dv] + 1;
        if (cand < bestPieces) {
          bestPieces = cand;
          bestIdx = i;
        }
      }
    }
    dp[x] = bestPieces;
    parent[x] = bestIdx;
  }

  let best = dpTarget;
  while (best > 0 && dp[best] >= INF) best--;

  const pieceCounts = new Int32Array(active.length);
  if (preLargest > 0) pieceCounts[0] += preLargest;
  let cur = best;
  while (cur > 0) {
    const idx = parent[cur];
    if (idx < 0) break;
    pieceCounts[idx] += 1;
    cur -= scaledDenoms[idx];
  }

  const items = [];
  const counts = {};
  for (let i = 0; i < active.length; i++) {
    const n = pieceCounts[i];
    if (n > 0) {
      items.push({ denom: active[i], count: n });
      counts[active[i].value] = n;
    }
  }
  const remainder = remFromGcd + (dpTarget - best) * g;
  return { total: target, items, counts, remainder };
}

// Optional helpful hint: if customer adds a small extra amount so vendor can return a single cleaner bill/coin.
function suggestRoundUpTip(dueMinor, paidMinor, currency, disabledSet) {
  if (!(dueMinor > 0 && paidMinor > dueMinor)) return null;
  const disabled = disabledSet instanceof Set ? disabledSet : new Set(disabledSet || []);
  const change = paidMinor - dueMinor;
  const active = [...currency.denoms].filter(d => !disabled.has(d.value)).sort((a, b) => b.value - a.value);
  const current = calculateChange(change, currency, disabled);
  const curPieces = current.items.reduce((s, it) => s + it.count, 0);
  if (curPieces < 2) return null;

  for (const target of active) {
    if (target.value <= change) continue;
    const extra = target.value - change;
    // Only suggest tiny natural top-ups (<= 25% of target bill/coin and strictly less than current change).
    if (extra > 0 && extra < change && extra <= Math.floor(target.value * 0.25)) {
      // Ensure extra itself is expressible cleanly in 1-2 active small pieces (usually coins).
      const extraCheck = calculateChange(extra, currency, disabled);
      const extraPieces = extraCheck.items.reduce((s, it) => s + it.count, 0);
      if (extraCheck.remainder === 0 && extraPieces <= 2 && extra < dueMinor) {
        return { askExtra: extra, giveBack: target.value };
      }
    }
  }
  return null;
}

// Summarize cashbox reconciliation for the closing denomination count table.
// Unfilled actual counts stay uncounted (actual: null, diff: null) rather than silently assuming balanced.
function computeLedgerSummary(sales, openingFloat, actualCounts, currency) {
  const rows = [];
  let totalSalesMinor = 0;
  let totalPaidMinor = 0;
  let totalChangeMinor = 0;
  let totalFloatMinor = 0;
  let totalExpectedMinor = 0;
  let totalActualMinor = 0;
  let countedExpectedMinor = 0;
  let countedRowCount = 0;

  const inflow = {};
  const outflow = {};
  for (const s of sales) {
    totalSalesMinor += s.dueMinor || 0;
    totalPaidMinor += s.paidMinor || 0;
    totalChangeMinor += s.changeMinor || 0;
    for (const [k, v] of Object.entries(s.paidCounts || {})) {
      inflow[k] = (inflow[k] || 0) + Number(v || 0);
    }
    for (const [k, v] of Object.entries(s.changeCounts || {})) {
      outflow[k] = (outflow[k] || 0) + Number(v || 0);
    }
  }

  // Preserve historical denominations (e.g. if user edited CUSTOM currency denoms mid-session).
  const denomList = currency.denoms.map(d => ({ denom: d, legacy: false }));
  const knownValues = new Set(currency.denoms.map(d => String(d.value)));
  const extraKeys = new Set([
    ...Object.keys(inflow),
    ...Object.keys(outflow),
    ...Object.keys(openingFloat || {}),
    ...Object.keys(actualCounts || {})
  ]);
  for (const key of extraKeys) {
    if (knownValues.has(key)) continue;
    const val = Number(key);
    if (!Number.isSafeInteger(val) || val <= 0) continue;
    const fl = Math.max(0, Math.trunc(Number(openingFloat?.[key]) || 0));
    const inf = Math.max(0, Math.trunc(Number(inflow[key]) || 0));
    const out = Math.max(0, Math.trunc(Number(outflow[key]) || 0));
    const hasAct = actualCounts && Object.hasOwn(actualCounts, key) && actualCounts[key] !== '' && actualCounts[key] !== null;
    if (fl === 0 && inf === 0 && out === 0 && !hasAct) continue;
    denomList.push({
      denom: { value: val, label: formatDenomLabel(val, currency.decimals), type: 'coin' },
      legacy: true
    });
  }
  denomList.sort((a, b) => b.denom.value - a.denom.value);

  for (const { denom: d, legacy } of denomList) {
    const key = String(d.value);
    const fl = Math.max(0, Math.trunc(Number(openingFloat?.[key]) || 0));
    const inf = Math.max(0, Math.trunc(Number(inflow[key]) || 0));
    const out = Math.max(0, Math.trunc(Number(outflow[key]) || 0));
    const expected = fl + inf - out;
    const hasActual = Boolean(
      actualCounts && Object.hasOwn(actualCounts, key) &&
      actualCounts[key] !== '' && actualCounts[key] !== null && actualCounts[key] !== undefined
    );
    const actual = hasActual ? Math.max(0, Math.trunc(Number(actualCounts[key]) || 0)) : null;
    const diff = hasActual ? actual - expected : null;

    totalFloatMinor += fl * d.value;
    totalExpectedMinor += expected * d.value;
    if (hasActual) {
      countedRowCount += 1;
      totalActualMinor += actual * d.value;
      countedExpectedMinor += expected * d.value;
    }
    rows.push({
      denom: d,
      legacy,
      float: fl,
      inflow: inf,
      outflow: out,
      expected,
      actual,
      diff,
      hasActual
    });
  }

  const uncountedRowCount = rows.length - countedRowCount;
  const allCounted = rows.length > 0 && uncountedRowCount === 0;
  const countedDiffMinor = totalActualMinor - countedExpectedMinor;
  const totalDiffMinor = allCounted ? totalActualMinor - totalExpectedMinor : null;

  return {
    saleCount: sales.length,
    totalSalesMinor,
    totalPaidMinor,
    totalChangeMinor,
    totalFloatMinor,
    totalExpectedMinor,
    totalActualMinor,
    countedExpectedMinor,
    countedDiffMinor,
    countedRowCount,
    uncountedRowCount,
    allCounted,
    totalDiffMinor,
    rows
  };
}

if (typeof module !== 'undefined') {
  module.exports = {
    PRESET_CURRENCIES,
    parseCustomDenomList,
    buildCustomCurrency,
    getCurrency,
    formatMoney,
    formatPlainAmount,
    parseDueInputMinor,
    formatDueInputDisplay,
    calculateChange,
    suggestRoundUpTip,
    computeLedgerSummary
  };
}
