import { describe, expect, it } from 'vitest';
import { deloadHaftasiMi, haftaNo } from '../src/core/hesap';
import { oneriHesapla } from '../src/core/ilerleme';
import { e1rmGecmisi, rekorMu } from '../src/core/analiz';
import type { Seans, SetKaydi, Slot } from '../src/core/types';
import { HAREKETLER, HAREKET_HARITASI, hareketAra, videoAdresi } from '../src/data/hareketler';
import { SPLIT_PROGRAMI } from '../src/data/program-split';

describe('hafta sayımı', () => {
  it('12 hafta + 1 dinlenme haftası', () => {
    expect(deloadHaftasiMi(12, 12)).toBe(false);
    expect(deloadHaftasiMi(13, 12)).toBe(true);
    expect(deloadHaftasiMi(26, 12)).toBe(true);
    expect(haftaNo('2026-11-23', '2026-11-29')).toBe(1);
    expect(haftaNo('2026-11-23', '2026-11-30')).toBe(2);
  });
});

const set = (slotId: string, hareketId: string, kg: number, tekrarlar: number[], sonRir?: number): SetKaydi[] =>
  tekrarlar.map((tekrar, i) => ({ slotId, hareketId, sira: i + 1, kg, tekrar, tur: 'normal', ...(i === tekrarlar.length - 1 && sonRir !== undefined ? { rir: sonRir } : {}) }));

const seans = (tarih: string, setler: SetKaydi[], deload = false): Seans =>
  ({ id: tarih, tarih, programId: 'split5', gunId: 'x', setler, deload });

const slotBul = (id: string): Slot => SPLIT_PROGRAMI.gunler.flatMap(g => g.slotlar).find(s => s.id === id)!;

// Beklenen değerler FORMULLER.md kuralları (K6-K8, K11) ile elle hesaplandı.
describe('ilerleme motoru', () => {
  const bench = slotBul('pzt_bench');            // 4x5-6, RIR 1-2 hedefli (tükeniş izinli değil), ısınmalı
  const h = HAREKET_HARITASI['bench_press']!;
  const g = (gecmis: Seans[], ek = {}) => oneriHesapla({ slot: bench, hareket: h, program: SPLIT_PROGRAMI, gecmis, ...ek });
  const bs = (tarih: string, kg: number, t: number[], rir?: number) => seans(tarih, set('pzt_bench', 'bench_press', kg, t, rir));

  it('4 sette de 6 tekrar, son sette RIR 1 -> +2,5 kg; ısınma %50 ve %75 (22,5 / 32,5)', () => {
    const o = g([bs('2026-11-24', 40, [6, 6, 6, 6], 1)]);
    expect(o.durum).toBe('artir');
    expect(o.kg).toBe(42.5);         // p=0,025: 40*0,025=1 -> adım 2,5 (en az 1 adım)
    expect(o.isinma).toEqual([22.5, 32.5]);  // 42,5*0,5=21,25 -> 22,5; 42,5*0,75=31,875 -> 32,5
  });

  it('son sette RIR 0 girildiyse artırma (K6 RIR şartı)', () => {
    expect(g([bs('2026-11-24', 40, [6, 6, 6, 6], 0)])).toMatchObject({ durum: 'koru', kg: 40 });
  });

  it('eski kayıt (RIR yok) bozulmaz: tüm setler hedef tekrar -> artır', () => {
    expect(g([bs('2026-11-24', 40, [6, 6, 6, 6])])).toMatchObject({ durum: 'artir', kg: 42.5 });
  });

  it('eski toplam/son-set kuralı yok: [6,6,5,5] artırmaz', () => {
    expect(g([bs('2026-11-24', 40, [6, 6, 5, 5], 1)])).toMatchObject({ durum: 'koru', kg: 40 });
  });

  it('hedefin 2 üstü (8/8/8/8, 80 kg) -> 2 x 2,5 = +5', () => {
    expect(g([bs('2026-11-24', 80, [8, 8, 8, 8], 1)])).toMatchObject({ durum: 'artir', kg: 85 });
  });

  it('eksik set: karar verilmez, aynı kilo', () => {
    const o = g([bs('2026-11-24', 40, [6, 6, 6], 1)]);
    expect(o).toMatchObject({ durum: 'koru', kg: 40 });
    expect(o.gerekce).toContain('karar verilmedi');
  });

  it('tek seans takılma düşürmez, uyarır; aynı kiloda 2 seans takılma -> %10 düşüş önerisi (35)', () => {
    const bir = g([bs('2026-11-24', 40, [4, 4, 4, 5])]);
    expect(bir).toMatchObject({ durum: 'koru', kg: 40 });
    const iki = g([bs('2026-11-24', 40, [4, 4, 4, 5]), bs('2026-12-01', 40, [4, 4, 5, 4])]);
    expect(iki.durum).toBe('dusur_onerisi');
    expect(iki.kg).toBe(35);           // 40 x 0,9 = 36 -> 35 (2,5 adım)
  });

  it('deload seansı geçmişi bozmaz; deload haftası %70', () => {
    const gecmis = [
      bs('2026-11-24', 40, [6, 6, 6, 6], 1),
      seans('2026-12-01', set('pzt_bench', 'bench_press', 27.5, [5, 5]), true),
    ];
    expect(g(gecmis).kg).toBe(42.5);
    const d = g(gecmis, { deload: true });
    expect(d.durum).toBe('deload');
    expect(d.kg).toBe(27.5);         // 40 x 0,7 = 28 -> 27,5
  });

  it('tükeniş izinli (pushdown 4x10-12): hepsi 12 -> +2,5, RIR şartı yok; biri 11 -> koru', () => {
    const slot = slotBul('pzt_pushdown');
    const ph = HAREKET_HARITASI['triceps_pushdown']!;
    const o = (t: number[]) => oneriHesapla({ slot, hareket: ph, program: SPLIT_PROGRAMI, gecmis: [seans('2026-11-24', set('pzt_pushdown', 'triceps_pushdown', 15, t, 0))] });
    expect(o([12, 12, 12, 12])).toMatchObject({ durum: 'artir', kg: 17.5 });
    expect(o([12, 12, 12, 11])).toMatchObject({ durum: 'koru', kg: 15 });
  });

  it('alt vücut bileşik (leg press 4x15-20, adım 5, p=0,05): 100 kg x 20 -> 105', () => {
    const slot = slotBul('car_legpress');
    const o = oneriHesapla({ slot, hareket: HAREKET_HARITASI['leg_press']!, program: SPLIT_PROGRAMI,
      gecmis: [seans('2026-11-24', set('car_legpress', 'leg_press', 100, [20, 20, 20, 20], 2))] });
    expect(o).toMatchObject({ durum: 'artir', kg: 105 });
  });

  it('başka slottaki kayıttan başlangıç: 60 kg x 8 -> 4x6-8 RIR 1-2 slotu için 57,5 kg (hedef üst sınır + RIR üst sınır)', () => {
    // E = 60*(1+8/30) = 76; hedef 8+2 = 10 tekrar: 76 / (1+10/30) = 57 -> 22,8 adım -> 23 adım = 57,5
    const slot = slotBul('cum_incline');
    const eski = seans('2026-11-23', set('pzt_incline', 'incline_db_press', 60, [8, 8, 8]));
    const o = oneriHesapla({ slot, hareket: HAREKET_HARITASI['incline_db_press']!, program: SPLIT_PROGRAMI, gecmis: [eski] });
    expect(o).toMatchObject({ durum: 'kalibrasyon', kg: 57.5 });
  });

  it('hiç kayıt yok: kilo boş (K4 deneme setleriyle bulunur)', () => {
    const slot = slotBul('car_legpress');
    expect(oneriHesapla({ slot, hareket: HAREKET_HARITASI['leg_press']!, program: SPLIT_PROGRAMI, gecmis: [] })).toMatchObject({ kg: null, durum: 'kalibrasyon' });
  });

  it('alternatif hareket kendi geçmişiyle ilerler: cable cross yerine butterfly (3x10-12 tükeniş, 10/10/10 -> koru)', () => {
    const slot = slotBul('cum_cablecross');
    const o = oneriHesapla({ slot, hareket: HAREKET_HARITASI['butterfly']!, program: SPLIT_PROGRAMI,
      gecmis: [seans('2026-11-24', set('cum_cablecross', 'butterfly', 25, [10, 10, 10]))] });
    expect(o).toMatchObject({ hareketId: 'butterfly', kg: 25, durum: 'koru' });
  });

  it('kardiyo serbest', () => {
    const slot = slotBul('car_kardiyo');
    expect(oneriHesapla({ slot, hareket: HAREKET_HARITASI['egimli_yuruyus']!, program: SPLIT_PROGRAMI, gecmis: [] }).durum).toBe('serbest');
  });
});

