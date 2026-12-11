import { describe, expect, it } from 'vitest';
import { GRUPLAR, PlanHatasi, programUret, setKatkisi, tercihiDogrula, type Yogunluk } from '../src/core/planlayici';
import { oneriHesapla } from '../src/core/ilerleme';
import { aktifProgram } from '../src/data/aktif-program';
import { HAREKET_HARITASI } from '../src/data/hareketler';
import type { Program, Seans, Slot } from '../src/core/types';

// Beklenen değerler elle hesaplandı (kaynak ve gerekçe: src/core/planlayici.ts başlığı).
const SEANS_UST: Record<Yogunluk, number> = { hafif: 15, orta: 20, yogun: 26 };
const HAFTALIK: Record<Yogunluk, number> = { hafif: 6, orta: 10, yogun: 15 };
const TUM_SECIMLER: number[][] = [[1], [3], [2, 5], [1, 4], [1, 3, 5], [1, 2, 3], [5, 6, 7], [1, 2, 4, 5], [1, 3, 5, 7], [1, 2, 3, 5, 6], [1, 2, 3, 4, 5, 6], [1, 2, 3, 4, 5, 6, 7]];
const YOGUNLUKLAR: Yogunluk[] = ['hafif', 'orta', 'yogun'];

describe('planlayıcı: girdi', () => {
  it('geçersiz seçimler reddedilir', () => {
    expect(() => tercihiDogrula({ gunler: [], yogunluk: 'orta' })).toThrow(PlanHatasi);
    expect(() => tercihiDogrula({ gunler: [0], yogunluk: 'orta' })).toThrow(PlanHatasi);
    expect(() => tercihiDogrula({ gunler: [8], yogunluk: 'orta' })).toThrow(PlanHatasi);
    expect(() => tercihiDogrula({ gunler: [1.5], yogunluk: 'orta' })).toThrow(PlanHatasi);
    expect(() => tercihiDogrula({ gunler: [1], yogunluk: 'cok' })).toThrow(PlanHatasi);
    expect(() => tercihiDogrula(null)).toThrow(PlanHatasi);
    expect(() => tercihiDogrula({ gunler: [1], yogunluk: 'toString' })).toThrow(PlanHatasi);
  });
  it('tekrarlı ve sırasız günler düzeltilir', () => {
    expect(tercihiDogrula({ gunler: [5, 1, 5, 3], yogunluk: 'orta' })).toEqual({ gunler: [1, 3, 5], yogunluk: 'orta' });
  });
});

describe('planlayıcı: şablon seçimi', () => {
  it('Pzt-Çrş-Cuma (aralıklı): 3 tüm vücut', () => {
    expect(programUret({ gunler: [1, 3, 5], yogunluk: 'orta' }).sablonlar.map(s => s.sablon)).toEqual(['FB_A', 'FB_B', 'FB_C']);
  });
  it('Pzt-Salı-Çrş (art arda): üst / alt / tüm vücut', () => {
    expect(programUret({ gunler: [1, 2, 3], yogunluk: 'orta' }).sablonlar.map(s => s.sablon)).toEqual(['UST_A', 'ALT_A', 'FB_C']);
  });
  it('4 gün üst/alt, 6 gün itiş-çekiş-bacak x2', () => {
    expect(programUret({ gunler: [1, 2, 4, 5], yogunluk: 'orta' }).sablonlar.map(s => s.sablon)).toEqual(['UST_A', 'ALT_A', 'UST_B', 'ALT_B']);
    expect(programUret({ gunler: [1, 2, 3, 4, 5, 6], yogunluk: 'orta' }).sablonlar.map(s => s.sablon)).toEqual(['ITIS', 'CEKIS', 'BACAK', 'ITIS', 'CEKIS', 'BACAK']);
  });
  it('7 gün: bir gün aktif dinlenme ve uyarı', () => {
    const p = programUret({ gunler: [1, 2, 3, 4, 5, 6, 7], yogunluk: 'hafif' });
    expect(p.sablonlar.filter(s => s.sablon === 'AKTIF')).toHaveLength(1);
    expect(p.uyarilar.some(u => u.includes('aktif dinlenme'))).toBe(true);
  });
  it('aynı seçim aynı programı verir', () => {
    expect(programUret({ gunler: [2, 4, 6], yogunluk: 'yogun' })).toEqual(programUret({ gunler: [6, 2, 4], yogunluk: 'yogun' }));
  });
});

