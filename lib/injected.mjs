/**
 * Builds the self-contained browser script injected into Antigravity Desktop pages.
 * Renders a native-styled Thinking Effort quick-switcher pill beside each Model Selector
 * trigger so Low / Medium / High / XHigh effort stays 1-click adjustable even when
 * Knowledge Work (Project 4K / PRODUCT_SKIN_NON_TECHNICAL) hides native effort controls.
 */

export function buildInjectedScript({ version = '1.0.0' } = {}) {
  const safeVersion = JSON.stringify(String(version));
  return `(() => {
  'use strict';
  const VERSION = ${safeVersion};
  const GUARD_KEY = '__AGY_EFFORT_PILL_VERSION__';
  const CLEANUP_KEY = '__AGY_EFFORT_PILL_CLEANUP__';
  const STORAGE_MODE_KEY = 'agy-effort-pill-visibility';

  if (window[GUARD_KEY] === VERSION && typeof window[CLEANUP_KEY] === 'function') {
    return;
  }
  try {
    if (typeof window[CLEANUP_KEY] === 'function') {
      window[CLEANUP_KEY]();
    }
  } catch {}
  window[GUARD_KEY] = VERSION;

  const EFFORT_ORDER = ['minimal', 'low', 'medium', 'high', 'xhigh', 'max'];
  const TIER_ALIASES = {
    minimal: 'minimal',
    min: 'minimal',
    low: 'low',
    medium: 'medium',
    med: 'medium',
    high: 'high',
    xhigh: 'xhigh',
    extra: 'xhigh',
    'extra high': 'xhigh',
    extra_high: 'xhigh',
    'extra-high': 'xhigh',
    max: 'max',
  };
  const LABELS_EN = {
    minimal: 'Minimal',
    low: 'Low',
    medium: 'Medium',
    high: 'High',
    xhigh: 'XHigh',
    max: 'Max',
  };
  const LABELS_ZH = {
    minimal: '最低',
    low: '低',
    medium: '中',
    high: '高',
    xhigh: '超高',
    max: '最高',
  };
  const DESCS_EN = {
    minimal: 'Fastest replies, minimal thinking',
    low: 'Quick responses, lower quota use',
    medium: 'Balanced speed and reasoning',
    high: 'Deep reasoning for hard tasks',
    xhigh: 'Maximum depth, higher quota use',
    max: 'Maximum reasoning budget',
  };
  const DESCS_ZH = {
    minimal: '极速回复，几乎不耗推理时间',
    low: '快速响应，消耗配额更低',
    medium: '速度与思考深度均衡',
    high: '深度推理，适合复杂问题',
    xhigh: '极限深度思考，耗时与配额更高',
    max: '最高推理预算',
  };
  const LABEL_EFFORT_RE = /^(.*?)\\s*\\((Extra\\s+High|Minimal|Low|Medium|High|Extra|XHigh|Max)(?:\\s+thinking)?\\)\\s*$/i;

  function normalizeTierKey(raw) {
    const key = String(raw || '').trim().toLowerCase().replace(/\\s+/g, ' ');
    return TIER_ALIASES[key] || key;
  }

  function tierSortRank(tierKey) {
    const idx = EFFORT_ORDER.indexOf(normalizeTierKey(tierKey));
    return idx >= 0 ? idx : EFFORT_ORDER.length + 1;
  }

  function tierLevel(tierKey) {
    const norm = normalizeTierKey(tierKey);
    if (norm === 'minimal' || norm === 'low') return 1;
    if (norm === 'medium') return 2;
    if (norm === 'high') return 3;
    if (norm === 'xhigh' || norm === 'max') return 4;
    return 2;
  }

  function isChineseUI() {
    const agLang = (document.documentElement.getAttribute('data-ag-lang') || '').toLowerCase();
    if (agLang.startsWith('zh')) return true;
    if (agLang.startsWith('en')) return false;
    const trigger = document.querySelector('[data-testid="model-selector-trigger"]');
    const aria = trigger ? trigger.getAttribute('aria-label') || '' : '';
    if (aria.includes('模型')) return true;
    if (document.querySelector('button[aria-label="发送消息"], button[aria-label="复制"]')) return true;
    const htmlLang = (document.documentElement.lang || '').toLowerCase();
    return htmlLang.startsWith('zh');
  }

  function isDarkUI() {
    const html = document.documentElement;
    if (html.getAttribute('data-ag-theme-mode') === 'dark') return true;
    if (html.getAttribute('data-ag-theme-mode') === 'light') return false;
    if (html.classList.contains('dark') || document.body?.classList.contains('dark')) return true;
    try {
      const cs = getComputedStyle(html).colorScheme || '';
      if (cs.includes('dark') && !cs.includes('light')) return true;
    } catch {}
    return false;
  }

  function formatEffortLabel(tierKey, zh) {
    const norm = normalizeTierKey(tierKey);
    return (zh ? LABELS_ZH[norm] : LABELS_EN[norm]) || String(tierKey || '').trim() || 'Medium';
  }

  function formatEffortDesc(tierKey, zh) {
    const norm = normalizeTierKey(tierKey);
    return (zh ? DESCS_ZH[norm] : DESCS_EN[norm]) || '';
  }

  function parseModelLabelEffort(label) {
    const m = String(label || '').trim().match(LABEL_EFFORT_RE);
    if (!m) return null;
    return { baseName: m[1].trim(), tierKey: normalizeTierKey(m[2]) };
  }

  function sameModelOption(a, b) {
    if (!a || !b) return false;
    if (a === b) return true;
    if (a.modelId && b.modelId && a.modelId === b.modelId) return true;
    if (a.value !== undefined && b.value !== undefined && a.value === b.value) return true;
    if (a.label && b.label && a.label === b.label) return true;
    return false;
  }

  function getVisibilityMode() {
    try {
      const v = localStorage.getItem(STORAGE_MODE_KEY);
      if (v === 'when-hidden' || v === 'always') return v;
    } catch {}
    return 'always';
  }

  function setVisibilityMode(mode) {
    try {
      localStorage.setItem(STORAGE_MODE_KEY, mode === 'when-hidden' ? 'when-hidden' : 'always');
    } catch {}
  }

  function getReactFiber(el) {
    if (!el || typeof el !== 'object') return null;
    const keys = Object.keys(el);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      if (k.startsWith('__reactFiber$') || k.startsWith('__reactInternalInstance$')) {
        return el[k];
      }
    }
    return null;
  }

  function readContextFromTrigger(trigger) {
    let f = getReactFiber(trigger);
    let fallbackProps = null;
    for (let i = 0; i < 26 && f; i++, f = f.return) {
      const mp = f.memoizedProps;
      if (!mp || typeof mp !== 'object') continue;
      const val = mp.value;
      if (
        val &&
        typeof val === 'object' &&
        typeof val.setSelectedModel === 'function' &&
        'selectedModel' in val &&
        (val.effortIndex || Array.isArray(val.modelOptions))
      ) {
        return val;
      }
      if (!fallbackProps && Array.isArray(mp.modelOptions) && typeof mp.setSelectedModel === 'function' && 'selectedModel' in mp) {
        fallbackProps = mp;
      }
    }
    return fallbackProps;
  }

  function extractEffortState(trigger) {
    const ctx = readContextFromTrigger(trigger);
    if (!ctx) return null;
    if (ctx.bestOfNConfig?.isBestOfNEnabled && (ctx.bestOfNConfig.selectedBestOfNModels?.length || 0) > 0) {
      return null;
    }
    const selected = ctx.selectedModel;
    if (!selected || typeof selected !== 'object') return null;
    const setSelectedModel = typeof ctx.setSelectedModel === 'function' ? ctx.setSelectedModel : null;
    if (!setSelectedModel) return null;

    let matched = null;
    if (ctx.effortIndex && typeof ctx.effortIndex.entries === 'function') {
      for (const [family, tierMap] of ctx.effortIndex.entries()) {
        if (!tierMap || typeof tierMap.entries !== 'function') continue;
        let currentTierKey = null;
        const tiers = [];
        for (const [rawTierKey, opt] of tierMap.entries()) {
          if (!opt || typeof opt !== 'object') continue;
          const tierKey = normalizeTierKey(rawTierKey);
          if (sameModelOption(selected, opt)) currentTierKey = tierKey;
          tiers.push({ tierKey, option: opt, disabled: Boolean(opt.disabled) });
        }
        if (currentTierKey && tiers.length >= 2) {
          tiers.sort((a, b) => tierSortRank(a.tierKey) - tierSortRank(b.tierKey));
          const parsed = parseModelLabelEffort(selected.label);
          matched = {
            family: String(family),
            displayFamily: parsed?.baseName || String(selected.label || family),
            currentTierKey,
            tiers,
          };
          break;
        }
      }
    }

    if (!matched && Array.isArray(ctx.modelOptions)) {
      const parsedSel = parseModelLabelEffort(selected.label);
      if (parsedSel) {
        const tiers = [];
        const seen = new Set();
        for (const opt of ctx.modelOptions) {
          if (!opt || typeof opt !== 'object') continue;
          const p = parseModelLabelEffort(opt.label);
          if (!p || p.baseName !== parsedSel.baseName || seen.has(p.tierKey)) continue;
          seen.add(p.tierKey);
          tiers.push({ tierKey: p.tierKey, option: opt, disabled: Boolean(opt.disabled) });
        }
        if (tiers.length >= 2) {
          tiers.sort((a, b) => tierSortRank(a.tierKey) - tierSortRank(b.tierKey));
          matched = {
            family: parsedSel.baseName.toLowerCase().replace(/\\s+/g, '-'),
            displayFamily: parsedSel.baseName,
            currentTierKey: parsedSel.tierKey,
            tiers,
          };
        }
      }
    }

    if (!matched) return null;
    const locked = Boolean(trigger.disabled || trigger.getAttribute('aria-disabled') === 'true');
    return {
      ...matched,
      selectedModel: selected,
      hideThinkingEffort: Boolean(ctx.hideThinkingEffort),
      contextWindowSelected: ctx.contextWindow?.selected,
      setSelectedModel,
      locked,
    };
  }

  function buildBarsSvg(level, accentMax = false) {
    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('width', '13');
    svg.setAttribute('height', '13');
    svg.setAttribute('viewBox', '0 0 16 16');
    svg.setAttribute('fill', 'currentColor');
    svg.setAttribute('aria-hidden', 'true');
    svg.classList.add('agy-ep-bars');
    const specs = [
      { x: 1.5, y: 10.5, w: 2.4, h: 4 },
      { x: 5.1, y: 8, w: 2.4, h: 6.5 },
      { x: 8.7, y: 5.2, w: 2.4, h: 9.3 },
      { x: 12.3, y: 2.2, w: 2.4, h: 12.3 },
    ];
    for (let i = 0; i < specs.length; i++) {
      const s = specs[i];
      const active = i < level;
      const rect = document.createElementNS(svgNS, 'rect');
      rect.setAttribute('x', String(s.x));
      rect.setAttribute('y', String(s.y));
      rect.setAttribute('width', String(s.w));
      rect.setAttribute('height', String(s.h));
      rect.setAttribute('rx', '1');
      rect.setAttribute('opacity', active ? '0.95' : '0.24');
      if (active && accentMax && level >= 4) {
        rect.setAttribute('fill', 'var(--primary, currentColor)');
      }
      svg.appendChild(rect);
    }
    return svg;
  }

  function buildChevronSvg() {
    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('width', '14');
    svg.setAttribute('height', '14');
    svg.setAttribute('viewBox', '0 -960 960 960');
    svg.setAttribute('fill', 'currentColor');
    svg.setAttribute('aria-hidden', 'true');
    svg.classList.add('agy-ep-chevron');
    const p = document.createElementNS(svgNS, 'path');
    p.setAttribute('d', 'M480-357.85L253.85-584L296-626.15l184,184l184-184L706.15-584L480-357.85Z');
    svg.appendChild(p);
    return svg;
  }

  function buildCheckSvg() {
    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('width', '14');
    svg.setAttribute('height', '14');
    svg.setAttribute('viewBox', '0 -960 960 960');
    svg.setAttribute('fill', 'currentColor');
    svg.setAttribute('aria-hidden', 'true');
    svg.classList.add('agy-ep-check');
    const p = document.createElementNS(svgNS, 'path');
    p.setAttribute('d', 'M382-240 154-468l57-57 171 171 367-367 57 57-424 424Z');
    svg.appendChild(p);
    return svg;
  }

  // ---------- Styles ----------
  const STYLE_ID = 'agy-effort-pill-styles';
  function ensureStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = [
      '.agy-ep-wrap { display: inline-flex; align-items: center; flex-shrink: 0; }',
      '.agy-ep-btn {',
      '  display: inline-flex; align-items: center; gap: 4px;',
      '  height: 28px; padding: 0 6px 0 8px; border-radius: 9999px;',
      '  border: 1px solid transparent; background: transparent;',
      '  color: var(--secondary-foreground, inherit);',
      '  font-family: inherit; font-size: 13px; font-weight: 450; line-height: 1;',
      '  white-space: nowrap; user-select: none; outline: none; cursor: pointer;',
      '  transition: background-color 140ms ease, border-color 140ms ease, opacity 140ms ease;',
      '}',
      '.agy-ep-btn:hover:not([aria-disabled="true"]), .agy-ep-btn[aria-expanded="true"] {',
      '  background: var(--secondary, rgba(127, 127, 127, 0.1));',
      '}',
      '.agy-ep-btn:focus-visible {',
      '  box-shadow: 0 0 0 2px color-mix(in srgb, var(--primary, #2F75C3) 45%, transparent);',
      '}',
      '.agy-ep-btn[aria-disabled="true"] { opacity: 0.48; cursor: not-allowed; }',
      '.agy-ep-bars { flex-shrink: 0; display: block; }',
      '.agy-ep-chevron { flex-shrink: 0; opacity: 0.78; transition: transform 140ms ease; }',
      '.agy-ep-btn[aria-expanded="true"] .agy-ep-chevron { transform: rotate(180deg); }',
      '.agy-ep-popover {',
      '  position: fixed; z-index: 2147483000; min-width: 228px; max-width: 276px;',
      '  padding: 6px; border-radius: 12px;',
      '  background: var(--glass, var(--card, var(--background, #FFFFFF)));',
      '  color: var(--foreground, #1F1E1D);',
      '  border: 1px solid var(--card-border, var(--glass-border, rgba(128, 128, 128, 0.22)));',
      '  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.16), 0 2px 8px rgba(0, 0, 0, 0.08);',
      '  font-family: inherit; box-sizing: border-box;',
      '  animation: agy-ep-fade 110ms ease-out;',
      '}',
      '.agy-ep-popover[data-dark="1"] {',
      '  background: var(--glass, var(--card, var(--background, #1E1E1E)));',
      '  color: var(--foreground, #F2F2F2);',
      '  border-color: var(--card-border, rgba(255, 255, 255, 0.14));',
      '  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.45), 0 2px 10px rgba(0, 0, 0, 0.28);',
      '}',
      '@keyframes agy-ep-fade { from { opacity: 0; transform: translateY(3px); } to { opacity: 1; transform: translateY(0); } }',
      '.agy-ep-header {',
      '  display: flex; align-items: center; justify-content: space-between; gap: 8px;',
      '  padding: 5px 8px 6px; font-size: 11px; font-weight: 600; letter-spacing: 0.01em;',
      '  color: var(--muted-foreground, rgba(127, 127, 127, 0.9));',
      '}',
      '.agy-ep-family { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 155px; }',
      '.agy-ep-item {',
      '  width: 100%; display: flex; align-items: center; gap: 9px;',
      '  padding: 7px 8px; border: none; border-radius: 8px; background: transparent;',
      '  color: inherit; text-align: left; cursor: pointer; outline: none;',
      '  font-family: inherit; transition: background-color 100ms ease;',
      '}',
      '.agy-ep-item:hover:not(:disabled), .agy-ep-item:focus-visible:not(:disabled) {',
      '  background: var(--secondary, rgba(127, 127, 127, 0.12));',
      '}',
      '.agy-ep-item[aria-checked="true"] {',
      '  background: var(--onyx-selected, var(--secondary, rgba(127, 127, 127, 0.1)));',
      '}',
      '.agy-ep-item:disabled { opacity: 0.42; cursor: not-allowed; }',
      '.agy-ep-item-body { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; }',
      '.agy-ep-item-title { font-size: 13px; font-weight: 500; line-height: 1.25; }',
      '.agy-ep-item-desc { font-size: 11px; line-height: 1.25; opacity: 0.68; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }',
      '.agy-ep-check { flex-shrink: 0; color: var(--primary, currentColor); }',
      '.agy-ep-divider { height: 1px; margin: 5px 4px; background: var(--card-border, rgba(127, 127, 127, 0.18)); }',
      '.agy-ep-footer {',
      '  width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 8px;',
      '  padding: 5px 8px; border: none; border-radius: 7px; background: transparent;',
      '  color: var(--muted-foreground, inherit); opacity: 0.85;',
      '  font-family: inherit; font-size: 11px; cursor: pointer; outline: none;',
      '}',
      '.agy-ep-footer:hover, .agy-ep-footer:focus-visible {',
      '  background: var(--secondary, rgba(127, 127, 127, 0.1)); opacity: 1;',
      '}',
      '.agy-ep-badge {',
      '  font-size: 10px; padding: 1px 6px; border-radius: 9999px;',
      '  background: var(--secondary, rgba(127, 127, 127, 0.12));',
      '}',
    ].join('\\n');
    (document.head || document.documentElement).appendChild(style);
  }

  // ---------- Popover Management ----------
  let openPopover = null;
  let openPillBtn = null;
  let openTrigger = null;

  function closePopover(restoreFocus = false) {
    if (openPopover) {
      try { openPopover.remove(); } catch {}
      openPopover = null;
    }
    if (openPillBtn) {
      openPillBtn.setAttribute('aria-expanded', 'false');
      if (restoreFocus && openPillBtn.isConnected) {
        try { openPillBtn.focus(); } catch {}
      }
      openPillBtn = null;
    }
    openTrigger = null;
  }

  function positionPopover(pop, anchorBtn) {
    const r = anchorBtn.getBoundingClientRect();
    const pr = pop.getBoundingClientRect();
    const margin = 8;
    let left = r.left;
    if (left + pr.width > window.innerWidth - margin) {
      left = Math.max(margin, window.innerWidth - pr.width - margin);
    }
    if (left < margin) left = margin;

    let top = r.top - pr.height - 6;
    if (top < margin) {
      top = Math.min(window.innerHeight - pr.height - margin, r.bottom + 6);
    }
    pop.style.left = Math.round(left) + 'px';
    pop.style.top = Math.round(top) + 'px';
  }

  function openMenuForTrigger(trigger, pillBtn) {
    const state = extractEffortState(trigger);
    if (!state || state.locked) {
      closePopover(false);
      return;
    }
    if (openPopover && openPillBtn === pillBtn) {
      closePopover(false);
      return;
    }
    closePopover(false);

    const zh = isChineseUI();
    const dark = isDarkUI();
    const pop = document.createElement('div');
    pop.className = 'agy-ep-popover';
    pop.setAttribute('role', 'menu');
    pop.setAttribute('data-agy-effort-popover', '1');
    pop.setAttribute('data-dark', dark ? '1' : '0');
    pop.setAttribute('aria-label', zh ? '思考强度' : 'Thinking effort');

    const header = document.createElement('div');
    header.className = 'agy-ep-header';
    const hTitle = document.createElement('span');
    hTitle.textContent = zh ? '思考强度' : 'Thinking effort';
    const hFam = document.createElement('span');
    hFam.className = 'agy-ep-family';
    hFam.textContent = state.displayFamily;
    header.appendChild(hTitle);
    header.appendChild(hFam);
    pop.appendChild(header);

    const itemButtons = [];
    for (const tier of state.tiers) {
      const isActive = tier.tierKey === state.currentTierKey;
      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'agy-ep-item';
      item.setAttribute('role', 'menuitemradio');
      item.setAttribute('aria-checked', isActive ? 'true' : 'false');
      item.setAttribute('data-effort-tier', tier.tierKey);
      if (tier.disabled) item.disabled = true;

      const lvl = tierLevel(tier.tierKey);
      item.appendChild(buildBarsSvg(lvl, true));

      const body = document.createElement('span');
      body.className = 'agy-ep-item-body';
      const title = document.createElement('span');
      title.className = 'agy-ep-item-title';
      title.textContent = formatEffortLabel(tier.tierKey, zh);
      body.appendChild(title);
      const desc = formatEffortDesc(tier.tierKey, zh);
      if (desc) {
        const descEl = document.createElement('span');
        descEl.className = 'agy-ep-item-desc';
        descEl.textContent = desc;
        body.appendChild(descEl);
      }
      item.appendChild(body);
      if (isActive) {
        item.appendChild(buildCheckSvg());
      }

      item.addEventListener('mousedown', (e) => e.preventDefault());
      item.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (tier.disabled) return;
        try {
          const fresh = extractEffortState(trigger) || state;
          const freshTier = fresh.tiers.find((t) => t.tierKey === tier.tierKey) || tier;
          if (!freshTier.disabled) {
            fresh.setSelectedModel(freshTier.option, fresh.contextWindowSelected);
          }
        } catch (err) {
          console.error('[effort-pill] Failed to switch effort:', err);
        }
        closePopover(false);
        scheduleSync();
        setTimeout(scheduleSync, 80);
        setTimeout(scheduleSync, 260);
      });
      pop.appendChild(item);
      if (!tier.disabled) itemButtons.push(item);
    }

    const divider = document.createElement('div');
    divider.className = 'agy-ep-divider';
    pop.appendChild(divider);

    const visMode = getVisibilityMode();
    const footer = document.createElement('button');
    footer.type = 'button';
    footer.className = 'agy-ep-footer';
    footer.setAttribute('data-agy-ep-vis-toggle', '1');
    const fLabel = document.createElement('span');
    fLabel.textContent = zh ? '显示时机' : 'Visibility';
    const fBadge = document.createElement('span');
    fBadge.className = 'agy-ep-badge';
    fBadge.textContent = visMode === 'when-hidden'
      ? (zh ? '仅精简模式' : 'Only when hidden')
      : (zh ? '始终显示' : 'Always show');
    footer.appendChild(fLabel);
    footer.appendChild(fBadge);
    footer.addEventListener('mousedown', (e) => e.preventDefault());
    footer.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const next = getVisibilityMode() === 'when-hidden' ? 'always' : 'when-hidden';
      setVisibilityMode(next);
      closePopover(false);
      scheduleSync();
    });
    pop.appendChild(footer);

    pop.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closePopover(true);
        return;
      }
      if (!itemButtons.length) return;
      const curIdx = itemButtons.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        const nextIdx = curIdx >= 0 ? (curIdx + 1) % itemButtons.length : 0;
        itemButtons[nextIdx].focus();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        const prevIdx = curIdx >= 0 ? (curIdx - 1 + itemButtons.length) % itemButtons.length : itemButtons.length - 1;
        itemButtons[prevIdx].focus();
      }
    });

    document.body.appendChild(pop);
    positionPopover(pop, pillBtn);
    pillBtn.setAttribute('aria-expanded', 'true');
    openPopover = pop;
    openPillBtn = pillBtn;
    openTrigger = trigger;
  }

  // ---------- Pill Lifecycle ----------
  const triggerToWrap = new WeakMap();
  const liveWraps = new Set();

  function removeWrapForTrigger(trigger) {
    const wrap = triggerToWrap.get(trigger);
    if (!wrap) return;
    if (openTrigger === trigger) closePopover(false);
    try { wrap.remove(); } catch {}
    liveWraps.delete(wrap);
    triggerToWrap.delete(trigger);
  }

  function findInsertTarget(trigger) {
    const host = trigger.closest('.no-focus-agent-input') || trigger.parentElement;
    if (!host || !host.parentElement) return null;
    return { host, container: host.parentElement };
  }

  function syncTrigger(trigger, zh, visMode) {
    const state = extractEffortState(trigger);
    if (!state || (visMode === 'when-hidden' && !state.hideThinkingEffort)) {
      removeWrapForTrigger(trigger);
      return;
    }

    const target = findInsertTarget(trigger);
    if (!target) {
      removeWrapForTrigger(trigger);
      return;
    }

    let wrap = triggerToWrap.get(trigger);
    let btn = wrap ? wrap.querySelector('[data-agy-effort-pill="1"]') : null;
    if (!wrap || !btn) {
      wrap = document.createElement('div');
      wrap.className = 'agy-ep-wrap';
      wrap.setAttribute('data-agy-effort-wrap', '1');
      wrap.setAttribute('data-no-drag', '');

      btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'agy-ep-btn';
      btn.setAttribute('data-agy-effort-pill', '1');
      btn.setAttribute('data-no-drag', '');
      btn.setAttribute('aria-haspopup', 'menu');
      btn.setAttribute('aria-expanded', 'false');
      btn.addEventListener('mousedown', (e) => e.preventDefault());
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        openMenuForTrigger(trigger, btn);
      });
      wrap.appendChild(btn);
      triggerToWrap.set(trigger, wrap);
      liveWraps.add(wrap);
      wrap.__agyTrigger = trigger;
    }

    // Ensure wrap sits right next to trigger host inside the flex toolbar row
    if (wrap.parentElement !== target.container || wrap.previousElementSibling !== target.host) {
      target.host.insertAdjacentElement('afterend', wrap);
    }

    const labelText = formatEffortLabel(state.currentTierKey, zh);
    const sig = [
      state.family,
      state.currentTierKey,
      state.locked ? '1' : '0',
      zh ? 'zh' : 'en',
      state.tiers.map((t) => t.tierKey + (t.disabled ? '!' : '')).join(','),
    ].join('|');

    if (btn.dataset.agyEffortSig !== sig) {
      btn.dataset.agyEffortSig = sig;
      btn.dataset.effortTier = state.currentTierKey;
      btn.dataset.effortFamily = state.family;
      if (state.locked) {
        btn.setAttribute('aria-disabled', 'true');
      } else {
        btn.removeAttribute('aria-disabled');
      }
      const ariaLabel = zh
        ? '思考强度：' + labelText + '（' + state.displayFamily + '）'
        : 'Thinking effort: ' + labelText + ' (' + state.displayFamily + ')';
      btn.setAttribute('aria-label', ariaLabel);
      btn.title = ariaLabel;

      const lvl = tierLevel(state.currentTierKey);
      btn.textContent = '';
      btn.appendChild(buildBarsSvg(lvl, true));
      const span = document.createElement('span');
      span.className = 'agy-ep-label';
      span.textContent = labelText;
      btn.appendChild(span);
      if (!state.locked) {
        btn.appendChild(buildChevronSvg());
      }
    }
  }

  function syncAll() {
    ensureStyles();
    const zh = isChineseUI();
    const visMode = getVisibilityMode();
    const triggers = document.querySelectorAll('[data-testid="model-selector-trigger"]');
    const activeSet = new Set();
    for (let i = 0; i < triggers.length; i++) {
      const tr = triggers[i];
      activeSet.add(tr);
      try {
        syncTrigger(tr, zh, visMode);
      } catch {}
    }
    // Remove orphaned wraps whose triggers disappeared
    for (const wrap of Array.from(liveWraps)) {
      const tr = wrap.__agyTrigger;
      if (!tr || !tr.isConnected || !activeSet.has(tr)) {
        if (openTrigger === tr) closePopover(false);
        try { wrap.remove(); } catch {}
        liveWraps.delete(wrap);
      }
    }
    if (openPopover && openPillBtn && (!openPillBtn.isConnected || !openTrigger?.isConnected)) {
      closePopover(false);
    }
  }

  let syncScheduled = false;
  let lastSyncTs = 0;
  let throttleTimer = null;

  function scheduleSync() {
    if (syncScheduled) return;
    const now = Date.now();
    const delay = Math.max(0, 100 - (now - lastSyncTs));
    syncScheduled = true;
    const run = () => {
      syncScheduled = false;
      throttleTimer = null;
      lastSyncTs = Date.now();
      syncAll();
    };
    if (delay > 0) {
      throttleTimer = setTimeout(() => requestAnimationFrame(run), delay);
    } else {
      requestAnimationFrame(run);
    }
  }

  const onDocPointerDown = (e) => {
    if (!openPopover) return;
    const t = e.target;
    if (openPopover.contains(t) || (openPillBtn && openPillBtn.contains(t))) return;
    closePopover(false);
  };
  const onDocKeyDown = (e) => {
    if (e.key === 'Escape' && openPopover) {
      closePopover(true);
    }
  };
  const onWindowChange = () => {
    if (openPopover && openPillBtn && openPillBtn.isConnected) {
      positionPopover(openPopover, openPillBtn);
    }
  };
  const onClickCapture = () => {
    setTimeout(scheduleSync, 60);
  };

  document.addEventListener('pointerdown', onDocPointerDown, true);
  document.addEventListener('keydown', onDocKeyDown, true);
  document.addEventListener('click', onClickCapture, true);
  window.addEventListener('resize', onWindowChange, { passive: true });
  window.addEventListener('scroll', onWindowChange, true);

  const observer = new MutationObserver((mutations) => {
    for (let i = 0; i < mutations.length; i++) {
      const m = mutations[i];
      const tgt = m.target;
      if (tgt instanceof Element && (tgt.closest?.('[data-agy-effort-wrap], [data-agy-effort-popover]'))) {
        continue;
      }
      scheduleSync();
      return;
    }
  });
  observer.observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['data-model-label', 'aria-disabled', 'data-ag-lang', 'data-ag-theme-mode', 'class'],
  });

  const intervalId = setInterval(() => {
    if (document.visibilityState === 'visible') scheduleSync();
  }, 1500);

  syncAll();

  window[CLEANUP_KEY] = () => {
    try { observer.disconnect(); } catch {}
    clearInterval(intervalId);
    if (throttleTimer) clearTimeout(throttleTimer);
    document.removeEventListener('pointerdown', onDocPointerDown, true);
    document.removeEventListener('keydown', onDocKeyDown, true);
    document.removeEventListener('click', onClickCapture, true);
    window.removeEventListener('resize', onWindowChange);
    window.removeEventListener('scroll', onWindowChange, true);
    closePopover(false);
    for (const wrap of Array.from(liveWraps)) {
      try { wrap.remove(); } catch {}
    }
    liveWraps.clear();
    const st = document.getElementById(STYLE_ID);
    if (st) try { st.remove(); } catch {}
    delete window[GUARD_KEY];
    delete window[CLEANUP_KEY];
  };
})();`;
}