describe('analiz', () => {
  it('seans başına en iyi setin 1RM tahmini ve rekor', () => {
    const s1 = seans('2026-11-24', set('pzt_bench', 'bench_press', 40, [6, 5]));
    const gecmis = e1rmGecmisi('bench_press', [s1]);
    expect(gecmis).toEqual([{ tarih: '2026-11-24', e1rm: 48, kg: 40, tekrar: 6 }]); // 40*(1+6/30) = 48
    expect(rekorMu('bench_press', 42.5, 6, [s1])).toBe(true);   // 51 > 48
    expect(rekorMu('bench_press', 40, 5, [s1])).toBe(false);    // 46,67 < 48
  });
  it('leg press 1RM x0,88: 100 kg x 10 = 100*(1+10/30)*0,88 = 117,3', () => {
    expect(e1rmGecmisi('leg_press', [seans('2026-11-24', set('car_legpress', 'leg_press', 100, [10]))])[0]!.e1rm).toBe(117.3);
  });
});

describe('veri bütünlüğü', () => {
  it('programdaki her hareket katalogda var, slot kimlikleri benzersiz', () => {
    const slotlar = SPLIT_PROGRAMI.gunler.flatMap(g => g.slotlar);
    const idler = slotlar.flatMap(s => [s.hareketId, ...(s.alternatifler ?? [])]);
    for (const id of idler) expect(HAREKET_HARITASI[id], id).toBeDefined();
    expect(new Set(slotlar.map(s => s.id)).size).toBe(slotlar.length);
    expect(new Set(HAREKETLER.map(h => h.id)).size).toBe(HAREKETLER.length);
  });
  it('gündelik adla arama', () => {
    expect(hareketAra('kelebek').map(h => h.id)).toContain('butterfly');
    expect(hareketAra('BACAK PUSH').map(h => h.id)).toContain('leg_press');
    expect(hareketAra('göğse').map(h => h.id)).toContain('lat_pulldown');
  });
  it('hazır video adresi', () => {
    expect(videoAdresi(HAREKET_HARITASI['bench_press']!)).toBe('g/v/bench_press.mp4');
    expect(videoAdresi(HAREKET_HARITASI['butterfly']!)).toBe('g/v/butterfly.mp4');
    expect(videoAdresi(HAREKET_HARITASI['lateral_raise']!)).toBe('g/v/lateral_raise.mp4');
    expect(videoAdresi(HAREKET_HARITASI['lat_pulldown']!)).toBe('g/v/lat_pulldown.mp4');
    expect(videoAdresi(HAREKET_HARITASI['egimli_yuruyus']!)).toBeNull();
  });
});
