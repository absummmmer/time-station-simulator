const assert = require('assert');
const { boot } = require('./dom-harness');

(async () => {
  const { window, errors } = await boot();
  const d = window.document;
  const q = id => d.getElementById(id);
  const result = {
    errors,
    logs: [],
    tabs: [...d.querySelectorAll('[data-settings-tab]')].map(el => el.dataset.settingsTab),
    sections: ['clock', 'display', 'stations', 'noise'].map(name => ({
      name,
      hidden: q(`settings_section_${name}`).classList.contains('hidden'),
      children: q(`settings_section_${name}`).children.length,
    })),
    strips: ['bpm', 'hla', 'wwv', 'wwvh', 'rwm'].map(station => ({
      station,
      status: q(`${station}_status`).textContent,
      slider: q(`station_${station}_volume`).id,
    })),
    hasClock: !!q('main_hm') || !!d.querySelector('.main-hm'),
    hasUt1: !!q('ut1_time'),
    hasLowFreq: !!q('low_freq_volume'),
    hasLanguage: !!q('language_row'),
    hasSprite: !!window.WWV_SPRITE,
    balances: [...d.querySelectorAll('[data-station-balance]')].length,
    hasAuditBackToTop: !!q('sync_log_back_to_top'),
    propagation: {
      button: !!d.querySelector('[data-settings-tab="propagation"]'),
      section: !!q('settings_section_propagation'),
      enabled: q('propagation_enabled').checked,
      mapHidden: q('propagation_operation').classList.contains('hidden'),
      q: q('propagation_power_apply').getAttribute('aria-valuenow'),
      apply: !!q('propagation_power_apply'),
      popover: q('propagation_power_popover').classList.contains('hidden'),
      delays: d.querySelectorAll('[data-station-delay]').length,
      iframe: q('propagation_frame').getAttribute('src'),
    },
  };
  assert.deepStrictEqual(errors, []);
  assert.deepStrictEqual(result.tabs, ['clock', 'display', 'stations', 'propagation', 'noise']);
  assert.strictEqual(result.sections.find(s => s.name === 'clock').children, 3);
  assert.strictEqual(result.sections.find(s => s.name === 'stations').children, 15);
  assert.strictEqual(result.balances, 5);
  const power1 = window.eval('propagationPowerPercentages({lat:31.2,lon:121.1},1)');
  const power20 = window.eval('propagationPowerPercentages({lat:31.2,lon:121.1},20)');
  assert.strictEqual(power1.bpm, 100);
  assert.ok(power1.hla < 50 && power1.rwm < 50);
  assert.ok(power20.wwvh < 100);
  const hlaEvents = window.buildNextAudioEvents(Date.UTC(2021, 1, 15, 5, 6), Date.UTC(2021, 1, 15, 5, 7))
    .filter(event => event.station === 'hla');
  const hlaCodes = hlaEvents.filter(event => event.hlaCode);
  const hlaPulseOne = hlaEvents.find(event => event.hlaPulse
    && new Date(event.utcMs).getUTCSeconds() === 1);
  const hlaCodeOne = hlaCodes.find(event => new Date(event.utcMs).getUTCSeconds() === 1);
  assert.strictEqual(hlaCodes.length, 59);
  assert.ok(!hlaCodes.some(event => new Date(event.utcMs).getUTCSeconds() === 0));
  assert.strictEqual(hlaCodeOne.utcMs - hlaPulseOne.utcMs, 30);
  const hlaZero = hlaCodes.find(event => event.hlaCode === 'zero');
  const hlaOne = hlaCodes.find(event => event.hlaCode === 'one');
  const hlaMarker = hlaCodes.find(event => event.hlaCode === 'marker');
  assert.strictEqual(hlaZero.durationMs, 170);
  assert.strictEqual(hlaOne.durationMs, 470);
  assert.strictEqual(hlaMarker.durationMs, 770);
  window.eval('enterZenMode()');
  assert.ok(!q('status_bar').classList.contains('zen-hidden'));
  assert.ok(q('station_mixer').classList.contains('zen-hidden'));
  assert.ok(q('clock_emoji') && q('ut1_time'));
  window.eval('exitZenMode()');
  assert.strictEqual(result.hasAuditBackToTop, true);
  assert.strictEqual(result.strips.length, 5);
  assert.ok(result.strips.every(s => s.status && s.slider));
  assert.ok(result.hasClock && result.hasUt1 && result.hasLowFreq && result.hasLanguage && result.hasSprite);
  assert.strictEqual(result.propagation.button, true);
  assert.strictEqual(result.propagation.section, true);
  assert.strictEqual(result.propagation.enabled, false);
  assert.strictEqual(result.propagation.mapHidden, true);
  assert.strictEqual(result.propagation.q, '10');
  assert.strictEqual(result.propagation.apply, true);
  assert.strictEqual(result.propagation.popover, true);
  assert.strictEqual(result.propagation.delays, 5);
  assert.strictEqual(result.propagation.iframe, 'propagation.html?embed=1');
  const NextAudio = window.NextAudio;
  const zeroDelays = NextAudio.getPropagationDelays();
  NextAudio.applyPropagationDelays({ bpm: 12.5, wwv: 34.25, wwvh: 28.5, rwm: 20.75 });
  const appliedDelays = NextAudio.getPropagationDelays();
  NextAudio.applyPropagationDelays(zeroDelays);
  assert.strictEqual(appliedDelays.bpm, 12.5);
  assert.strictEqual(appliedDelays.wwv, 34.25);
  assert.strictEqual(appliedDelays.wwvh, 28.5);
  assert.strictEqual(appliedDelays.rwm, 20.75);
  const resetDelays = NextAudio.getPropagationDelays();
  assert.strictEqual(resetDelays.bpm, 0);
  assert.strictEqual(resetDelays.wwv, 0);
  assert.strictEqual(resetDelays.wwvh, 0);
  assert.strictEqual(resetDelays.rwm, 0);
  assert.strictEqual(window.getComputedStyle(q('master_icon')).display, 'none');
  assert.notStrictEqual(window.getComputedStyle(q('master_loading')).display, 'none');
  console.log(JSON.stringify(result, null, 2));
  process.exit(0);
})().catch(error => {
  console.error(error.stack || error);
  process.exit(1);
});
