// Saf hesap fonksiyonları. Kural numaraları (K1-K12) ve kaynaklar: docs/FORMULLER.md §4.

import type { Hareket } from './types';

/** Adıma yuvarla, tam yarıda yukarı. Kayan nokta için 1e-9 payı (V20: 56,25/2,5 tam 22,5). */
export function yuvarla(x: number, adim: number): number {
  if (adim <= 0) return x;
  return Number((Math.floor(x / adim + 0.5 + 1e-9) * adim).toFixed(2));
}

/** Adımın tam katına aşağı yuvarla (K7 tavanı). */
function tabanaYuvarla(x: number, adim: number): number {
  return Number((Math.floor(x / adim + 1e-9) * adim).toFixed(2));
}

/**
 * K1. 1RM tahmini (Epley). RIR kredisi en çok 3, toplam tekrar tavanı 12.
 * `rir` girilmediyse 0 (temkinli). Alt vücut makinede (leg press) x0,88.
 */
export function e1rm(kg: number, tekrar: number, rir = 0, altMakine = false): number {
  if (kg <= 0 || tekrar <= 0) return 0;
  const rEff = Math.min(12, tekrar + Math.min(Math.max(rir, 0), 3));
  return kg * (1 + rEff / 30) * (altMakine ? 0.88 : 1);
}

/** Epley'in tersi: 1RM ile `tekrar` tekrar yapılabilecek kilo, adıma yuvarlı. */
export function tekrarIcinKg(birTekrarMax: number, tekrar: number, adim = 2.5): number {
  if (birTekrarMax <= 0 || tekrar <= 0) return 0;
  return yuvarla(birTekrarMax / (1 + tekrar / 30), adim);
}

/** K2. Kilo adımı: kullanıcının seçimi varsa o, yoksa hareketin adımı (katalogda varsayılan 2,5). */
export function kiloAdimi(h: Pick<Hareket, 'artis'>, kullanici?: number): number {
  return kullanici && kullanici > 0 ? kullanici : h.artis;
}

/** K3. Geçmiş kayıttan başlangıç kilosu: alt sınır `a` tekrarı 2 tekrar cepte yapacağın kilo. */
export function baslangicKilosu(E: number, a: number, adim = 2.5): number {
  return tekrarIcinKg(E, a + 2, adim);
}

export interface Aralik { min: number; max: number }

export interface IlkKiloGirdisi {
  kg: number; tekrar: number;
  /** Kalan tekrar 0-4 (4 = "4 ve üstü"). Girilmediyse 0 sayılır. */
  rir?: number;
  aralik: Aralik; adim: number;
  /** Kaçıncı deneme (1-3). */
  deneme: number;
  altMakine?: boolean;
}
export interface IlkKiloSonucu {
  /** bulundu: kg çalışma kilosu. devam: kg bir sonraki deneme kilosu. varsayim: 3 deneme doldu, kg çalışma kilosu olur (ilk seans K6'ya girer). */
  durum: 'bulundu' | 'devam' | 'varsayim';
  kg: number;
}

/** K4. Kayıt yokken ilk kilo bulma: son deneme setinden bir sonraki kilo. */
export function ilkKiloBul(g: IlkKiloGirdisi): IlkKiloSonucu {
  const { kg, tekrar, aralik: { min: a, max: b }, adim } = g;
  const rir = g.rir ?? 0;
  if (tekrar >= a && tekrar <= b && rir >= 1 && rir <= 3) return { durum: 'bulundu', kg };
  const w2 = rir >= 4
    ? yuvarla(1.2 * kg, adim)
    : tekrarIcinKg(e1rm(kg, tekrar, rir, g.altMakine), b + 2, adim);
  return { durum: g.deneme >= 3 ? 'varsayim' : 'devam', kg: w2 };
}

