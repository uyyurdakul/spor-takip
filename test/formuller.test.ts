import { describe, expect, it } from 'vitest';
import {
  artisMiktari, artisOrani, baslangicKilosu, deloadOnerisi, deloadPlani, dinlenmeAraligi, dususOnerisi, e1rm,
  hareketDurumu, ilkKiloBul, isinmaSetleri, kiloAdimi, seansKarari, setIciDuzeltme, yuvarla, type HareketDurumu,
} from '../src/core/hesap';
import { hacimUyarisi, seansSetFazlasi } from '../src/core/hacim';
import { HAREKET_HARITASI } from '../src/data/hareketler';

// docs/FORMULLER.md §5 test vektörleri V1-V29. Beklenen değerler belgedeki ELLE hesaplanmış sabitlerdir.
const R812 = { min: 8, max: 12 };
const sets = (tekrarlar: number[], sonRir?: number) => tekrarlar.map((tekrar, i) => ({ tekrar, rir: i === tekrarlar.length - 1 ? sonRir : undefined }));
const karar = (kg: number, tekrarlar: number[], sonRir: number | undefined, oran: number, tukenisIzinli = false) =>
  seansKarari({ kg, setler: sets(tekrarlar, sonRir), setSayisi: tekrarlar.length, aralik: R812, adim: 2.5, oran, tukenisIzinli });

describe('K1 e1rm (V1-V5)', () => {
  it('V1', () => expect(e1rm(60, 10, 0)).toBeCloseTo(80.0, 2));
  it('V2: RIR kredisi', () => expect(e1rm(40, 8, 2)).toBeCloseTo(53.33, 2));
  it('V3: r_eff tavanı 12, RIR kredisi en çok 3', () => expect(e1rm(30, 12, 5)).toBeCloseTo(42.0, 2));
  it('RIR kredisi 3 ile kesilir: 40 kg x 5, RIR 5 -> r_eff 8 -> 50,67', () => expect(e1rm(40, 5, 5)).toBeCloseTo(50.67, 2));
  it('V4: leg press x0,88', () => expect(e1rm(100, 12, 0, true)).toBeCloseTo(123.2, 2));
  it('V5: 0,0333 katsayısı ile Epley farkı %0,03', () => {
    expect(e1rm(25, 12)).toBeCloseTo(35.0, 2);
    expect(25 * 12 * 0.0333 + 25).toBeCloseTo(34.99, 2);
  });
  it('yalnız leg press altMakine; leg press adımı 5, alt bileşik oranı 0,05', () => {
    const alt = Object.values(HAREKET_HARITASI).filter(h => h.altMakine).map(h => h.id);
    expect(alt).toEqual(['leg_press']);
    expect(artisOrani(HAREKET_HARITASI['leg_press']!)).toBe(0.05);
    expect(artisOrani(HAREKET_HARITASI['deadlift']!)).toBe(0.05);
    expect(artisOrani(HAREKET_HARITASI['leg_extension']!)).toBe(0.025);
    expect(artisOrani(HAREKET_HARITASI['bench_press']!)).toBe(0.025);
  });
});

describe('K2 adım, yuvarlama', () => {
  it('katalog adımı, kullanıcı seçimi önce', () => {
    expect(kiloAdimi(HAREKET_HARITASI['bench_press']!)).toBe(2.5);
    expect(kiloAdimi(HAREKET_HARITASI['bench_press']!, 2)).toBe(2);
  });
  it('tam yarıda yukarı', () => {
    expect(yuvarla(21.25, 2.5)).toBe(22.5);
    expect(yuvarla(31.5, 2.5)).toBe(32.5);
    expect(yuvarla(56.25, 2.5)).toBe(57.5);
  });
});

describe('K3-K5 başlangıç ve ilk kilo bulma (V6-V12)', () => {
  it('V6', () => expect(baslangicKilosu(80, 8)).toBe(60));
  it('V7', () => expect(baslangicKilosu(53.33, 10)).toBe(37.5));
  it('V8: çok kolay -> %20 sıçrama', () =>
    expect(ilkKiloBul({ kg: 20, tekrar: 12, rir: 4, aralik: R812, adim: 2.5, deneme: 1 })).toEqual({ durum: 'devam', kg: 25 }));
  it('V9', () =>
    expect(ilkKiloBul({ kg: 40, tekrar: 5, rir: 0, aralik: R812, adim: 2.5, deneme: 1 })).toEqual({ durum: 'devam', kg: 32.5 }));
  it('V10: bölgede -> bulundu', () =>
    expect(ilkKiloBul({ kg: 30, tekrar: 10, rir: 2, aralik: R812, adim: 2.5, deneme: 1 })).toEqual({ durum: 'bulundu', kg: 30 }));
  it('V11: g=0 bölge dışı', () =>
    expect(ilkKiloBul({ kg: 30, tekrar: 10, rir: 0, aralik: R812, adim: 2.5, deneme: 1 })).toEqual({ durum: 'devam', kg: 27.5 }));
  it('3. denemede bulunamazsa son kilo çalışma kilosu olur', () =>
    expect(ilkKiloBul({ kg: 30, tekrar: 10, rir: 0, aralik: R812, adim: 2.5, deneme: 3 })).toEqual({ durum: 'varsayim', kg: 27.5 }));
  it('V12: K5 çok ağır -> 2. set kilosu', () =>
    expect(setIciDuzeltme({ kg: 60, tekrar: 4, rir: 0, aralik: R812, adim: 2.5 })).toBe(50));
  it('K5: çok hafif (g>=4 ve r1>=b) -> x1,2; eşik içinde değişmez', () => {
    expect(setIciDuzeltme({ kg: 40, tekrar: 12, rir: 4, aralik: R812, adim: 2.5 })).toBe(47.5);
    expect(setIciDuzeltme({ kg: 40, tekrar: 6, rir: 0, aralik: R812, adim: 2.5 })).toBe(40);   // 6 = a-2, çok ağır değil
    expect(setIciDuzeltme({ kg: 40, tekrar: 11, rir: 4, aralik: R812, adim: 2.5 })).toBe(40);  // r1 < b
  });
});