describe('planlayıcı: her seçim için kurallar', () => {
  for (const y of YOGUNLUKLAR) for (const g of TUM_SECIMLER) {
    it(`${g.join(',')} · ${y}`, () => {
      const p = programUret({ gunler: g, yogunluk: y });
      expect(p.program.gunler.map(d => d.haftaGunu)).toEqual(g);
      const idler = p.program.gunler.flatMap(d => d.slotlar.map(s => s.id));
      expect(new Set(idler).size).toBe(idler.length);
      for (const d of p.program.gunler) {
        const hareketler = d.slotlar.map(s => s.hareketId);
        expect(new Set(hareketler).size).toBe(hareketler.length);
        for (const s of d.slotlar) {
          expect(HAREKET_HARITASI[s.hareketId]).toBeDefined();
          for (const a of s.alternatifler ?? []) expect(HAREKET_HARITASI[a]).toBeDefined();
        }
        const setler = d.slotlar.reduce((t, s) => t + s.bloklar.reduce((u, b) => u + (b.tekrar ? b.setSayisi : 0), 0), 0);
        expect(setler).toBeLessThanOrEqual(SEANS_UST[y]);
      }
      // 3+ gün: büyük kaslar haftada en az 2 kez ve hedefin %60-%130'u arasında.
      if (g.length >= 3) {
        for (const k of ['gogus', 'sirt', 'on_bacak'] as const) {
          const f = p.program.gunler.filter(d => d.slotlar.some(s => (setKatkisi(s.hareketId)[k] ?? 0) === 1)).length;
          expect(f, k).toBeGreaterThanOrEqual(2);
          expect(p.haftalikSet[k], k).toBeGreaterThanOrEqual(HAFTALIK[y] * 0.6);
          expect(p.haftalikSet[k], k).toBeLessThanOrEqual(HAFTALIK[y] * 1.3);
        }
      }
      expect(Object.keys(p.haftalikSet).sort()).toEqual([...GRUPLAR].sort());
    });
  }
});

describe('planlayıcı: yoğunluk', () => {
  it('hedef, tekrar ve dinlenme haftası yoğunluğa göre', () => {
    const h = programUret({ gunler: [1, 3, 5], yogunluk: 'hafif' }).program;
    const o = programUret({ gunler: [1, 3, 5], yogunluk: 'orta' }).program;
    const yg = programUret({ gunler: [1, 3, 5], yogunluk: 'yogun' }).program;
    expect([h.deloadHer, o.deloadHer, yg.deloadHer]).toEqual([12, 6, 5]);
    const izole = (p: Program) => p.gunler[0]!.slotlar.find(s => s.hareketId === 'lateral_raise')!.bloklar[0]!;
    expect(izole(h).hedef).toEqual({ tip: 'rir', min: 2, max: 3 });
    expect(izole(yg).hedef).toEqual({ tip: 'tukenis' });
    const bench = h.gunler[0]!.slotlar.find(s => s.hareketId === 'bench_press')!;
    expect(bench.bloklar[0]!.tekrar).toEqual({ min: 8, max: 12 });
  });
  it('yardımcı kas yarım set sayılır; kalça arka bacak sayılmaz', () => {
    expect(setKatkisi('bench_press')).toEqual({ gogus: 1, on_omuz: 0.5, arka_kol: 0.5 });
    expect(setKatkisi('leg_press')).toEqual({ on_bacak: 1, arka_bacak: 0.5 });
  });
});

describe('program yenilenince geçmiş korunur', () => {
  it('yeni slotta aynı hareketin eski kaydından başlangıç: 60 kg x 8 -> 6-10 (RIR 1-2) için 55 kg', () => {
    // e1rm = 60*8*0.0333+60 = 75.98; tükenişe kadar tekrar 10+2 = 12; 75.98/1.3996 = 54.3 -> 55
    const slot: Slot = { id: 'pzt_bench_press', hareketId: 'bench_press', kural: 'cift_ilerleme',
      bloklar: [{ setSayisi: 3, tekrar: { min: 6, max: 10 }, hedef: { tip: 'rir', min: 1, max: 2 }, tur: 'normal' }] };
    const eski: Seans = { id: 'a', tarih: '2026-11-23', programId: 'split5', gunId: 'pzt',
      setler: [1, 2, 3].map(i => ({ slotId: 'pzt_bench', hareketId: 'bench_press', sira: i, kg: 60, tekrar: 8, tur: 'normal' as const })) };
    const o = oneriHesapla({ slot, hareket: HAREKET_HARITASI['bench_press']!, program: aktifProgram(null), gecmis: [eski] });
    expect(o.kg).toBe(55);
    expect(o.durum).toBe('kalibrasyon');
  });
  it('aktif program: plan yoksa veya bozuksa 5 günlük split', () => {
    expect(aktifProgram(undefined).id).toBe('split5');
    expect(aktifProgram({ plan: { gunler: [9], yogunluk: 'orta' } }).id).toBe('split5');
    expect(aktifProgram({ plan: { gunler: [1], yogunluk: 'toString' } as never }).id).toBe('split5');
    expect(aktifProgram({ plan: { gunler: [1, 3, 5], yogunluk: 'orta' } }).id).toBe('plan_orta_135');
  });
});