/** K5. 1. setten sonra 2. setin kilosu. Değişmiyorsa `kg` aynen döner. */
export function setIciDuzeltme(g: { kg: number; tekrar: number; rir?: number; aralik: Aralik; adim: number; altMakine?: boolean }): number {
  const { kg, tekrar: r1, aralik: { min: a, max: b }, adim } = g;
  const rir = g.rir ?? 0;
  if (r1 < a - 2) return tekrarIcinKg(e1rm(kg, r1, rir, g.altMakine), a + 2, adim);
  if (rir >= 4 && r1 >= b) return yuvarla(1.2 * kg, adim);
  return kg;
}

const ALT_KAS = ['on_bacak', 'arka_bacak', 'kalca', 'bel'];

/** K7 oranı p: alt vücut bileşik 0,05; üst vücut ve izole 0,025. */
export function artisOrani(h: Pick<Hareket, 'bilesik' | 'kaslar'>): number {
  return h.bilesik && h.kaslar.ana.some(k => ALT_KAS.includes(k)) ? 0.05 : 0.025;
}

/** K7. Artış miktarı. `iki` = hedefin 2 ya da daha çok tekrar üstü yapıldı. */
export function artisMiktari(kg: number, oran: number, adim: number, iki = false): number {
  const d0 = Math.max(adim, yuvarla(oran * kg, adim));
  if (!iki) return d0;
  return Math.max(d0, Math.min(2 * d0, tabanaYuvarla(0.10 * kg, adim)));
}

export interface SetOzeti { tekrar: number; rir?: number }

export interface KararGirdisi {
  kg: number;
  setler: SetOzeti[];
  setSayisi: number;
  aralik: Aralik;
  adim: number;
  /** K7 oranı (artisOrani). */
  oran: number;
  /** Tükeniş/amrap hedefli harekette son set RIR şartı aranmaz. */
  tukenisIzinli: boolean;
}
export interface KararSonucu {
  /** eksik: set sayısı tamamlanmamış, karar verilmez. */
  karar: 'artir' | 'ayni' | 'eksik';
  /** Bir sonraki seansın önerilen kilosu. */
  kg: number;
  /** Aynı kalındıysa ve bir set alt sınırın altındaysa true. */
  altSinirAlti?: boolean;
}

/**
 * K6 + K7. Seans sonu karar. ARTIR: her sette tekrar >= b ve (tükeniş izinli değilse) son sette RIR >= 1.
 * Son sette RIR girilmediyse şart aranmaz (eski kayıtlar ve RIR girmeyen kullanıcı için).
 */
export function seansKarari(g: KararGirdisi): KararSonucu {
  const { kg, setler, aralik: { min: a, max: b } } = g;
  const ilgili = setler.slice(0, g.setSayisi);
  if (ilgili.length < g.setSayisi) return { karar: 'eksik', kg };
  const son = ilgili[ilgili.length - 1]!;
  const rirTamam = g.tukenisIzinli || son.rir === undefined || son.rir >= 1;
  if (ilgili.every(s => s.tekrar >= b) && rirTamam) {
    const iki = Math.min(...ilgili.map(s => s.tekrar)) >= b + 2;
    return { karar: 'artir', kg: yuvarla(kg + artisMiktari(kg, g.oran, g.adim, iki), g.adim) };
  }
  return { karar: 'ayni', kg, altSinirAlti: ilgili.some(s => s.tekrar < a) };
}

export interface SeansOzeti { kg: number; tekrarlar: number[] }

function takildiMi(s: SeansOzeti, kg: number, a: number): boolean {
  return s.kg === kg && s.tekrarlar.filter(r => r < a).length * 2 > s.tekrarlar.length;
}

/**
 * K8. Düşüş önerisi. `seanslar` yeniden eskiye. Aynı kiloda art arda 2 seansta setlerin yarısından
 * fazlası alt sınırın altındaysa oner (kg x0,9); yalnız son seans takıldıysa uyari; değilse yok.
 */
export function dususOnerisi(g: { kg: number; altSinir: number; adim: number; seanslar: SeansOzeti[] }): { durum: 'oner' | 'uyari' | 'yok'; kg: number } {
  const [s1, s2] = g.seanslar;
  if (!s1 || !takildiMi(s1, g.kg, g.altSinir)) return { durum: 'yok', kg: g.kg };
  if (s2 && takildiMi(s2, g.kg, g.altSinir)) return { durum: 'oner', kg: yuvarla(0.9 * g.kg, g.adim) };
  return { durum: 'uyari', kg: g.kg };
}