describe('K6-K8 seans sonu karar (V13-V20)', () => {
  it('V13: üst vücut 50 kg 12/12/12 son RIR 1 -> 52,5', () => {
    expect(karar(50, [12, 12, 12], 1, 0.025)).toEqual({ karar: 'artir', kg: 52.5 });
  });
  it('V14: son set RIR 0, tükeniş izinli değil -> aynı', () => {
    expect(karar(50, [12, 12, 12], 0, 0.025)).toMatchObject({ karar: 'ayni', kg: 50 });
  });
  it('V14b: tükeniş izinli harekette RIR şartı yok', () => {
    expect(karar(50, [12, 12, 12], 0, 0.025, true)).toEqual({ karar: 'artir', kg: 52.5 });
  });
  it('V15: hedefin 2 üstü (14/14/14) -> 2 katı artış', () => {
    expect(karar(80, [14, 14, 14], 1, 0.025)).toEqual({ karar: 'artir', kg: 85 });
  });
  it('V15b: hedefin 1 üstü (13/13/13) -> tek artış 82,5', () => {
    expect(karar(80, [13, 13, 13], 1, 0.025)).toEqual({ karar: 'artir', kg: 82.5 });
  });
  it('V16: alt vücut 100 kg -> 105', () => {
    expect(karar(100, [12, 12, 12], 1, 0.05)).toEqual({ karar: 'artir', kg: 105 });
  });
  it('V17: 12/10/9 -> aynı, alt sınır altı değil', () => {
    expect(karar(50, [12, 10, 9], 1, 0.025)).toEqual({ karar: 'ayni', kg: 50, altSinirAlti: false });
  });
  it('alt sınırın altında set varsa ilk kez aynı + uyarı bayrağı', () => {
    expect(karar(50, [12, 10, 7], 1, 0.025)).toEqual({ karar: 'ayni', kg: 50, altSinirAlti: true });
  });
  it('eksik set -> karar verilmez (eksik veriyi düşüş sayma hatasının tersi)', () => {
    expect(seansKarari({ kg: 50, setler: sets([12, 12], 1), setSayisi: 3, aralik: R812, adim: 2.5, oran: 0.025, tukenisIzinli: false }))
      .toEqual({ karar: 'eksik', kg: 50 });
  });
  it('K7 tavanı: 2Δ0 yüzde 10 sınırını aşamaz (w=20: 2Δ0=5, tavan taban(2/2,5)*2,5=0 -> Δ0=2,5)', () => {
    expect(artisMiktari(20, 0.025, 2.5, true)).toBe(2.5);
    expect(artisMiktari(80, 0.025, 2.5, true)).toBe(5);
    expect(artisMiktari(80, 0.025, 2.5, false)).toBe(2.5);
  });
  const dus = (kg: number, seanslar: number[][]) =>
    dususOnerisi({ kg, altSinir: 8, adim: 2.5, seanslar: seanslar.map(t => ({ kg, tekrarlar: t })) });
  it('V18: 2 ardışık seans -> öneri 45', () => expect(dus(50, [[6, 6, 5], [6, 5, 5]])).toEqual({ durum: 'oner', kg: 45 }));
  it('V19: tek seans -> 50 + uyarı', () => expect(dus(50, [[6, 5, 5]])).toEqual({ durum: 'uyari', kg: 50 }));
  it('V20: 62,5 -> 57,5 (yarıda yukarı)', () => expect(dus(62.5, [[6, 5, 5], [6, 5, 5]])).toEqual({ durum: 'oner', kg: 57.5 }));
  it('tam yarısı alt sınır altı yetmez (>%50 şart)', () => expect(dus(50, [[6, 6, 9, 9], [6, 6, 9, 9]]).durum).toBe('yok'));
  it('önceki seans farklı kilodaysa ardışık sayılmaz', () => {
    expect(dususOnerisi({ kg: 50, altSinir: 8, adim: 2.5, seanslar: [{ kg: 50, tekrarlar: [6, 5, 5] }, { kg: 47.5, tekrarlar: [6, 5, 5] }] }).durum).toBe('uyari');
  });
});

