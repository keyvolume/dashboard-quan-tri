/**
 * KeyVolume Vector Deck Registry & Utilities
 * Classic zero-build script: works over static HTTP, Cloudflare Workers, and file://.
 */
(function (global) {
  'use strict';

  global.KV_VECTOR_DECKS = Array.isArray(global.KV_VECTOR_DECKS) ? global.KV_VECTOR_DECKS : [];

  global.registerKeyVolumeDeck = function registerKeyVolumeDeck(deck) {
    if (!deck || !deck.id) {
      throw new Error('Vector deck must have a unique id.');
    }
    const idx = global.KV_VECTOR_DECKS.findIndex((d) => d.id === deck.id);
    if (idx >= 0) {
      global.KV_VECTOR_DECKS[idx] = deck;
    } else {
      global.KV_VECTOR_DECKS.push(deck);
    }
    return deck;
  };

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function formatPrice(val, decimals) {
    const d = typeof decimals === 'number' && Number.isFinite(decimals)
      ? Math.max(0, Math.min(5, Math.round(decimals)))
      : 1;
    const num = Number(val);
    if (!Number.isFinite(num)) return '';
    return num.toLocaleString('en-US', {
      minimumFractionDigits: d,
      maximumFractionDigits: d,
    });
  }

  function normalizeCandles(rawCandles) {
    if (!Array.isArray(rawCandles)) return [];
    return rawCandles.map((raw, i) => {
      const open = Number(raw.open !== undefined ? raw.open : raw.o);
      const close = Number(raw.close !== undefined ? raw.close : raw.c);
      let high = Number(raw.high !== undefined ? raw.high : raw.h);
      let low = Number(raw.low !== undefined ? raw.low : raw.l);
      if (!Number.isFinite(high)) high = Math.max(open, close);
      if (!Number.isFinite(low)) low = Math.min(open, close);
      high = Math.max(high, open, close);
      low = Math.min(low, open, close);
      const volRaw = raw.vol !== undefined ? raw.vol : raw.v;
      const vol = Number.isFinite(Number(volRaw)) ? Math.max(0, Number(volRaw)) : 0;
      return {
        idx: typeof raw.idx === 'number' ? raw.idx : i,
        open,
        high,
        low,
        close,
        vol,
        bull: typeof raw.bull === 'boolean' ? raw.bull : close >= open,
        label: raw.label !== undefined ? String(raw.label) : '',
        isDay: Boolean(raw.isDay),
      };
    });
  }

  /**
   * Build deterministic OHLCV candles from close anchors and exact bar overrides.
   */
  function buildCandlesFromAnchors(opts) {
    const cfg = opts || {};
    const seed = cfg.seed !== undefined ? cfg.seed : 20270101;
    const total = Math.max(1, Number(cfg.total) || 1);
    const anchors = Array.isArray(cfg.anchors) && cfg.anchors.length > 0 ? cfg.anchors : [[0, 100], [total - 1, 100]];
    const overrides = cfg.overrides && typeof cfg.overrides === 'object' ? cfg.overrides : {};
    const exactCloseBars = new Set(Array.isArray(cfg.exactCloseBars) ? cfg.exactCloseBars : []);
    const startTimeMinutes = cfg.startTimeMinutes !== undefined ? cfg.startTimeMinutes : 9 * 60;
    const stepMinutes = cfg.stepMinutes !== undefined ? cfg.stepMinutes : 15;
    const dayLabel = cfg.dayLabel || '29';
    const noiseScale = cfg.noiseScale !== undefined ? cfg.noiseScale : 85;
    const wickBase = cfg.wickBase !== undefined ? cfg.wickBase : 18;
    const wickSpread = cfg.wickSpread !== undefined ? cfg.wickSpread : 82;
    const minBody = cfg.minBody !== undefined ? cfg.minBody : 18;
    const minBodyBumpBase = cfg.minBodyBumpBase !== undefined ? cfg.minBodyBumpBase : 25;
    const minBodyBumpSpread = cfg.minBodyBumpSpread !== undefined ? cfg.minBodyBumpSpread : 30;
    const clampVolRules = typeof cfg.clampVolRules === 'function' ? cfg.clampVolRules : null;

    const rand = mulberry32(seed);

    const interpClose = (i) => {
      for (let k = 0; k < anchors.length - 1; k++) {
        const a0 = anchors[k];
        const a1 = anchors[k + 1];
        const i0 = a0[0];
        const p0 = a0[1];
        const i1 = a1[0];
        const p1 = a1[1];
        if (i >= i0 && i <= i1) {
          const t = i1 === i0 ? 0 : (i - i0) / (i1 - i0);
          const s = t * t * (3 - 2 * t);
          return p0 + (p1 - p0) * s;
        }
      }
      return anchors[anchors.length - 1][1];
    };

    const candles = [];
    let prevClose = cfg.startClose !== undefined ? cfg.startClose : anchors[0][1];

    for (let i = 0; i < total; i++) {
      const target = interpClose(i);
      let open = prevClose;
      let close = target + (exactCloseBars.has(i) ? 0 : (rand() - 0.5) * noiseScale);

      if (minBody > 0 && Math.abs(close - open) < minBody) {
        close += (rand() > 0.5 ? 1 : -1) * (minBodyBumpBase + rand() * minBodyBumpSpread);
      }

      let high = Math.max(open, close) + wickBase + rand() * wickSpread;
      let low = Math.min(open, close) - wickBase - rand() * wickSpread;
      let vol = 0.08 + rand() * 0.24;

      const ov = overrides[i];
      if (ov) {
        if (ov.open !== undefined) open = ov.open;
        if (ov.close !== undefined) close = ov.close;
        if (ov.high !== undefined) high = ov.high;
        if (ov.low !== undefined) low = ov.low;
        if (ov.minHigh !== undefined) high = Math.max(high, ov.minHigh);
        if (ov.minLow !== undefined) low = Math.min(low, ov.minLow);
        if (ov.vol !== undefined) vol = ov.vol;
      }

      high = Math.max(high, open, close);
      low = Math.min(low, open, close);

      if (clampVolRules) {
        vol = clampVolRules(i, vol, rand);
      }

      const mins = startTimeMinutes + i * stepMinutes;
      const dayOffset = Math.floor(mins / (24 * 60));
      const hh = String(Math.floor((mins % (24 * 60)) / 60)).padStart(2, '0');
      const mm = String(mins % 60).padStart(2, '0');
      const isDay = dayOffset > 0 && hh === '00' && mm === '00';

      candles.push({
        idx: i,
        open,
        high,
        low,
        close,
        vol,
        bull: close >= open,
        label: ov && ov.label !== undefined ? String(ov.label) : (isDay ? dayLabel : hh + ':' + mm),
        isDay: ov && ov.isDay !== undefined ? Boolean(ov.isDay) : isDay,
      });

      prevClose = close;
    }

    return candles;
  }

  function formatTimestampLabel(ts) {
    if (ts === undefined || ts === null || ts === '') return '';
    const str = String(ts).trim();
    const num = Number(str);
    let d = null;
    if (Number.isFinite(num) && str !== '') {
      d = new Date(num > 1e12 ? num : num * 1000);
    } else {
      const parsed = Date.parse(str);
      if (!Number.isNaN(parsed)) d = new Date(parsed);
    }
    if (d && !Number.isNaN(d.getTime())) {
      const hh = String(d.getHours()).padStart(2, '0');
      const mm = String(d.getMinutes()).padStart(2, '0');
      if (hh === '00' && mm === '00') {
        return String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0');
      }
      return hh + ':' + mm;
    }
    return str.length > 10 ? str.slice(0, 10) : str;
  }

  function inferPriceDecimals(candles) {
    if (!Array.isArray(candles) || candles.length === 0) return 1;
    let maxDec = 0;
    const sampleStep = Math.max(1, Math.floor(candles.length / 80));
    for (let i = 0; i < candles.length; i += sampleStep) {
      const c = candles[i];
      const vals = [c.open, c.high, c.low, c.close];
      for (let j = 0; j < vals.length; j++) {
        const v = Number(vals[j]);
        if (!Number.isFinite(v)) continue;
        const s = v.toString();
        const dot = s.indexOf('.');
        if (dot >= 0 && s.indexOf('e') < 0) {
          maxDec = Math.max(maxDec, Math.min(5, s.length - dot - 1));
        }
      }
    }
    const last = Number(candles[candles.length - 1].close);
    if (Number.isFinite(last)) {
      if (last >= 1000) return Math.min(2, Math.max(1, maxDec));
      if (last >= 100) return Math.min(2, Math.max(2, maxDec));
      if (last < 10) return Math.max(3, Math.min(5, maxDec || 4));
    }
    return Math.max(0, Math.min(5, maxDec));
  }

  function computeNiceTicks(pMin, pMax, targetCount) {
    const count = Math.max(3, Number(targetCount) || 7);
    const lo = Number(pMin);
    const hi = Number(pMax);
    const span = hi - lo;
    if (!Number.isFinite(span) || span <= 0) return [lo];
    const rough = span / count;
    const pow10 = Math.pow(10, Math.floor(Math.log10(rough)));
    const frac = rough / pow10;
    let niceFrac = 10;
    if (frac <= 1) niceFrac = 1;
    else if (frac <= 2) niceFrac = 2;
    else if (frac <= 2.5) niceFrac = 2.5;
    else if (frac <= 5) niceFrac = 5;
    const step = niceFrac * pow10;
    const first = Math.ceil(lo / step) * step;
    const ticks = [];
    for (let v = first; v <= hi + step * 1e-6; v += step) {
      ticks.push(Math.round(v * 1e8) / 1e8);
    }
    return ticks;
  }

  function normalizeCsvTuples(tuples) {
    if (!Array.isArray(tuples)) return [];
    let maxVol = 0;
    for (let i = 0; i < tuples.length; i++) {
      const rv = Number(tuples[i][5]);
      if (Number.isFinite(rv) && rv > maxVol) maxVol = rv;
    }
    return tuples.map((row, i) => {
      const time = row[0];
      const open = Number(row[1]);
      const close = Number(row[4]);
      const high = Math.max(Number(row[2]), open, close);
      const low = Math.min(Number(row[3]), open, close);
      const rawVol = Number.isFinite(Number(row[5])) ? Math.max(0, Number(row[5])) : 0;
      const d = Number.isFinite(Number(time)) ? new Date(Number(time) > 1e12 ? Number(time) : Number(time) * 1000) : null;
      const isDay = Boolean(d && !Number.isNaN(d.getTime()) && d.getHours() === 0 && d.getMinutes() === 0);
      return {
        idx: i,
        time,
        open,
        high,
        low,
        close,
        vol: maxVol > 0 ? rawVol / maxVol : 0,
        rawVol,
        bull: close >= open,
        label: formatTimestampLabel(time),
        isDay,
      };
    });
  }

  global.KV_DECK_UTILS = {
    mulberry32,
    formatPrice,
    formatTimestampLabel,
    inferPriceDecimals,
    computeNiceTicks,
    normalizeCandles,
    normalizeCsvTuples,
    buildCandlesFromAnchors,
  };
})(typeof window !== 'undefined' ? window : globalThis);
