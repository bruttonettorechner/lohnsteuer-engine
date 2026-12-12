/*
 * Brutto-Netto-Engine für bruttonettorechners.de
 * Exakte Umsetzung des BMF-Programmablaufplans (PAP) 2026 und Entwurf 2027
 * mit Dezimalarithmetik (BigInt), gerundet wie im PAP.
 */
(function (root) {
  'use strict';
  const SCALE = 20n;
  const ONE = 10n ** SCALE;
  // Dezimalzahl als BigInt mit fester Skala 20
  function D(v) {
    if (typeof v === 'bigint') return v;
    let s = String(v).trim();
    let neg = false;
    if (s[0] === '-') { neg = true; s = s.slice(1); }
    let [i, f = ''] = s.split('.');
    f = (f + '0'.repeat(Number(SCALE))).slice(0, Number(SCALE));
    const r = BigInt(i || '0') * ONE + BigInt(f || '0');
    return neg ? -r : r;
  }
  const add = (a, b) => a + b;
  const sub = (a, b) => a - b;
  const mul = (a, b) => (a * b) / ONE; // exakt genug bei Skala 20 (keine Ziffern > 20 Nachkommastellen nötig)
  function round(a, s, mode) {
    const f = 10n ** (SCALE - BigInt(s));
    let q = a / f; // truncation toward zero
    const r = a - q * f;
    if (r === 0n) return q * f;
    const neg = a < 0n;
    if (mode === 'DOWN') return q * f;
    if (mode === 'UP') return (neg ? q - 1n : q + 1n) * f;
    // HALF_UP
    const twice = (r < 0n ? -r : r) * 2n;
    if (twice >= f) q = neg ? q - 1n : q + 1n;
    return q * f;
  }
  function div(a, b, s, mode) {
    // a/b mit s Nachkommastellen (beide mit Skala 20), gerundet nach mode
    const num = a * (10n ** BigInt(s));
    let q = num / b;
    const r = num % b;
    if (r !== 0n) {
      const neg = (a < 0n) !== (b < 0n);
      const absr = r < 0n ? -r : r, absb = b < 0n ? -b : b;
      if (mode === 'UP' || (mode === 'HALF_UP' && absr * 2n >= absb)) q = neg ? q - 1n : q + 1n;
    }
    return q * (10n ** (SCALE - BigInt(s)));
  }
  const divExact = (a, b) => div(a, b, 20, 'HALF_UP');
  const min = (a, b) => (a < b ? a : b);
  const ZERO = 0n;
  const toNum = (a) => Number(round(a, 2, 'HALF_UP') / (10n ** (SCALE - 2n))) / 100;

  const YEARS = {
    2026: {
      year: 2026, isDraft: false,
      bbgRvAlvYear: D('101400'), bbgKvYear: D('69750'), bbgPvYear: D('69750'),
      pvChildlessSurcharge: D('0.006'),
      w1: D('14071'), w2: D('34939'), w3: D('222260'), w4: null,
      gfb: D('12348'), solzFrei: D('20350'), anp: D('1230'),
      kfbFull: D('9756'), kfbHalf: D('4878'),
      t: { z1End: D('17800'), z1A: D('914.51'), z2Start: D('17799'), z2End: D('69879'), z2A: D('173.1'), z2C: D('1034.87'), z3End: D('277826'), z3Sub: D('11135.63'), z4End: null, z4Sub: D('19470.38'), z5Sub: null },
      avgZusatz: D('2.9'), minijob: D('603'), midiUpper: D('2000'), faktorF: D('0.6619'), mindestlohn: 13.90,
    },
    2027: {
      year: 2027, isDraft: true,
      bbgRvAlvYear: D('106200'), bbgKvYear: D('76500'), bbgPvYear: D('76500'),
      pvChildlessSurcharge: D('0.009'),
      w1: D('14251'), w2: D('35299'), w3: D('200000'), w4: D('224000'),
      gfb: D('12564'), solzFrei: D('20350'), anp: D('1430'),
      kfbFull: D('10056'), kfbHalf: D('5028'),
      t: { z1End: D('17800'), z1A: D('952.24'), z2Start: D('17799'), z2End: D('70601'), z2A: D('170.74'), z2C: D('993.86'), z3End: D('250000'), z3Sub: D('11241.73'), z4End: D('280000'), z4Sub: D('18741.70'), z5Sub: D('24341.68') },
      avgZusatz: D('2.9'), minijob: D('633'), midiUpper: D('2000'), faktorF: D('0.7683'), mindestlohn: 14.60,
    },
  };

  const LAENDER = {
    BW: ['Baden-Württemberg', 8], BY: ['Bayern', 8], BE: ['Berlin', 9], BB: ['Brandenburg', 9],
    HB: ['Bremen', 9], HH: ['Hamburg', 9], HE: ['Hessen', 9], MV: ['Mecklenburg-Vorpommern', 9],
    NI: ['Niedersachsen', 9], NW: ['Nordrhein-Westfalen', 9], RP: ['Rheinland-Pfalz', 9],
    SL: ['Saarland', 9], SN: ['Sachsen', 9], ST: ['Sachsen-Anhalt', 9], SH: ['Schleswig-Holstein', 9], TH: ['Thüringen', 9],
  };

  // ---------- Lohnsteuer (PAP) ----------
  function uptab(p, x, kztab) {
    const t = p.t; let st;
    if (x < p.gfb + ONE) st = ZERO;
    else if (x < t.z1End) {
      const y = div(x - p.gfb, D('10000'), 6, 'DOWN');
      st = round(mul(mul(y, t.z1A) + D('1400'), y), 0, 'DOWN');
    } else if (x < t.z2End) {
      const y = div(x - t.z2Start, D('10000'), 6, 'DOWN');
      const rw = mul(mul(y, t.z2A) + D('2397'), y);
      st = round(rw + t.z2C, 0, 'DOWN');
    } else if (x < t.z3End) st = round(mul(x, D('0.42')) - t.z3Sub, 0, 'DOWN');
    else if (t.z4End === null || x < t.z4End) st = round(mul(x, D('0.45')) - t.z4Sub, 0, 'DOWN');
    else st = round(mul(x, D('0.47')) - t.z5Sub, 0, 'DOWN');
    return st * BigInt(kztab);
  }
  function up56(p, zx) {
    const st1 = uptab(p, round(mul(zx, D('1.25')), 0, 'DOWN'), 1);
    const st2 = uptab(p, round(mul(zx, D('0.75')), 0, 'DOWN'), 1);
    const diff = (st1 - st2) * 2n;
    const mist = round(mul(zx, D('0.14')), 0, 'DOWN');
    return mist > diff ? mist : diff;
  }
  function mst56(p, zzx) {
    let st;
    if (zzx > p.w2) {
      st = up56(p, p.w2);
      if (zzx > p.w3) {
        st = round(st + mul(p.w3 - p.w2, D('0.42')), 0, 'DOWN');
        if (p.w4 !== null && zzx > p.w4) {
          st = round(st + mul(p.w4 - p.w3, D('0.45')), 0, 'DOWN');
          st = round(st + mul(zzx - p.w4, D('0.47')), 0, 'DOWN');
        } else st = round(st + mul(zzx - p.w3, D('0.45')), 0, 'DOWN');
      } else st = round(st + mul(zzx - p.w2, D('0.42')), 0, 'DOWN');
    } else {
      st = up56(p, zzx);
      if (zzx > p.w1) {
        const hoch = round(up56(p, p.w1) + mul(zzx - p.w1, D('0.42')), 0, 'DOWN');
        if (hoch < st) st = hoch;
      }
    }
    return st;
  }
  function jahressteuer(p, zve, kztab, stkl) {
    const x = zve < ONE ? ZERO : round(div(zve, BigInt(kztab) * ONE, 10, 'DOWN'), 0, 'DOWN');
    return stkl < 5 ? uptab(p, x, kztab) : mst56(p, x);
  }
  function anteil(jw, lzz) { return lzz === 1 ? jw : div(jw, D('12'), 0, 'DOWN'); }

  function lohnsteuer(p, i) {
    const n100 = D('100'), n12 = D('12');
    const rvSatz = D('0.093'), avSatz = D('0.013');
    const kvSatz = divExact(divExact(i.kvz, D('2')), n100) + D('0.07');
    let pvSatz = i.pvs ? D('0.023') : D('0.018');
    pvSatz = i.pvz ? pvSatz + p.pvChildlessSurcharge : pvSatz - BigInt(i.pva) * D('0.0025');
    const zre4j = i.lzz === 1 ? div(i.re4c, n100, 2, 'DOWN') : div(mul(i.re4c, n12), n100, 2, 'DOWN');
    const zre4 = zre4j < 0n ? ZERO : round(zre4j, 2, 'DOWN');
    const zre4vp = zre4j;
    let anp = ZERO;
    if (i.stkl < 6 && zre4 > 0n) anp = zre4 < p.anp ? round(zre4, 0, 'UP') : p.anp;
    let kztab = 1, efa = ZERO, sap = ZERO, kfb = ZERO;
    switch (i.stkl) {
      case 1: sap = D('36'); kfb = round(mul(i.zkf, p.kfbFull), 0, 'DOWN'); break;
      case 2: efa = D('4260'); sap = D('36'); kfb = round(mul(i.zkf, p.kfbFull), 0, 'DOWN'); break;
      case 3: kztab = 2; sap = D('36'); kfb = round(mul(i.zkf, p.kfbFull), 0, 'DOWN'); break;
      case 4: sap = D('36'); kfb = round(mul(i.zkf, p.kfbHalf), 0, 'DOWN'); break;
      case 5: sap = D('36'); break;
      default: break;
    }
    const ztabfb = round(efa + anp + sap, 2, 'DOWN');
    // Vorsorgepauschale
    const vspr = i.krv ? ZERO : round(mul(min(zre4vp, p.bbgRvAlvYear), rvSatz), 2, 'DOWN');
    let vspkvpv;
    if (i.pkv) {
      if (i.stkl === 6) vspkvpv = ZERO;
      else {
        const agzj = round(divExact(mul(i.pkpvAgz || ZERO, n12), n100), 2, 'DOWN');
        const v = round(divExact(mul(i.pkpv || ZERO, n12), n100), 2, 'DOWN') - agzj;
        vspkvpv = v < 0n ? ZERO : v;
      }
    } else {
      vspkvpv = round(mul(min(zre4vp, p.bbgKvYear), kvSatz + pvSatz), 2, 'DOWN');
    }
    let vsp = round(vspkvpv + vspr, 0, 'UP');
    if (!i.alv && i.stkl !== 6) {
      const vspalv = round(mul(avSatz, min(zre4vp, p.bbgRvAlvYear)), 2, 'DOWN');
      let vsphb = round(vspalv + vspkvpv, 2, 'DOWN');
      if (vsphb > D('1900')) vsphb = D('1900');
      const vspn = round(vspr + vsphb, 0, 'UP');
      if (vspn > vsp) vsp = vspn;
    }
    const st = jahressteuer(p, zre4 - ztabfb - vsp, kztab, i.stkl);
    const lstJahr = round(st, 0, 'DOWN');
    const lstLzz = anteil(mul(lstJahr, n100), i.lzz);
    const jbmg = i.zkf > 0n ? round(jahressteuer(p, zre4 - (ztabfb + kfb) - vsp, kztab, i.stkl), 0, 'DOWN') : lstJahr;
    const solzFrei = p.solzFrei * BigInt(kztab);
    let solzLzz = ZERO;
    if (jbmg > solzFrei) {
      let solzj = round(divExact(mul(jbmg, D('5.5')), n100), 2, 'DOWN');
      const solzmin = round(divExact(mul(jbmg - solzFrei, D('11.9')), n100), 2, 'DOWN');
      if (solzmin < solzj) solzj = solzmin;
      solzLzz = anteil(round(mul(solzj, n100), 0, 'DOWN'), i.lzz);
    }
    const bk = anteil(mul(jbmg, n100), i.lzz);
    return { lstCents: lstLzz, solzCents: solzLzz, bkCents: bk };
  }

  // ---------- Gehaltsabrechnung ----------
  const cents = (x) => round(x, 2, 'HALF_UP');
  const pct = (base, rate) => cents(divExact(mul(base, rate), D('100')));

  function calculate(o) {
    const p = YEARS[o.year || 2026];
    const n100 = D('100');
    const brutto = cents(D(Math.max(0, Number(o.brutto) || 0).toFixed(2)));
    const zusatz = o.zusatz === undefined || o.zusatz === null || o.zusatz === '' ? p.avgZusatz : D(String(o.zusatz));
    const kinder = Number(o.kinder) || 0;
    const ueber23 = o.ueber23 !== false;
    const childless = kinder === 0 && ueber23;
    const pva = kinder >= 2 ? Math.min(kinder - 1, 4) : 0;
    const land = o.land || 'NW';
    const sachsen = land === 'SN';
    const stkl = Number(o.stkl) || 1;
    const azubi = !!o.azubi;
    const werkstudent = !!o.werkstudent;
    let jobType = 'REGULAR';
    if (!azubi && !werkstudent) {
      if (brutto <= p.minijob) jobType = 'MINIJOB';
      else if (brutto <= p.midiUpper) jobType = 'MIDIJOB';
    }
    const res = { year: p.year, isDraft: p.isDraft, brutto: toNum(brutto), jobType, stkl, lohnsteuer: 0, soli: 0, kirchensteuer: 0, kv: 0, pv: 0, rv: 0, av: 0 };
    if (jobType === 'MINIJOB') {
      res.rv = o.rvPflicht ? toNum(pct(brutto, D('3.6'))) : 0;
      return finish(res);
    }
    const kvRate = D('7.3') + divExact(zusatz, D('2'));
    let pvRate = (sachsen ? D('2.3') : D('1.8')) - BigInt(pva) * D('0.25');
    const pvZ = childless ? mul(p.pvChildlessSurcharge, n100) : ZERO;
    let kv, pv, rv, av;
    if (werkstudent) {
      const rvBase = min(brutto, div(p.bbgRvAlvYear, D('12'), 2, 'HALF_UP'));
      kv = ZERO; pv = ZERO; av = ZERO; rv = pct(rvBase, D('9.3'));
    } else if (jobType === 'MIDIJOB') {
      const g = p.minijob, og = p.midiUpper, f = p.faktorF;
      const span = og - g;
      const ogs = div(og, span, 10, 'HALF_UP');
      const gs = div(g, span, 10, 'HALF_UP');
      const beAn = mul(ogs, brutto - g);
      const beGes = mul(f, g) + mul(ogs - mul(gs, f), brutto - g);
      kv = pct(beAn, kvRate);
      pv = cents(divExact(mul(beAn, pvRate), n100) + divExact(mul(beGes, pvZ), n100));
      rv = pct(beAn, D('9.3'));
      av = pct(beAn, D('1.3'));
    } else {
      const kvBase = min(brutto, div(p.bbgKvYear, D('12'), 2, 'HALF_UP'));
      const rvBase = min(brutto, div(p.bbgRvAlvYear, D('12'), 2, 'HALF_UP'));
      kv = pct(kvBase, kvRate);
      pv = pct(kvBase, pvRate + pvZ);
      rv = pct(rvBase, D('9.3'));
      av = pct(rvBase, D('1.3'));
    }
    let zkf = stkl >= 5 ? ZERO : D(String(o.kfb !== undefined && o.kfb !== null && o.kfb !== '' ? o.kfb : kinder));
    const lst = lohnsteuer(p, {
      lzz: 2, re4c: mul(brutto, n100), stkl, zkf, kvz: zusatz, pvs: sachsen, pvz: childless, pva,
      krv: false, alv: werkstudent, pkv: werkstudent, pkpv: ZERO, pkpvAgz: ZERO,
    });
    res.lohnsteuer = toNum(div(lst.lstCents, n100, 2, 'DOWN'));
    res.soli = toNum(div(lst.solzCents, n100, 2, 'DOWN'));
    if (o.kirche) {
      const satz = LAENDER[land][1];
      res.kirchensteuer = toNum(div(mul(lst.bkCents, D(String(satz))), n100 * 100n, 2, 'DOWN'));
    }
    res.kv = toNum(kv); res.pv = toNum(pv); res.rv = toNum(rv); res.av = toNum(av);
    return finish(res);
  }
  function r2(x) { return Math.round(x * 100) / 100; }
  function finish(r) {
    r.steuern = r2(r.lohnsteuer + r.soli + r.kirchensteuer);
    r.sozial = r2(r.kv + r.pv + r.rv + r.av);
    r.netto = r2(r.brutto - r.steuern - r.sozial);
    return r;
  }

  function bruttoForNetto(target, o) {
    let lo = 0, hi = 100000;
    for (let k = 0; k < 40; k++) {
      const mid = (lo + hi) / 2;
      if (calculate(Object.assign({}, o, { brutto: mid })).netto < target) lo = mid; else hi = mid;
    }
    let g = Math.ceil(hi * 100) / 100;
    let r = calculate(Object.assign({}, o, { brutto: g }));
    let guard = 0;
    while (r.netto < target && guard++ < 500) { g = r2(g + 0.01); r = calculate(Object.assign({}, o, { brutto: g })); }
    return r;
  }

  // Lohnsteuer auf Einmalzahlung (sonstiger Bezug, Jahresmethode, ohne Fünftelregelung)
  function einmalzahlung(o) {
    const p = YEARS[o.year || 2026];
    const n100 = D('100');
    const kinder = Number(o.kinder) || 0;
    const childless = kinder === 0 && o.ueber23 !== false;
    const pva = kinder >= 2 ? Math.min(kinder - 1, 4) : 0;
    const stkl = Number(o.stkl) || 1;
    const zusatz = p.avgZusatz;
    const sachsen = o.land === 'SN';
    const zkf = stkl >= 5 ? ZERO : D(String(kinder));
    const jahr = D((Number(o.brutto) * 12).toFixed(2));
    const bonus = D(Number(o.bonus).toFixed(2));
    const base = { lzz: 1, stkl, zkf, kvz: zusatz, pvs: sachsen, pvz: childless, pva, krv: false, alv: false, pkv: false };
    const a = lohnsteuer(p, Object.assign({}, base, { re4c: mul(jahr, n100) }));
    const b = lohnsteuer(p, Object.assign({}, base, { re4c: mul(jahr + bonus, n100) }));
    const lst = toNum(div(b.lstCents - a.lstCents, n100, 2, 'DOWN'));
    const soli = toNum(div(b.solzCents - a.solzCents, n100, 2, 'DOWN'));
    let kist = 0;
    if (o.kirche) kist = toNum(div(mul(b.bkCents - a.bkCents, D(String(LAENDER[o.land || 'NW'][1]))), n100 * 100n, 2, 'DOWN'));
    // SV auf Einmalzahlung: bis zur anteiligen Jahres-BBG (vereinfachend volle Jahres-BBG)
    const bm = Number(o.brutto);
    const restKv = Math.max(0, toNum(p.bbgKvYear) - bm * 12);
    const restRv = Math.max(0, toNum(p.bbgRvAlvYear) - bm * 12);
    const kvRate = 7.3 + Number(zusatz) / Number(ONE) / 2;
    const pvRate = (sachsen ? 2.3 : 1.8) - pva * 0.25 + (childless ? Number(p.pvChildlessSurcharge) / Number(ONE) * 100 : 0);
    const bon = Number(o.bonus);
    const kvB = Math.min(bon, restKv), rvB = Math.min(bon, restRv);
    const sv = r2(kvB * kvRate / 100) + r2(kvB * pvRate / 100) + r2(rvB * 9.3 / 100) + r2(rvB * 1.3 / 100);
    const netto = r2(bon - lst - soli - kist - sv);
    return { bonus: bon, lohnsteuer: lst, soli, kirchensteuer: kist, sozial: r2(sv), netto };
  }

  // Einkommensteuer nach Tarif (Grund- oder Splittingtarif) inkl. Soli, in Euro
  function einkommensteuer(zve, year, splitting) {
    const p = YEARS[year || 2026];
    const kz = splitting ? 2 : 1;
    const z = D(String(Math.max(0, Math.floor(zve))));
    const x = round(div(z, BigInt(kz) * ONE, 10, 'DOWN'), 0, 'DOWN');
    const st = uptab(p, x, kz);
    const frei = p.solzFrei * BigInt(kz);
    let solz = ZERO;
    if (st > frei) {
      const a = round(divExact(mul(st, D('5.5')), D('100')), 2, 'DOWN');
      const b = round(divExact(mul(st - frei, D('11.9')), D('100')), 2, 'DOWN');
      solz = a < b ? a : b;
    }
    return { est: toNum(st), soli: toNum(solz), total: r2(toNum(st) + toNum(solz)) };
  }

  const api = { calculate, bruttoForNetto, einmalzahlung, einkommensteuer, YEARS: { 2026: { minijob: 603, midi: 2000, mindestlohn: 13.90, draft: false }, 2027: { minijob: 633, midi: 2000, mindestlohn: 14.60, draft: true } }, LAENDER };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.BNR = api;
})(typeof window !== 'undefined' ? window : globalThis);