describe('K9, K11, K12 (V21-V26)', () => {
  it('V21', () => expect(isinmaSetleri(80, 2.5)).toEqual([{ kg: 40, tekrar: 8 }, { kg: 60, tekrar: 3 }]));
  it('V22', () => expect(isinmaSetleri(47.5, 2.5)).toEqual([{ kg: 25, tekrar: 8 }, { kg: 35, tekrar: 3 }]));
  it('çok hafif kilo: tekrarlayan ısınma atılır', () => expect(isinmaSetleri(2.5, 2.5)).toEqual([]));
  it('V23: deload', () => expect(deloadPlani(82.5, 4, 8, 2.5)).toEqual({ kg: 57.5, setSayisi: 2, minTekrar: 8, rir: 4 }));
  const d = (durumlar: HareketDurumu[]) => deloadOnerisi({ calismaHaftasi: 1, N: 6, durumlar });
  const iyi: HareketDurumu = 'ilerliyor', durgun: HareketDurumu = 'durgun';
  it('V24: 6 izlenen, 3 durgun -> öner', () => expect(d([durgun, durgun, durgun, iyi, iyi, iyi])).toEqual({ oner: true, neden: 'performans' }));
  it('V25: 5 izlenen, 2 durgun -> yok', () => expect(d([durgun, durgun, iyi, iyi, iyi]).oner).toBe(false));
  it('V26: 2 izlenen, ikisi durgun -> en az 3 hareket şartı', () => expect(d([durgun, durgun]).oner).toBe(false));
  it('yetersiz geçmişli hareketler izlenene sayılmaz', () => expect(d([durgun, durgun, durgun, 'yetersiz', 'yetersiz', 'yetersiz']).oner).toBe(true));
  it('Tetik A: çalışma haftası N ya ulaşınca; deload sonrası 3 hafta tetik yok', () => {
    expect(deloadOnerisi({ calismaHaftasi: 6, N: 6, durumlar: [] })).toEqual({ oner: true, neden: 'zamanli' });
    expect(deloadOnerisi({ calismaHaftasi: 5, N: 6, durumlar: [] }).oner).toBe(false);
    expect(deloadOnerisi({ calismaHaftasi: 6, N: 6, durumlar: [], sonDeloaddanBeriHafta: 3 }).oner).toBe(false);
    expect(deloadOnerisi({ calismaHaftasi: 6, N: 6, durumlar: [], sonDeloaddanBeriHafta: 4 }).oner).toBe(true);
  });
  it('hareket durumu: durgun = son 3 seans aynı kilo ve ARTIR yok', () => {
    const s = (kg: number, artir = false) => ({ kg, artir });
    expect(hareketDurumu([s(50), s(50)])).toBe('yetersiz');
    expect(hareketDurumu([s(50), s(50), s(50)])).toBe('durgun');
    expect(hareketDurumu([s(50), s(50), s(47.5)])).toBe('ilerliyor');
    expect(hareketDurumu([s(50), s(50, true), s(50)])).toBe('ilerliyor');
    expect(hareketDurumu([s(50), s(50), s(50)], true)).toBe('dusus');
  });
  it('K12 dinlenme', () => {
    expect(dinlenmeAraligi(HAREKET_HARITASI['bench_press']!)).toEqual([120, 150]);
    expect(dinlenmeAraligi(HAREKET_HARITASI['lateral_raise']!)).toEqual([75, 90]);
  });
});

describe('K10 hacim (V27-V29)', () => {
  it('V27: orta, göğüs 4+2 = 6 < 7 -> eksik', () => expect(hacimUyarisi('gogus', 'orta', 6).durum).toBe('eksik'));
  it('V28: 7 -> uyarı yok', () => expect(hacimUyarisi('gogus', 'orta', 7).durum).toBe('tamam'));
  it('V29: ön omuz 4 doğrudan + 3,5 dolaylı -> doğrudan 2 set azalır', () =>
    expect(hacimUyarisi('on_omuz', 'orta', 7.5, 4, 1)).toEqual({ durum: 'fazla', hedef: 5, azalt: 2 }));
  it('alt sınır: hareket başına 2 set kalır', () => expect(hacimUyarisi('on_omuz', 'orta', 7.5, 3, 1).azalt).toBe(1));
  it('tam sınırda (1,2 x hedef) fazla değil', () => expect(hacimUyarisi('gogus', 'orta', 12).durum).toBe('tamam'));
  it('seans üst sınırı', () => {
    expect(seansSetFazlasi('orta', 22)).toBe(2);
    expect(seansSetFazlasi('yogun', 26)).toBe(0);
  });
});
