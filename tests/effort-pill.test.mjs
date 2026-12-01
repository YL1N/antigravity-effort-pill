import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

import {
  extractEffortStateFromContext,
  formatEffortDesc,
  formatEffortLabel,
  normalizeTierKey,
  parseModelLabelEffort,
} from '../lib/effort.mjs';
import { buildInjectedScript } from '../lib/injected.mjs';
import { installPlugin, uninstallPlugin } from '../install.mjs';

function makeOption(label, modelId, value, disabled = false) {
  return { label, modelId, value, disabled };
}

test('normalizeTierKey and parseModelLabelEffort handle all effort variants', () => {
  assert.equal(normalizeTierKey('Extra High'), 'xhigh');
  assert.equal(normalizeTierKey('extra_high'), 'xhigh');
  assert.equal(normalizeTierKey('XHigh'), 'xhigh');
  assert.equal(normalizeTierKey('Medium'), 'medium');
  assert.deepEqual(parseModelLabelEffort('Gemini Pro (XHigh)'), {
    baseName: 'Gemini Pro',
    tierKey: 'xhigh',
  });
  assert.deepEqual(parseModelLabelEffort('Claude Opus (High)'), {
    baseName: 'Claude Opus',
    tierKey: 'high',
  });
  assert.equal(parseModelLabelEffort('Orchestrator (Default)'), null);
});

test('extractEffortStateFromContext resolves ordered tiers from effortIndex even when hideThinkingEffort=true', () => {
  const low = makeOption('Gemini Ultra (Low)', 'gemini-ultra-low', 101);
  const med = makeOption('Gemini Ultra (Medium)', 'gemini-ultra-medium', 102);
  const high = makeOption('Gemini Ultra (High)', 'gemini-ultra-high', 103);
  const effortIndex = new Map([
    ['gemini-ultra', new Map([['high', high], ['low', low], ['medium', med]])],
  ]);

  let picked = null;
  const ctx = {
    selectedModel: med,
    hideThinkingEffort: true,
    effortIndex,
    contextWindow: { selected: '200k' },
    setSelectedModel: (opt, cw) => { picked = { opt, cw }; },
  };

  const state = extractEffortStateFromContext(ctx);
  assert.ok(state);
  assert.equal(state.family, 'gemini-ultra');
  assert.equal(state.displayFamily, 'Gemini Ultra');
  assert.equal(state.currentTierKey, 'medium');
  assert.equal(state.hideThinkingEffort, true);
  assert.deepEqual(state.tiers.map((t) => t.tierKey), ['low', 'medium', 'high']);

  state.setSelectedModel(state.tiers[2].option, state.contextWindowSelected);
  assert.deepEqual(picked, { opt: high, cw: '200k' });
});

test('extractEffortStateFromContext falls back cleanly to modelOptions when effortIndex is absent', () => {
  const low = makeOption('Gemini Pro (Low)', 'gemini-pro-low', 201);
  const med = makeOption('Gemini Pro (Medium)', 'gemini-pro-medium', 202);
  const high = makeOption('Gemini Pro (High)', 'gemini-pro-high', 203);
  const xhigh = makeOption('Gemini Pro (XHigh)', 'gemini-pro-xhigh', 204);
  const state = extractEffortStateFromContext({
    selectedModel: high,
    hideThinkingEffort: true,
    modelOptions: [xhigh, low, med, high],
    setSelectedModel: () => {},
  });
  assert.ok(state);
  assert.equal(state.currentTierKey, 'high');
  assert.deepEqual(state.tiers.map((t) => t.tierKey), ['low', 'medium', 'high', 'xhigh']);
});

test('extractEffortStateFromContext returns null for single-tier Orchestrator or Best-of-N mode', () => {
  const orch = makeOption('Orchestrator (Default)', 'orchestrator-default', 301);
  const effortIndex = new Map([
    ['gemini-pro', new Map([
      ['low', makeOption('Gemini Pro (Low)', 'gemini-pro-low', 201)],
      ['high', makeOption('Gemini Pro (High)', 'gemini-pro-high', 203)],
    ])],
  ]);
  assert.equal(
    extractEffortStateFromContext({
      selectedModel: orch,
      effortIndex,
      modelOptions: [orch],
      setSelectedModel: () => {},
    }),
    null,
  );
  assert.equal(
    extractEffortStateFromContext({
      selectedModel: makeOption('Gemini Pro (High)', 'gemini-pro-high', 203),
      effortIndex,
      bestOfNConfig: { isBestOfNEnabled: true, selectedBestOfNModels: [orch] },
      setSelectedModel: () => {},
    }),
    null,
  );
});

test('bilingual labels and descriptions cover standard tiers', () => {
  assert.equal(formatEffortLabel('xhigh', true), '超高');
  assert.equal(formatEffortLabel('xhigh', false), 'XHigh');
  assert.equal(formatEffortLabel('medium', true), '中');
  assert.ok(formatEffortDesc('high', true).length > 0);
  assert.ok(formatEffortDesc('low', false).length > 0);
});

test('buildInjectedScript compiles cleanly as valid JS', () => {
  const src = buildInjectedScript({ version: '1.0.0' });
  assert.ok(src.includes('__AGY_EFFORT_PILL_CLEANUP__'));
  assert.doesNotThrow(() => new Function(src));
});

test('installPlugin and uninstallPlugin round-trip cleanly without creating agents/', () => {
  const tmp = mkdtempSync(join(tmpdir(), 'effort-pill-inst-'));
  try {
    const dest = join(tmp, 'antigravity-effort-pill');
    const info = installPlugin({ pluginDir: dest });
    assert.equal(info.pluginDir, dest);
    assert.ok(existsSync(join(dest, 'plugin.json')));
    assert.ok(existsSync(join(dest, 'sidecars', 'effort-pill', 'sidecar.json')));
    assert.ok(existsSync(join(dest, 'sidecars', 'effort-pill', 'index.mjs')));
    assert.equal(existsSync(join(dest, 'agents')), false);

    const sc = JSON.parse(readFileSync(join(dest, 'sidecars', 'effort-pill', 'sidecar.json'), 'utf8'));
    assert.equal(sc.restart_policy, 'always');
    assert.deepEqual(sc.args, ['index.mjs']);

    const rem = uninstallPlugin({ pluginDir: dest });
    assert.equal(rem.removed, true);
    assert.equal(existsSync(dest), false);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});