/** K9 uygulama: deload kilosu %70, set sayısı yarıya (yukarı), tekrar alt sınırın altına inmez, RIR >= 4. */
export function deloadPlani(kg: number, setSayisi: number, altSinir: number, adim: number, katsayi = 0.7): { kg: number; setSayisi: number; minTekrar: number; rir: number } {
  return { kg: yuvarla(katsayi * kg, adim), setSayisi: Math.max(1, Math.ceil(setSayisi / 2)), minTekrar: altSinir, rir: 4 };
}

export type HareketDurumu = 'yetersiz' | 'ilerliyor' | 'durgun' | 'dusus';

/**
 * K9 Tetik B girdisi. `seanslar` yeniden eskiye: kilo ve o seansın kararı ARTIR muydu.
 * Durgun = son 3 seansta aynı kilo ve hiçbirinde ARTIR yok. `dusus` = K8 öneri durumunda.
 */
export function hareketDurumu(seanslar: { kg: number; artir: boolean }[], dusus = false): HareketDurumu {
  if (seanslar.length < 3) return 'yetersiz';
  if (dusus) return 'dusus';
  const son3 = seanslar.slice(0, 3);
  return son3.every(s => s.kg === son3[0]!.kg && !s.artir) ? 'durgun' : 'ilerliyor';
}

/**
 * K9. Deload önerisi. Tetik A: çalışma haftası >= N. Tetik B: izlenen (>= 3 seans geçmişi olan)
 * en az 3 hareketin %50'si veya fazlası durgun/düşüş. Deload'dan sonra 3 hafta yeni tetik yok.
 */
export function deloadOnerisi(g: { calismaHaftasi: number; N: number; durumlar: HareketDurumu[]; sonDeloaddanBeriHafta?: number }): { oner: boolean; neden: 'zamanli' | 'performans' | null } {
  if (g.sonDeloaddanBeriHafta !== undefined && g.sonDeloaddanBeriHafta <= 3) return { oner: false, neden: null };
  if (g.N > 0 && g.calismaHaftasi >= g.N) return { oner: true, neden: 'zamanli' };
  const izlenen = g.durumlar.filter(d => d !== 'yetersiz');
  const kotu = izlenen.filter(d => d === 'durgun' || d === 'dusus').length;
  if (izlenen.length >= 3 && kotu * 2 >= izlenen.length) return { oner: true, neden: 'performans' };
  return { oner: false, neden: null };
}

/** K11. Hedef çalışma kilosu `kg` olan ilk bileşik harekette 2 ısınma seti: %50 x 8, %75 x 3. */
export function isinmaSetleri(kg: number, adim: number): { kg: number; tekrar: number }[] {
  return [{ oran: 0.5, tekrar: 8 }, { oran: 0.75, tekrar: 3 }]
    .map(x => ({ kg: yuvarla(x.oran * kg, adim), tekrar: x.tekrar }))
    .filter((s, i, d) => s.kg > 0 && s.kg < kg && d.findIndex(y => y.kg === s.kg) === i);
}

/** K12. Dinlenme süresi aralığı (sn): bileşik 120-150, izole 75-90. */
export function dinlenmeAraligi(h: Pick<Hareket, 'bilesik'>): [number, number] {
  return h.bilesik ? [120, 150] : [75, 90];
}

/** Program başlangıcından itibaren kaçıncı hafta (1'den başlar). */
export function haftaNo(baslangicISO: string, tarihISO: string): number {
  const gun = (Date.parse(tarihISO) - Date.parse(baslangicISO)) / 86_400_000;
  return Math.floor(gun / 7) + 1;
}

/** 12 hafta çalışma + 1 dinlenme haftası. deloadHer=12 ise 13., 26. ... haftalar deload. */
export function deloadHaftasiMi(hafta: number, deloadHer?: number): boolean {
  if (!deloadHer) return false;
  return hafta > 0 && hafta % (deloadHer + 1) === 0;
}
