/**
 * Pure effort-tier resolution helpers shared by the injected script and unit tests.
 */

export const EFFORT_ORDER = ['minimal', 'low', 'medium', 'high', 'xhigh', 'max'];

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
  minimal: 'Fastest replies with minimal thinking',
  low: 'Quick responses, lower quota usage',
  medium: 'Balanced speed and reasoning depth',
  high: 'Deep reasoning for complex tasks',
  xhigh: 'Maximum reasoning depth, higher quota use',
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

const LABEL_EFFORT_RE =
  /^(.*?)\s*\((Extra\s+High|Minimal|Low|Medium|High|Extra|XHigh|Max)(?:\s+thinking)?\)\s*$/i;

export function normalizeTierKey(raw) {
  const key = String(raw || '').trim().toLowerCase().replace(/\s+/g, ' ');
  return TIER_ALIASES[key] || key;
}

export function tierSortRank(tierKey) {
  const norm = normalizeTierKey(tierKey);
  const idx = EFFORT_ORDER.indexOf(norm);
  return idx >= 0 ? idx : EFFORT_ORDER.length + 1;
}

export function tierLevel(tierKey) {
  const norm = normalizeTierKey(tierKey);
  if (norm === 'minimal' || norm === 'low') return 1;
  if (norm === 'medium') return 2;
  if (norm === 'high') return 3;
  if (norm === 'xhigh' || norm === 'max') return 4;
  return 2;
}

export function formatEffortLabel(tierKey, isZh = false) {
  const norm = normalizeTierKey(tierKey);
  const table = isZh ? LABELS_ZH : LABELS_EN;
  return table[norm] || String(tierKey || '').trim() || 'Medium';
}

export function formatEffortDesc(tierKey, isZh = false) {
  const norm = normalizeTierKey(tierKey);
  const table = isZh ? DESCS_ZH : DESCS_EN;
  return table[norm] || '';
}

export function parseModelLabelEffort(label) {
  const m = String(label || '').trim().match(LABEL_EFFORT_RE);
  if (!m) return null;
  return {
    baseName: m[1].trim(),
    tierKey: normalizeTierKey(m[2]),
  };
}

export function sameModelOption(a, b) {
  if (!a || !b) return false;
  if (a === b) return true;
  if (a.modelId && b.modelId && a.modelId === b.modelId) return true;
  if (a.value !== undefined && b.value !== undefined && a.value === b.value) return true;
  if (a.label && b.label && a.label === b.label) return true;
  return false;
}

function buildFallbackTiers(selectedModel, modelOptions) {
  if (!selectedModel || !Array.isArray(modelOptions) || modelOptions.length === 0) return null;
  const parsedSel = parseModelLabelEffort(selectedModel.label);
  if (!parsedSel) return null;
  const tiers = [];
  const seen = new Set();
  for (const opt of modelOptions) {
    if (!opt || typeof opt !== 'object') continue;
    const p = parseModelLabelEffort(opt.label);
    if (!p || p.baseName !== parsedSel.baseName) continue;
    if (seen.has(p.tierKey)) continue;
    seen.add(p.tierKey);
    tiers.push({ tierKey: p.tierKey, option: opt, disabled: Boolean(opt.disabled) });
  }
  if (tiers.length < 2) return null;
  tiers.sort((a, b) => tierSortRank(a.tierKey) - tierSortRank(b.tierKey));
  return {
    family: parsedSel.baseName.toLowerCase().replace(/\s+/g, '-'),
    displayFamily: parsedSel.baseName,
    currentTierKey: parsedSel.tierKey,
    tiers,
  };
}

/**
 * Extracts normalized effort selector state from Antigravity's ModelSelector React context.
 * Returns null when the selected model does not have multiple effort variants (e.g. Orchestrator)
 * or Best-of-N mode is active.
 */
export function extractEffortStateFromContext(ctx) {
  if (!ctx || typeof ctx !== 'object') return null;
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
        if (sameModelOption(selected, opt)) {
          currentTierKey = tierKey;
        }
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

  if (!matched) {
    matched = buildFallbackTiers(selected, ctx.modelOptions);
  }
  if (!matched) return null;

  return {
    ...matched,
    selectedModel: selected,
    hideThinkingEffort: Boolean(ctx.hideThinkingEffort),
    contextWindowSelected: ctx.contextWindow?.selected,
    setSelectedModel,
  };
}
