'use strict';

(() => {
  const el = id => document.getElementById(id);
  const LANG_KEY = 'change-tray.language';
  const STATE_KEY = 'change-tray.state';
  const SCHEMA_VERSION = 1;
  const MAX_WHOLE_DIGITS = 8;

  const languageSelect = el('language');
  const helpDialog = el('helpDialog');
  const currencyDialog = el('currencyDialog');
  const ledgerDialog = el('ledgerDialog');

  let langChoice = matchLanguage(new URLSearchParams(location.search).get('lang'));
  try { langChoice ||= matchLanguage(localStorage.getItem(LANG_KEY)); } catch {}

  const defaultState = () => ({
    schemaVersion: SCHEMA_VERSION,
    currencyCode: 'TWD',
    customCurrency: {
      symbol: '$',
      decimals: 0,
      billsText: '1000, 500, 100',
      coinsText: '50, 10, 5, 1'
    },
    disabledByCurrency: {}, // { TWD: [500] }
    showTip: true,
    // Current transaction (minor units).
    dueDigits: '',
    paidCounts: {},
    // Persisted session ledger per currency.
    ledgers: {} // { TWD: { sales: [], floatCounts: {}, actualCounts: {} } }
  });

  function loadState() {
    let raw = null;
    try { raw = localStorage.getItem(STATE_KEY); } catch { return defaultState(); }
    if (!raw) return defaultState();
    try {
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return defaultState();
      const base = defaultState();
      const validCodes = new Set([...Object.keys(PRESET_CURRENCIES), 'CUSTOM']);
      base.currencyCode = validCodes.has(parsed.currencyCode) ? parsed.currencyCode : 'TWD';
      if (parsed.customCurrency && typeof parsed.customCurrency === 'object') {
        base.customCurrency = {
          symbol: String(parsed.customCurrency.symbol || '$').slice(0, 6),
          decimals: Number(parsed.customCurrency.decimals) === 2 ? 2 : 0,
          billsText: String(parsed.customCurrency.billsText || '1000, 500, 100').slice(0, 120),
          coinsText: String(parsed.customCurrency.coinsText || '50, 10, 5, 1').slice(0, 120)
        };
      }
      if (parsed.disabledByCurrency && typeof parsed.disabledByCurrency === 'object') {
        for (const [k, arr] of Object.entries(parsed.disabledByCurrency)) {
          if (Array.isArray(arr)) {
            base.disabledByCurrency[k] = arr.map(Number).filter(n => Number.isFinite(n) && n > 0);
          }
        }
      }
      base.showTip = parsed.showTip !== false;
      base.dueDigits = typeof parsed.dueDigits === 'string' && /^\d{0,8}(?:\.\d{0,2})?$/.test(parsed.dueDigits)
        ? parsed.dueDigits : '';
      if (parsed.paidCounts && typeof parsed.paidCounts === 'object') {
        for (const [k, v] of Object.entries(parsed.paidCounts)) {
          const n = Math.trunc(Number(v));
          if (/^\d+$/.test(k) && n > 0 && n < 1000) base.paidCounts[k] = n;
        }
      }
      if (parsed.ledgers && typeof parsed.ledgers === 'object') {
        for (const [k, led] of Object.entries(parsed.ledgers)) {
          if (!led || typeof led !== 'object') continue;
          const sales = Array.isArray(led.sales)
            ? led.sales.filter(s => s && typeof s === 'object' && Number.isFinite(s.dueMinor)).slice(-500)
            : [];
          const floatCounts = (led.floatCounts && typeof led.floatCounts === 'object') ? { ...led.floatCounts } : {};
          const actualCounts = (led.actualCounts && typeof led.actualCounts === 'object') ? { ...led.actualCounts } : {};
          base.ledgers[k] = { sales, floatCounts, actualCounts };
        }
      }
      return base;
    } catch {
      return defaultState();
    }
  }

  let state = loadState();
  let undoStack = [];
  let toastTimer = null;
  let clearConfirmArmed = false;
  let ledgerTab = 'closing';

  let pendingWrites = 0;
  let completing = false;
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const emptyLedger = () => ({ sales: [], floatCounts: {}, actualCounts: {} });

  function refreshLedger() {
    if (pendingWrites) return;
    const latest = loadState().ledgers;
    latest[state.currencyCode] ||= emptyLedger();
    if (same(state.ledgers, latest)) return;
    state.ledgers = latest;
    renderTopBadges();
    if (ledgerDialog.open) renderLedger();
  }

  window.addEventListener('storage', event => {
    if (event.key === STATE_KEY || event.key === null) refreshLedger();
  });

  // Draft and preference updates must never write back an old sales list.
  // Apply each sale, reversal or count only to the current currency in storage.
  async function saveState(change = null, closeOrder = false) {
    const { ledgers, ...fields } = state;
    const draft = structuredClone(fields);
    const code = draft.currencyCode;
    if (closeOrder) {
      draft.dueDigits = '';
      draft.paidCounts = {};
    }
    pendingWrites++;
    const write = async () => {
      const latest = loadState();
      if (change) {
        const ledger = latest.ledgers[code] ||= emptyLedger();
        if (change(ledger) === false) {
          showToast(t('ledgerConflict'));
          return false;
        }
      }
      try {
        localStorage.setItem(STATE_KEY, JSON.stringify({ ...draft, ledgers: latest.ledgers }));
      } catch {
        showToast(t('saveFailed'));
        return false;
      }
      if (change) await new Promise(resolve => setTimeout(resolve, 25));
      return true;
    };
    try {
      return navigator.locks ? await navigator.locks.request(STATE_KEY, write) : await write();
    } catch {
      showToast(t('saveFailed'));
      return false;
    } finally {
      pendingWrites--;
      refreshLedger();
    }
  }

  function currentLang() {
    return langChoice || detectLanguage(navigator.languages, navigator.language);
  }

  function t(key, vars) {
    const dict = messages[currentLang()] || messages.en;
    let str = dict[key] ?? messages.en[key] ?? key;
    if (vars) {
      for (const [k, v] of Object.entries(vars)) {
        str = str.replaceAll('{' + k + '}', String(v));
      }
    }
    return str;
  }

  function activeCurrency() {
    return getCurrency(state.currencyCode, state.customCurrency);
  }

  function disabledSet() {
    const list = state.disabledByCurrency[state.currencyCode];
    return new Set(Array.isArray(list) ? list : []);
  }

  function ensureLedger(code = state.currencyCode) {
    if (!state.ledgers[code]) {
      state.ledgers[code] = { sales: [], floatCounts: {}, actualCounts: {} };
    }
    return state.ledgers[code];
  }

  function dueMinorOf(currency = activeCurrency()) {
    return parseDueInputMinor(state.dueDigits, currency.decimals);
  }

  function paidMinorOf(currency = activeCurrency()) {
    let sum = 0;
    const valid = new Set(currency.denoms.map(d => String(d.value)));
    for (const [k, count] of Object.entries(state.paidCounts)) {
      if (!valid.has(k)) continue;
      sum += Number(k) * Math.max(0, Math.trunc(Number(count) || 0));
    }
    return sum;
  }

  // Expose live-work guard for site.js manual update reloads.
  window.hasWorkInProgress = () => dueMinorOf() > 0 || paidMinorOf() > 0;

  function pushUndo() {
    undoStack.push({
      dueDigits: state.dueDigits,
      paidCounts: { ...state.paidCounts }
    });
    if (undoStack.length > 60) undoStack.shift();
  }

  function showToast(text) {
    const node = el('toast');
    if (!node) return;
    node.textContent = text;
    node.hidden = false;
    if (typeof node.showPopover === 'function') {
      try { node.showPopover(); } catch {}
    }
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      if (typeof node.hidePopover === 'function') {
        try { node.hidePopover(); } catch {}
      }
      node.hidden = true;
    }, 1900);
  }

  function fmt(templateStr, fallback, vars) {
    return t(templateStr, vars) || fallback;
  }

  // Build crisp proportional bill or coin DOM node.
  function createMoneyToken(denom, isButton = false) {
    const node = document.createElement(isButton ? 'button' : 'div');
    if (isButton) node.type = 'button';
    node.style.setProperty('--scale', String(denom.scale));
    node.style.setProperty('--c-bg', denom.bg);
    node.style.setProperty('--c-edge', denom.edge);
    node.style.setProperty('--c-ink', denom.ink);
    node.style.setProperty('--c-stripe', denom.stripe || denom.bg);
    node.style.setProperty('--c-ring', denom.ring || denom.edge);
    node.textContent = denom.label;
    return node;
  }

  function renderDenomBoard() {
    const cur = activeCurrency();
    const disabled = disabledSet();
    const billsRow = el('billsRow');
    const coinsRow = el('coinsRow');
    billsRow.replaceChildren();
    coinsRow.replaceChildren();

    billsRow.setAttribute('aria-label', t('billUnit'));
    coinsRow.setAttribute('aria-label', t('coinUnit'));

    for (const d of cur.denoms) {
      const btn = createMoneyToken(d, true);
      btn.className = 'denom-btn ' + (d.type === 'bill' ? 'is-bill' : 'is-coin');
      if (disabled.has(d.value)) btn.classList.add('is-disabled-change');
      btn.setAttribute('aria-label', '+' + formatMoney(d.value, cur));
      btn.addEventListener('click', () => {
        pushUndo();
        const k = String(d.value);
        state.paidCounts[k] = (state.paidCounts[k] || 0) + 1;
        saveState();
        renderOrder();
      });
      if (d.type === 'bill') billsRow.append(btn);
      else coinsRow.append(btn);
    }
    billsRow.hidden = billsRow.children.length === 0;
    coinsRow.hidden = coinsRow.children.length === 0;
    billsRow.classList.toggle('is-scroll', billsRow.children.length > 4);
    coinsRow.classList.toggle('is-scroll', coinsRow.children.length > 4);

    const hasDec = cur.decimals === 2;
    el('keypad').classList.toggle('has-decimal', hasDec);
    el('keyDotBtn').hidden = !hasDec;
  }

  function renderReceivedChips(cur) {
    const strip = el('receivedStrip');
    const container = el('receivedChips');
    container.replaceChildren();
    const sorted = [...cur.denoms].sort((a, b) => b.value - a.value);
    let any = false;
    for (const d of sorted) {
      const count = state.paidCounts[String(d.value)] || 0;
      if (count <= 0) continue;
      any = true;
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'received-chip';
      chip.style.setProperty('--c-bg', d.bg);
      chip.style.setProperty('--c-edge', d.edge);
      chip.style.setProperty('--c-ink', d.ink);
      chip.title = t('removeChipTitle');
      chip.setAttribute('aria-label', `${d.label} ×${count} — ${t('removeChipTitle')}`);
      chip.textContent = count > 1 ? `${d.label} ×${count}` : d.label;
      chip.addEventListener('click', () => {
        pushUndo();
        const k = String(d.value);
        if (state.paidCounts[k] > 1) state.paidCounts[k] -= 1;
        else delete state.paidCounts[k];
        saveState();
        renderOrder();
      });
      container.append(chip);
    }
    strip.hidden = !any;
  }

  function renderTrayWell(cur, due, paid, disabled) {
    const tray = el('leatherTray');
    const changeCard = el('changeCard');
    const well = el('trayOutput');
    const status = el('trayStatusText');
    const tip = el('roundUpTip');
    const remBanner = el('remainderBanner');

    tip.hidden = true;
    remBanner.hidden = true;
    well.replaceChildren();

    if (due === 0 && paid === 0) {
      tray.dataset.state = 'idle';
      changeCard.dataset.state = 'idle';
      el('changeLabel').textContent = t('changeLabel');
      el('changeValue').textContent = formatMoney(0, cur);
      status.textContent = t('readyPrompt');
      const ph = document.createElement('div');
      ph.className = 'tray-placeholder';
      ph.innerHTML = '<svg viewBox="0 0 64 40" width="58" height="36" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><rect x="4" y="6" width="32" height="22" rx="3" opacity="0.5"/><circle cx="46" cy="20" r="10" opacity="0.55"/><circle cx="52" cy="28" r="7" opacity="0.4"/></svg>';
      well.append(ph);
      return;
    }

    if (due > 0 && paid === 0) {
      tray.dataset.state = 'idle';
      changeCard.dataset.state = 'idle';
      el('changeLabel').textContent = t('changeLabel');
      el('changeValue').textContent = formatMoney(0, cur);
      status.textContent = t('needPaidPrompt');
      const ph = document.createElement('div');
      ph.className = 'tray-placeholder';
      ph.innerHTML = '<svg viewBox="0 0 64 40" width="58" height="36" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><rect x="4" y="6" width="32" height="22" rx="3" opacity="0.5"/><circle cx="46" cy="20" r="10" opacity="0.55"/><circle cx="52" cy="28" r="7" opacity="0.4"/></svg>';
      well.append(ph);
      return;
    }

    const diff = paid - due;
    if (diff < 0) {
      const short = Math.abs(diff);
      tray.dataset.state = 'short';
      changeCard.dataset.state = 'short';
      el('changeLabel').textContent = t('shortfallLabel');
      el('changeValue').textContent = formatMoney(short, cur);
      status.textContent = t('shortPromptFmt', { amount: formatMoney(short, cur) });
      const badge = document.createElement('div');
      badge.className = 'tray-short-badge';
      badge.textContent = t('shortPromptFmt', { amount: formatMoney(short, cur) });
      well.append(badge);
      return;
    }

    if (diff === 0) {
      tray.dataset.state = 'exact';
      changeCard.dataset.state = 'exact';
      el('changeLabel').textContent = t('exactLabel');
      el('changeValue').textContent = formatMoney(0, cur);
      status.textContent = t('exactPrompt');
      const badge = document.createElement('div');
      badge.className = 'tray-exact-badge';
      badge.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg>';
      const span = document.createElement('span');
      span.textContent = t('exactPrompt');
      badge.append(span);
      well.append(badge);
      return;
    }

    // diff > 0: Visual high-contrast change stacks!
    const breakdown = calculateChange(diff, cur, disabled);
    const totalPieces = breakdown.items.reduce((s, it) => s + it.count, 0);
    tray.dataset.state = 'change';
    changeCard.dataset.state = 'change';
    el('changeLabel').textContent = t('changeLabel');
    el('changeValue').textContent = formatMoney(diff, cur);
    status.textContent = t('changeReadyFmt', { amount: formatMoney(diff, cur), count: totalPieces });

    if (state.showTip && due > 0) {
      const suggestion = suggestRoundUpTip(due, paid, cur, disabled);
      if (suggestion) {
        tip.textContent = t('roundUpTipFmt', {
          extra: formatMoney(suggestion.askExtra, cur),
          target: formatMoney(suggestion.giveBack, cur)
        });
        tip.hidden = false;
      }
    }

    const billItems = breakdown.items.filter(it => it.denom.type === 'bill');
    const coinItems = breakdown.items.filter(it => it.denom.type === 'coin');
    const renderChangeRow = items => {
      const row = document.createElement('div');
      row.className = 'change-row';
      for (const { denom, count } of items) {
        const group = document.createElement('div');
        group.className = 'change-group';
        const stack = document.createElement('div');
        stack.className = 'stack-visual';
        const showCount = Math.min(count, 4);
        for (let i = 0; i < showCount; i++) {
          const piece = createMoneyToken(denom, false);
          piece.className = denom.type === 'bill' ? 'visual-bill' : 'visual-coin';
          stack.append(piece);
        }
        const label = document.createElement('div');
        label.className = 'stack-count';
        const mult = document.createElement('em');
        mult.textContent = '×';
        label.append(mult, document.createTextNode(String(count)));
        group.append(stack, label);
        row.append(group);
      }
      well.append(row);
    };
    if (billItems.length) renderChangeRow(billItems);
    if (coinItems.length) renderChangeRow(coinItems);

    if (breakdown.remainder > 0) {
      remBanner.textContent = t('remainderWarnFmt', { amount: formatMoney(breakdown.remainder, cur) });
      remBanner.hidden = false;
    }
  }

  function renderTopBadges() {
    const cur = activeCurrency();
    const disabled = disabledSet();
    const ledger = ensureLedger();
    el('currencyBtnText').textContent = `${cur.symbol} ${cur.code}`;
    el('ledgerBtnText').textContent = t('ledgerBtnFmt', { count: ledger.sales.length });

    const disabledNotice = el('disabledNotice');
    const activeDisabled = cur.denoms.filter(d => disabled.has(d.value)).map(d => d.label);
    if (activeDisabled.length > 0) {
      disabledNotice.textContent = t('disabledBadgeFmt', { list: activeDisabled.join(', ') });
      disabledNotice.hidden = false;
    } else {
      disabledNotice.hidden = true;
    }
  }

  function renderOrder() {
    const cur = activeCurrency();
    const disabled = disabledSet();
    const due = dueMinorOf(cur);
    const paid = paidMinorOf(cur);

    el('dueValue').textContent = formatDueInputDisplay(state.dueDigits, cur);
    el('paidValue').textContent = formatMoney(paid, cur);
    renderReceivedChips(cur);
    renderTrayWell(cur, due, paid, disabled);

    el('undoBtn').disabled = undoStack.length === 0;
    el('clearOrderBtn').disabled = !state.dueDigits && paid === 0;
    el('exactPayBtn').disabled = due === 0;
    el('completeBtn').disabled = !(due > 0 && paid >= due);
    renderTopBadges();
  }

  // Keypad handling (supports natural decimal entry for 2-decimal currencies)
  function handleKey(key) {
    const cur = activeCurrency();
    const hasDec = cur.decimals === 2;
    if (key === 'clear') {
      if (!state.dueDigits) return;
      pushUndo();
      state.dueDigits = '';
    } else if (key === 'back') {
      if (!state.dueDigits) return;
      pushUndo();
      state.dueDigits = state.dueDigits.slice(0, -1);
    } else if (key === '.') {
      if (!hasDec || state.dueDigits.includes('.')) return;
      pushUndo();
      state.dueDigits = state.dueDigits ? state.dueDigits + '.' : '0.';
    } else if (/^\d$/.test(key)) {
      if (hasDec && state.dueDigits.includes('.')) {
        const [, frac = ''] = state.dueDigits.split('.');
        if (frac.length >= 2) return;
        pushUndo();
        state.dueDigits += key;
      } else {
        if (state.dueDigits.length >= MAX_WHOLE_DIGITS) return;
        if (state.dueDigits === '' && key === '0') {
          if (!hasDec) return;
          pushUndo();
          state.dueDigits = '0';
        } else if (state.dueDigits === '0') {
          if (key === '0') return;
          pushUndo();
          state.dueDigits = key;
        } else {
          pushUndo();
          state.dueDigits += key;
        }
      }
    }
    saveState();
    renderOrder();
  }

  function applyRoundUpTip() {
    const cur = activeCurrency();
    const disabled = disabledSet();
    const due = dueMinorOf(cur);
    const paid = paidMinorOf(cur);
    const suggestion = suggestRoundUpTip(due, paid, cur, disabled);
    if (!suggestion) return;
    const extraBreakdown = calculateChange(suggestion.askExtra, cur, disabled);
    if (extraBreakdown.remainder !== 0) return;
    pushUndo();
    for (const [k, count] of Object.entries(extraBreakdown.counts)) {
      state.paidCounts[k] = (state.paidCounts[k] || 0) + count;
    }
    saveState();
    renderOrder();
    showToast(t('toastTipAppliedFmt', { extra: formatMoney(suggestion.askExtra, cur) }));
  }

  function applyExactPayment() {
    const cur = activeCurrency();
    const due = dueMinorOf();
    if (due <= 0) return;
    pushUndo();
    const exact = calculateChange(due, cur, new Set());
    state.paidCounts = {};
    for (const [k, v] of Object.entries(exact.counts)) state.paidCounts[k] = v;
    if (exact.remainder > 0) {
      // Fallback: if custom currency cannot form exact due, use smallest denomination rounded up.
      const smallest = cur.denoms[cur.denoms.length - 1];
      if (smallest) {
        state.paidCounts[String(smallest.value)] = (state.paidCounts[String(smallest.value)] || 0) + 1;
      }
    }
    saveState();
    renderOrder();
  }

  async function completeSale() {
    if (completing) return;
    const cur = activeCurrency();
    const due = dueMinorOf();
    const paid = paidMinorOf(cur);
    if (due <= 0) { showToast(t('toastNoSale')); return; }
    if (paid < due) { showToast(t('toastNeedMore')); return; }

    const changeMinor = paid - due;
    const breakdown = calculateChange(changeMinor, cur, disabledSet());
    const sale = {
      id: crypto.getRandomValues(new Uint32Array(4)).join('-'),
      at: new Date().toISOString(),
      dueMinor: due,
      paidMinor: paid,
      changeMinor,
      paidCounts: { ...state.paidCounts },
      changeCounts: { ...breakdown.counts }
    };
    completing = true;
    const code = state.currencyCode;
    const digits = state.dueDigits;
    const ok = await saveState(ledger => {
      if (ledger.sales.some(row => row.id === sale.id)) return false;
      ledger.sales.push(sale);
      if (ledger.sales.length > 500) ledger.sales.shift();
    }, true);
    completing = false;
    if (!ok) return;
    if (state.currencyCode === code && state.dueDigits === digits && same(state.paidCounts, sale.paidCounts)) {
      state.dueDigits = '';
      state.paidCounts = {};
      undoStack = [];
    }
    renderOrder();
    showToast(t('toastCompletedFmt', {
      due: formatMoney(due, cur),
      change: formatMoney(changeMinor, cur)
    }));
  }

  function undoLast() {
    const prev = undoStack.pop();
    if (!prev) return;
    state.dueDigits = prev.dueDigits;
    state.paidCounts = prev.paidCounts;
    saveState();
    renderOrder();
    showToast(t('toastUndone'));
  }

  function clearCurrentOrder() {
    if (dueMinorOf() === 0 && paidMinorOf() === 0) return;
    pushUndo();
    state.dueDigits = '';
    state.paidCounts = {};
    saveState();
    renderOrder();
  }

  // Ledger & Closing Denomination Reconciliation Dialog
  function setLedgerTab(tab) {
    ledgerTab = tab;
    const isClosing = tab === 'closing';
    el('tabClosing').setAttribute('aria-selected', String(isClosing));
    el('tabHistory').setAttribute('aria-selected', String(!isClosing));
    el('panelClosing').hidden = !isClosing;
    el('panelHistory').hidden = isClosing;
  }

  function renderLedger() {
    const cur = activeCurrency();
    const ledger = ensureLedger();
    const summary = computeLedgerSummary(ledger.sales, ledger.floatCounts, ledger.actualCounts, cur);

    el('statSalesVal').textContent = String(summary.saleCount);
    el('statRevenueVal').textContent = formatMoney(summary.totalSalesMinor, cur);
    el('statPaidVal').textContent = formatMoney(summary.totalPaidMinor, cur);
    el('statChangeVal').textContent = formatMoney(summary.totalChangeMinor, cur);

    const tbody = el('reconBody');
    tbody.replaceChildren();
    for (const row of summary.rows) {
      const tr = document.createElement('tr');
      const tdDenom = document.createElement('td');
      tdDenom.textContent = row.denom.label;
      if (row.legacy) {
        const tag = document.createElement('span');
        tag.className = 'legacy-tag';
        tag.textContent = t('legacyDenomTag');
        tdDenom.append(tag);
      }

      const tdFloat = document.createElement('td');
      const floatInput = document.createElement('input');
      floatInput.type = 'number';
      floatInput.min = '0';
      floatInput.max = '99999';
      floatInput.step = '1';
      floatInput.inputMode = 'numeric';
      floatInput.className = 'recon-input';
      floatInput.value = String(row.float);
      floatInput.setAttribute('aria-label', t('floatAriaFmt', { denom: row.denom.label }));
      floatInput.addEventListener('input', () => {
        const val = Math.max(0, Math.min(99999, Math.trunc(Number(floatInput.value) || 0)));
        ledger.floatCounts[String(row.denom.value)] = val;
        saveState(latest => { latest.floatCounts[String(row.denom.value)] = val; });
        renderLedgerTotalsOnly();
      });
      floatInput.addEventListener('blur', () => {
        const val = Math.max(0, Math.min(99999, Math.trunc(Number(floatInput.value) || 0)));
        floatInput.value = String(val);
      });
      tdFloat.append(floatInput);

      const tdIn = document.createElement('td');
      tdIn.textContent = row.inflow ? '+' + row.inflow : '0';

      const tdOut = document.createElement('td');
      tdOut.textContent = row.outflow ? '−' + row.outflow : '0';

      const tdExp = document.createElement('td');
      tdExp.dataset.expectedFor = String(row.denom.value);
      tdExp.textContent = String(row.expected);

      const tdActual = document.createElement('td');
      const actInput = document.createElement('input');
      actInput.type = 'number';
      actInput.min = '0';
      actInput.max = '99999';
      actInput.step = '1';
      actInput.inputMode = 'numeric';
      actInput.className = 'recon-input';
      actInput.placeholder = String(row.expected);
      actInput.value = row.hasActual ? String(row.actual) : '';
      actInput.setAttribute('aria-label', t('actualAriaFmt', { denom: row.denom.label }));
      actInput.addEventListener('input', () => {
        const k = String(row.denom.value);
        if (actInput.value.trim() === '') delete ledger.actualCounts[k];
        else ledger.actualCounts[k] = Math.max(0, Math.min(99999, Math.trunc(Number(actInput.value) || 0)));
        const value = ledger.actualCounts[k];
        saveState(latest => {
          if (value === undefined) delete latest.actualCounts[k];
          else latest.actualCounts[k] = value;
        });
        renderLedgerTotalsOnly();
      });
      tdActual.append(actInput);

      const tdDiff = document.createElement('td');
      tdDiff.dataset.diffFor = String(row.denom.value);
      if (!row.hasActual) {
        tdDiff.className = 'diff-pending';
        tdDiff.textContent = '—';
      } else {
        tdDiff.className = row.diff === 0 ? 'diff-ok' : 'diff-bad';
        tdDiff.textContent = row.diff === 0 ? '0' : (row.diff > 0 ? '+' + row.diff : '−' + Math.abs(row.diff));
      }

      tr.append(tdDenom, tdFloat, tdIn, tdOut, tdExp, tdActual, tdDiff);
      tbody.append(tr);
    }

    renderLedgerTotalsOnly();

    // Sales list (newest first)
    const list = el('salesList');
    list.replaceChildren();
    el('salesEmpty').hidden = ledger.sales.length > 0;
    for (let i = ledger.sales.length - 1; i >= 0; i--) {
      const s = ledger.sales[i];
      const li = document.createElement('li');
      const meta = document.createElement('div');
      meta.className = 'sale-meta';
      const title = document.createElement('strong');
      title.textContent = `#${i + 1} · ${formatMoney(s.dueMinor, cur)}`;
      const time = document.createElement('span');
      time.className = 'sale-time';
      try {
        time.textContent = new Date(s.at).toLocaleTimeString(currentLang(), { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      } catch {
        time.textContent = s.at.slice(11, 19);
      }
      meta.append(title, time);
      const right = document.createElement('span');
      right.textContent = `${t('paidLabel')} ${formatMoney(s.paidMinor, cur)} → ${t('changeLabel')} ${formatMoney(s.changeMinor, cur)}`;
      li.append(meta, right);
      list.append(li);
    }

    el('undoLastSaleBtn').disabled = ledger.sales.length === 0;
    resetClearConfirm();
  }

  function renderLedgerTotalsOnly() {
    const cur = activeCurrency();
    const ledger = ensureLedger();
    const summary = computeLedgerSummary(ledger.sales, ledger.floatCounts, ledger.actualCounts, cur);
    for (const row of summary.rows) {
      const expCell = el('reconBody').querySelector(`[data-expected-for="${row.denom.value}"]`);
      if (expCell) expCell.textContent = String(row.expected);
      const diffCell = el('reconBody').querySelector(`[data-diff-for="${row.denom.value}"]`);
      if (diffCell) {
        if (!row.hasActual) {
          diffCell.className = 'diff-pending';
          diffCell.textContent = '—';
        } else {
          diffCell.className = row.diff === 0 ? 'diff-ok' : 'diff-bad';
          diffCell.textContent = row.diff === 0 ? '0' : (row.diff > 0 ? '+' + row.diff : '−' + Math.abs(row.diff));
        }
      }
      const actInput = expCell?.nextElementSibling?.querySelector('input');
      if (actInput) actInput.placeholder = String(row.expected);
    }
    el('totalExpectedVal').textContent = formatMoney(summary.totalExpectedMinor, cur);
    el('totalActualVal').textContent = summary.countedRowCount > 0
      ? formatMoney(summary.totalActualMinor, cur) : '—';
    const diffNode = el('totalDiffVal');
    if (!summary.allCounted) {
      diffNode.textContent = t('diffPendingFmt', { count: summary.uncountedRowCount });
      diffNode.className = 'diff-pending';
    } else if (summary.totalDiffMinor === 0) {
      diffNode.textContent = t('diffBalanced');
      diffNode.className = 'diff-ok';
    } else {
      const sign = summary.totalDiffMinor > 0 ? '+' : '';
      diffNode.textContent = sign + formatMoney(summary.totalDiffMinor, cur);
      diffNode.className = 'diff-bad';
    }
    el('fillExpectedBtn').disabled = summary.allCounted;
  }

  function resetClearConfirm() {
    clearConfirmArmed = false;
    el('clearSessionBtn').textContent = t('clearSessionBtn');
    el('cancelClearSessionBtn').hidden = true;
  }

  function buildClosingReportText() {
    const cur = activeCurrency();
    const ledger = ensureLedger();
    const summary = computeLedgerSummary(ledger.sales, ledger.floatCounts, ledger.actualCounts, cur);
    const now = new Date().toLocaleString(currentLang());
    const diffSummary = !summary.allCounted
      ? t('diffPendingFmt', { count: summary.uncountedRowCount })
      : (summary.totalDiffMinor === 0
        ? t('diffBalanced')
        : (summary.totalDiffMinor > 0 ? '+' : '') + formatMoney(summary.totalDiffMinor, cur));
    const lines = [
      t('reportTitle') + ` (${cur.code})`,
      `${t('reportDate')}: ${now}`,
      `${t('reportSales')}: ${summary.saleCount}`,
      `${t('reportRevenue')}: ${formatMoney(summary.totalSalesMinor, cur)}`,
      `${t('reportFloat')}: ${formatMoney(summary.totalFloatMinor, cur)}`,
      `${t('reportExpected')}: ${formatMoney(summary.totalExpectedMinor, cur)}`,
      `${t('reportActual')}: ${summary.countedRowCount > 0 ? formatMoney(summary.totalActualMinor, cur) : '—'}`,
      `${t('reportDiff')}: ${diffSummary}`,
      '---'
    ];
    for (const r of summary.rows) {
      const actText = r.hasActual ? String(r.actual) : '—';
      lines.push(`${r.denom.label}: ${t('colFloat')} ${r.float} | +${r.inflow} | −${r.outflow} | ${t('colExpected')} ${r.expected} | ${t('colActual')} ${actText}`);
    }
    return lines.join('\n');
  }

  async function copyTextSafe(text, okMsg, failMsg) {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        showToast(okMsg);
        return true;
      }
    } catch {}
    try {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.append(area);
      area.select();
      const ok = document.execCommand('copy');
      area.remove();
      showToast(ok ? okMsg : failMsg);
      return ok;
    } catch {
      showToast(failMsg);
      return false;
    }
  }

  // Currency Dialog
  function populateCurrencyOptions() {
    const sel = el('currencySelect');
    const prev = state.currencyCode;
    sel.replaceChildren();
    const list = [
      ['TWD', 'currencyTWD'],
      ['JPY', 'currencyJPY'],
      ['USD', 'currencyUSD'],
      ['EUR', 'currencyEUR'],
      ['HKD', 'currencyHKD'],
      ['CUSTOM', 'currencyCUSTOM']
    ];
    for (const [code, key] of list) {
      sel.add(new Option(t(key), code));
    }
    sel.value = prev;
  }

  function renderCurrencyDialog() {
    populateCurrencyOptions();
    const isCustom = state.currencyCode === 'CUSTOM';
    el('customCurrencyFields').hidden = !isCustom;
    el('customSymbol').value = state.customCurrency.symbol;
    el('customDecimals').value = String(state.customCurrency.decimals);
    el('customBills').value = state.customCurrency.billsText;
    el('customCoins').value = state.customCurrency.coinsText;
    el('customError').hidden = true;

    const cur = activeCurrency();
    const disabled = disabledSet();
    const box = el('changeDenomToggles');
    box.replaceChildren();
    for (const d of cur.denoms) {
      const label = document.createElement('label');
      label.className = 'toggle-chip';
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = !disabled.has(d.value);
      cb.addEventListener('change', () => {
        const next = new Set(state.disabledByCurrency[state.currencyCode] || []);
        if (cb.checked) next.delete(d.value);
        else next.add(d.value);
        state.disabledByCurrency[state.currencyCode] = [...next];
        saveState();
        syncPrefCheckboxes();
        renderDenomBoard();
        renderOrder();
      });
      const txt = document.createElement('span');
      txt.textContent = d.label;
      label.append(cb, txt);
      box.append(label);
    }
  }

  function syncPrefCheckboxes() {
    el('prefShowTip').checked = state.showTip;
  }

  // Translation & meta syncing
  function populateLanguageOptions() {
    languageSelect.replaceChildren();
    languageSelect.add(new Option('', 'auto'));
    for (const [code, text] of Object.entries(messages)) {
      languageSelect.add(new Option(text.name, code));
    }
  }

  function translate() {
    const code = currentLang();
    const dict = messages[code] || messages.en;
    document.documentElement.lang = code;
    document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
    document.title = dict.appName;
    languageSelect.options[0].textContent = dict.auto;
    languageSelect.value = langChoice || 'auto';
    for (const id of ['language', 'help', 'close']) {
      if (el(id)) el(id).setAttribute('aria-label', dict[id]);
    }
    el('ledgerClose').setAttribute('aria-label', dict.close);
    el('currencyClose').setAttribute('aria-label', dict.close);
    el('keyBackBtn').setAttribute('aria-label', dict.backspaceKey);
    el('keyDotBtn').setAttribute('aria-label', dict.decimalKeyAria);
    for (const node of document.querySelectorAll('[data-text]')) {
      const k = node.dataset.text;
      if (Object.hasOwn(dict, k)) node.textContent = dict[k];
    }
    const fb = el('feedback');
    if (fb) {
      const ver = typeof RELEASE === 'string' ? RELEASE : '';
      const params = new URLSearchParams({ app: 'change-tray', v: ver, lang: code });
      fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
    }
    syncPrefCheckboxes();
    renderDenomBoard();
    renderOrder();
    if (currencyDialog.open) renderCurrencyDialog();
    if (ledgerDialog.open) renderLedger();
  }

  // Wire all interactive controls
  el('version').textContent = RELEASE;
  populateLanguageOptions();

  languageSelect.onchange = () => {
    langChoice = matchLanguage(languageSelect.value);
    try {
      if (langChoice) localStorage.setItem(LANG_KEY, langChoice);
      else localStorage.removeItem(LANG_KEY);
    } catch {}
    if (location.protocol !== 'file:') {
      const url = new URL(location.href);
      url.searchParams.delete('lang');
      history.replaceState(null, '', url);
    }
    translate();
  };
  window.addEventListener('languagechange', () => { if (!langChoice) translate(); });

  el('help').onclick = () => {
    syncPrefCheckboxes();
    helpDialog.showModal();
  };
  el('shareBtn').onclick = async () => {
    const shareUrl = location.protocol === 'file:'
      ? 'https://peterkuo.github.io/change-tray/'
      : location.origin + location.pathname;
    if (navigator.share) {
      try {
        await navigator.share({ title: t('appName'), url: shareUrl });
        return;
      } catch (err) {
        if (err?.name === 'AbortError') return;
      }
    }
    await copyTextSafe(shareUrl, t('shareCopied'), t('shareFailed'));
  };

  el('prefShowTip').onchange = () => {
    state.showTip = el('prefShowTip').checked;
    saveState();
    renderOrder();
  };

  // Keypad button wiring
  for (const btn of document.querySelectorAll('#keypad .key-btn')) {
    btn.addEventListener('click', () => handleKey(btn.dataset.key));
  }

  el('roundUpTip').onclick = applyRoundUpTip;
  el('disabledNotice').onclick = () => {
    renderCurrencyDialog();
    currencyDialog.showModal();
  };
  el('exactPayBtn').onclick = applyExactPayment;
  el('undoBtn').onclick = undoLast;
  el('completeBtn').onclick = completeSale;
  el('clearOrderBtn').onclick = clearCurrentOrder;

  // Currency dialog wiring
  el('currencyBtn').onclick = () => {
    renderCurrencyDialog();
    currencyDialog.showModal();
  };
  el('currencySelect').onchange = () => {
    const next = el('currencySelect').value;
    state.currencyCode = next;
    state.dueDigits = '';
    state.paidCounts = {};
    undoStack = [];
    saveState();
    renderCurrencyDialog();
    renderDenomBoard();
    renderOrder();
  };
  el('applyCustomBtn').onclick = () => {
    const symbol = el('customSymbol').value.trim().slice(0, 6) || '$';
    const decimals = Number(el('customDecimals').value) === 2 ? 2 : 0;
    const billsText = el('customBills').value.trim();
    const coinsText = el('customCoins').value.trim();
    const bills = parseCustomDenomList(billsText, decimals);
    const coins = parseCustomDenomList(coinsText, decimals);
    if (!bills.length && !coins.length) {
      el('customError').textContent = t('customInvalid');
      el('customError').hidden = false;
      return;
    }
    state.currencyCode = 'CUSTOM';
    state.customCurrency = { symbol, decimals, billsText, coinsText };
    state.dueDigits = '';
    state.paidCounts = {};
    state.disabledByCurrency.CUSTOM = [];
    undoStack = [];
    saveState();
    renderCurrencyDialog();
    renderDenomBoard();
    renderOrder();
  };
  el('currencyResetBtn').onclick = () => {
    state.disabledByCurrency[state.currencyCode] = [];
    saveState();
    syncPrefCheckboxes();
    renderCurrencyDialog();
    renderDenomBoard();
    renderOrder();
  };

  // Ledger dialog wiring
  el('ledgerBtn').onclick = () => {
    setLedgerTab(ledgerTab);
    renderLedger();
    ledgerDialog.showModal();
  };
  el('tabClosing').onclick = () => setLedgerTab('closing');
  el('tabHistory').onclick = () => setLedgerTab('history');
  el('fillExpectedBtn').onclick = () => {
    const cur = activeCurrency();
    const ledger = ensureLedger();
    const before = structuredClone(ledger);
    const summary = computeLedgerSummary(ledger.sales, ledger.floatCounts, ledger.actualCounts, cur);
    for (const row of summary.rows) {
      if (!row.hasActual) {
        ledger.actualCounts[String(row.denom.value)] = Math.max(0, row.expected);
      }
    }
    const counts = { ...ledger.actualCounts };
    saveState(latest => {
      if (!same(latest, before)) return false;
      latest.actualCounts = counts;
    });
    renderLedger();
  };
  el('copyReportBtn').onclick = () => copyTextSafe(buildClosingReportText(), t('reportCopied'), t('shareFailed'));
  el('undoLastSaleBtn').onclick = async () => {
    const ledger = ensureLedger();
    if (!ledger.sales.length) return;
    const last = ledger.sales.at(-1);
    if (!await saveState(latest => {
      if (!same(latest.sales.at(-1), last)) return false;
      latest.sales.pop();
    })) return;
    renderLedger();
    renderTopBadges();
    showToast(t('toastUndone'));
  };
  let clearTarget;
  el('clearSessionBtn').onclick = async () => {
    if (!clearConfirmArmed) {
      clearTarget = structuredClone(ensureLedger());
      clearConfirmArmed = true;
      el('clearSessionBtn').textContent = t('clearSessionConfirm');
      el('cancelClearSessionBtn').hidden = false;
      return;
    }
    const target = clearTarget;
    resetClearConfirm();
    if (!await saveState(latest => {
      if (!same(latest, target)) return false;
      Object.assign(latest, emptyLedger());
    })) return;
    renderLedger();
    renderTopBadges();
    showToast(t('toastCleared'));
  };
  el('cancelClearSessionBtn').onclick = resetClearConfirm;

  // Global error escape hatch
  function showFatal() {
    el('fatalBanner').hidden = false;
  }
  window.addEventListener('error', showFatal);
  window.addEventListener('unhandledrejection', showFatal);
  el('fatalReload').onclick = () => window.history.go(0);
  el('fatalReset').onclick = () => {
    try { localStorage.removeItem(STATE_KEY); } catch {}
    state = defaultState();
    undoStack = [];
    el('fatalBanner').hidden = true;
    translate();
  };

  // Close dialogs nicely on backdrop click
  for (const dlg of [helpDialog, currencyDialog, ledgerDialog]) {
    dlg.addEventListener('click', event => {
      if (event.target === dlg) dlg.close();
    });
  }

  // Keyboard ergonomics
  document.addEventListener('keydown', event => {
    if (event.defaultPrevented) return;
    const tag = event.target?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    const anyOpen = helpDialog.open || currencyDialog.open || ledgerDialog.open;
    if (event.key === '?' && !event.ctrlKey && !event.metaKey) {
      event.preventDefault();
      if (helpDialog.open) helpDialog.close();
      else { syncPrefCheckboxes(); helpDialog.showModal(); }
      return;
    }
    if (anyOpen) return;
    if (event.ctrlKey || event.metaKey) {
      if (event.key.toLowerCase() === 'z' && !event.shiftKey) {
        event.preventDefault();
        undoLast();
      }
      return;
    }
    if (/^\d$/.test(event.key)) {
      event.preventDefault();
      handleKey(event.key);
    } else if (event.key === '.') {
      event.preventDefault();
      handleKey('.');
    } else if (event.key === 'Backspace') {
      event.preventDefault();
      handleKey('back');
    } else if (event.key === 'Delete' || event.key.toLowerCase() === 'c') {
      event.preventDefault();
      handleKey('clear');
    } else if (event.key === 'Enter') {
      if (dueMinorOf() > 0 && paidMinorOf() >= dueMinorOf()) {
        event.preventDefault();
        completeSale();
      } else if (event.target?.closest?.('#keypad, #clearOrderBtn')) {
        event.preventDefault();
      }
    } else if (event.key.toLowerCase() === 'z') {
      event.preventDefault();
      undoLast();
    }
  });

  translate();
  if (!navigator.locks) showToast(t('singleTab'));
})();
