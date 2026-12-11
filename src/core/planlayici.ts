import type { Gun, Hedef, Kas, Program, Slot } from './types';
import { HAREKET_HARITASI } from '../data/hareketler';

// Program üretici: kullanıcı haftanın hangi günleri ve ne yoğunlukta çalışacağını seçer,
// bu modül o seçimden haftalık programı (Program) saf fonksiyonla üretir.
// Aynı seçim her zaman aynı programı verir; seçim değişince program yeniden üretilir.
//
// Dayandığı kaynaklar (KAYNAKLAR listesinde bağlantılı):
// - Hacim: kas başına haftalık set ile kas büyümesi arasında doz-yanıt var
//   (Schoenfeld, Ogborn, Krieger 2017: >=10 set daha iyi). 12-20 set antrenmanlılarda
//   önerilen bant (Baz-Valle 2022). Asgari etkili doz kas başına haftada >=4 set,
//   6-15 RM aralığı (Iversen 2021).
// - Frekans: her kası haftada en az 2 kez çalıştırmak 1 kezden iyidir (Schoenfeld 2016).
//   Hacim eşitken frekansın ek etkisi yoktur (Schoenfeld, Grgic, Krieger 2019; Pelland 2026); bu yüzden motor
//   haftalık hedef hacmi seçilen günlere dağıtır.
// - Dolaylı hacim: yardımcı kas yarım set sayılır ("fractional" sayım, en güçlü kanıt; Pelland 2026).
//   Haftalık hacimde azalan getiri vardır (Pelland 2026).
// - Tükenişe yakınlık: tükenişe gitmenin hipertrofide ek yararı küçüktür (Refalo 2023);
//   hipertrofi tükenişe yaklaştıkça artar, güç pek değişmez (Robinson 2023).
// - Dinlenme: antrenmansızlarda 1-2 dk, antrenmanlılarda >=2 dk (Iversen 2021).
// - Dinlenme haftası (deload): genelde 4-6 haftada bir, ~7 gün; set/tekrar ve yük
//   azaltılır, setler tükenişten uzak biter (Bell 2023 Delphi uzlaşısı).
//
// Varsayımlar (kaynakta sayı yok, uygulama kararı):
// - Seans başına kas başına en çok 10 set; seans başına toplam set üst sınırı yoğunluğa göre.
// - ACSM 2026 pozisyon bildirisinin tam metni okunamadı (403); yalnız kamu özeti, kural kaynağı değil.
// - Deload: yoğun 5, orta 6 hafta çalışma + 1 hafta (Bell 2023 aralığı); hafif 12 + 1 (yaygın uygulama,
//   düşük yorgunlukta seyrek). Deload haftasında yük %70 ve set yarıya (kaynakta sayısal oran yok).
// - Bir set ~1 dk iş + dinlenme süresi olarak süre tahmini.

export type Yogunluk = 'hafif' | 'orta' | 'yogun';

export interface PlanTercihi {
  /** Seçilen haftanın günleri: 1 = Pazartesi ... 7 = Pazar. */
  gunler: number[];
  yogunluk: Yogunluk;
}

/** Hacim hedefi tutulan kas grupları. Katalogdaki Kas değerleri bunlara eşlenir. */
export type Grup =
  | 'gogus' | 'sirt' | 'on_omuz' | 'yan_omuz' | 'arka_omuz'
  | 'on_kol' | 'arka_kol' | 'on_bacak' | 'arka_bacak' | 'baldir';

export const GRUPLAR: Grup[] = ['gogus', 'sirt', 'on_omuz', 'yan_omuz', 'arka_omuz', 'on_kol', 'arka_kol', 'on_bacak', 'arka_bacak', 'baldir'];

export const GRUP_ADI: Record<Grup, string> = {
  gogus: 'Göğüs', sirt: 'Sırt', on_omuz: 'Ön omuz', yan_omuz: 'Yan omuz', arka_omuz: 'Arka omuz',
  on_kol: 'Ön kol (biceps)', arka_kol: 'Arka kol (triceps)', on_bacak: 'Ön bacak', arka_bacak: 'Arka bacak', baldir: 'Baldır',
};

const KAS_GRUP: Partial<Record<Kas, Grup>> = {
  gogus: 'gogus', sirt: 'sirt', kanat: 'sirt', on_omuz: 'on_omuz', yan_omuz: 'yan_omuz', arka_omuz: 'arka_omuz',
  on_kol: 'on_kol', arka_kol: 'arka_kol', on_bacak: 'on_bacak', arka_bacak: 'arka_bacak', baldir: 'baldir',
  // kalca bilerek eşlenmez: leg press kalçayı çalıştırır ama arka bacak (hamstring) hacmi sayılmamalı.
};

interface YogunlukAyari {
  ad: string;
  /** Kas başına haftalık hedef set. */
  haftalikSet: number;
  /** Seans başına toplam set üst sınırı. */
  seansUst: number;
  bilesikTekrar: [number, number];
  izoleTekrar: [number, number];
  bilesikHedef: Hedef;
  izoleHedef: Hedef;
  bilesikDinlenme: number;
  izoleDinlenme: number;
  /** Program.deloadHer: bu kadar hafta çalışma, ardından 1 dinlenme haftası. */
  deloadHer: number;
}

export const YOGUNLUK: Record<Yogunluk, YogunlukAyari> = {
  hafif: {
    ad: 'Hafif', haftalikSet: 6, seansUst: 15,
    bilesikTekrar: [8, 12], izoleTekrar: [12, 15],
    bilesikHedef: { tip: 'rir', min: 2, max: 3 }, izoleHedef: { tip: 'rir', min: 2, max: 3 },
    bilesikDinlenme: 120, izoleDinlenme: 75, deloadHer: 12,
  },
  orta: {
    ad: 'Orta', haftalikSet: 10, seansUst: 20,
    bilesikTekrar: [6, 10], izoleTekrar: [10, 15],
    bilesikHedef: { tip: 'rir', min: 1, max: 2 }, izoleHedef: { tip: 'rir', min: 0, max: 1 },
    bilesikDinlenme: 150, izoleDinlenme: 90, deloadHer: 6,
  },
  yogun: {
    ad: 'Yoğun', haftalikSet: 15, seansUst: 26,
    bilesikTekrar: [6, 10], izoleTekrar: [10, 15],
    bilesikHedef: { tip: 'rir', min: 1, max: 2 }, izoleHedef: { tip: 'tukenis' },
    bilesikDinlenme: 150, izoleDinlenme: 90, deloadHer: 5,
  },
};

/** Ön omuz itiş hareketlerinden yoğun dolaylı yük alır; doğrudan hedefi yarısıdır. */
const GRUP_KATSAYI: Partial<Record<Grup, number>> = { on_omuz: 0.5 };

type Rol = 'bilesik' | 'izole';

/** Grup + rol için aday hareketler. Haftada kaçıncı kez geçtiğine göre sırayla seçilir (çeşitlilik). */
const ADAYLAR: Record<Grup, Partial<Record<Rol, string[]>>> = {
  gogus: { bilesik: ['bench_press', 'incline_db_press'], izole: ['cable_cross', 'butterfly'] },
  sirt: { bilesik: ['lat_pulldown', 'cable_row', 'close_grip_pulldown', 'barbell_row'], izole: ['rope_pullover'] },
  on_omuz: { bilesik: ['machine_shoulder_press', 'db_shoulder_press', 'smith_shoulder_press'] },
  yan_omuz: { izole: ['lateral_raise'] },
  arka_omuz: { izole: ['rear_delt_machine'] },
  on_kol: { izole: ['cable_curl', 'db_curl', 'hammer_curl', 'barbell_curl'] },
  arka_kol: { izole: ['triceps_pushdown', 'rope_pushdown', 'reverse_pushdown'] },
  on_bacak: { bilesik: ['leg_press'], izole: ['leg_extension'] },
  arka_bacak: { bilesik: ['deadlift'], izole: ['leg_curl'] },
  baldir: { izole: ['calf_raise'] },
};

/** Bilinen alternatifler (makine doluysa). */
const ALTERNATIFLER: Record<string, string[]> = {
  machine_shoulder_press: ['db_shoulder_press', 'smith_shoulder_press'],
  db_shoulder_press: ['machine_shoulder_press', 'smith_shoulder_press'],
  smith_shoulder_press: ['machine_shoulder_press', 'db_shoulder_press'],
  cable_cross: ['butterfly'], butterfly: ['cable_cross'],
  cable_curl: ['db_curl'], db_curl: ['cable_curl'], barbell_curl: ['cable_curl'],
  lat_pulldown: ['close_grip_pulldown'], close_grip_pulldown: ['lat_pulldown'],
  barbell_row: ['cable_row'], cable_row: ['barbell_row'],
};

type Istek = [Grup, Rol];
type SablonAdi = 'FB_A' | 'FB_B' | 'FB_C' | 'UST_A' | 'UST_B' | 'ALT_A' | 'ALT_B' | 'ITIS' | 'CEKIS' | 'BACAK' | 'AKTIF';

interface Sablon { ad: string; istekler: Istek[] }

// Öncelik sırası: listede önce gelen önce yerleşir; seans sınırı aşılırsa sondan kısılır.
const SABLONLAR: Record<SablonAdi, Sablon> = {
  FB_A: { ad: 'Tüm vücut A', istekler: [['on_bacak', 'bilesik'], ['gogus', 'bilesik'], ['sirt', 'bilesik'], ['arka_bacak', 'izole'], ['yan_omuz', 'izole'], ['arka_kol', 'izole'], ['on_kol', 'izole'], ['baldir', 'izole']] },
  FB_B: { ad: 'Tüm vücut B', istekler: [['arka_bacak', 'bilesik'], ['sirt', 'bilesik'], ['on_omuz', 'bilesik'], ['gogus', 'bilesik'], ['on_bacak', 'izole'], ['arka_omuz', 'izole'], ['on_kol', 'izole'], ['arka_kol', 'izole']] },
  FB_C: { ad: 'Tüm vücut C', istekler: [['on_bacak', 'bilesik'], ['sirt', 'bilesik'], ['gogus', 'bilesik'], ['arka_bacak', 'izole'], ['yan_omuz', 'izole'], ['arka_kol', 'izole'], ['on_kol', 'izole'], ['baldir', 'izole']] },
  UST_A: { ad: 'Üst vücut A', istekler: [['gogus', 'bilesik'], ['sirt', 'bilesik'], ['on_omuz', 'bilesik'], ['sirt', 'bilesik'], ['gogus', 'izole'], ['yan_omuz', 'izole'], ['arka_kol', 'izole'], ['on_kol', 'izole']] },
  UST_B: { ad: 'Üst vücut B', istekler: [['sirt', 'bilesik'], ['gogus', 'bilesik'], ['gogus', 'izole'], ['sirt', 'izole'], ['yan_omuz', 'izole'], ['arka_omuz', 'izole'], ['on_kol', 'izole'], ['arka_kol', 'izole']] },
  ALT_A: { ad: 'Alt vücut A', istekler: [['on_bacak', 'bilesik'], ['arka_bacak', 'bilesik'], ['on_bacak', 'izole'], ['arka_bacak', 'izole'], ['baldir', 'izole']] },
  ALT_B: { ad: 'Alt vücut B', istekler: [['on_bacak', 'bilesik'], ['arka_bacak', 'izole'], ['on_bacak', 'izole'], ['baldir', 'izole']] },
  ITIS: { ad: 'İtiş (göğüs, omuz, arka kol)', istekler: [['gogus', 'bilesik'], ['on_omuz', 'bilesik'], ['gogus', 'izole'], ['yan_omuz', 'izole'], ['arka_kol', 'izole'], ['arka_kol', 'izole']] },
  CEKIS: { ad: 'Çekiş (sırt, arka omuz, ön kol)', istekler: [['sirt', 'bilesik'], ['sirt', 'bilesik'], ['sirt', 'izole'], ['arka_omuz', 'izole'], ['on_kol', 'izole'], ['on_kol', 'izole']] },
  BACAK: { ad: 'Bacak', istekler: [['on_bacak', 'bilesik'], ['arka_bacak', 'bilesik'], ['on_bacak', 'izole'], ['arka_bacak', 'izole'], ['baldir', 'izole']] },
  AKTIF: { ad: 'Aktif dinlenme (kardiyo)', istekler: [] },
};

/** Gün sayısına göre aday şablon dizileri. İlki varsayılandır; ardışık gün çakışması varsa diğerleri denenir. */
const ADAY_DIZILER: Record<number, SablonAdi[][]> = {
  1: [['FB_A']],
  2: [['FB_A', 'FB_B'], ['UST_A', 'ALT_A']],
  3: [['FB_A', 'FB_B', 'FB_C'], ['UST_A', 'ALT_A', 'FB_C']],
  4: [['UST_A', 'ALT_A', 'UST_B', 'ALT_B'], ['FB_A', 'FB_B', 'FB_C', 'FB_A']],
  5: [['UST_A', 'ALT_A', 'ITIS', 'CEKIS', 'BACAK']],
  6: [['ITIS', 'CEKIS', 'BACAK', 'ITIS', 'CEKIS', 'BACAK']],
  7: [['ITIS', 'CEKIS', 'BACAK', 'AKTIF', 'ITIS', 'CEKIS', 'BACAK']],
};

export const GUN_KIMLIK = ['', 'pzt', 'sal', 'car', 'per', 'cum', 'cmt', 'paz'] as const;
export const GUN_ADLARI = ['', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'] as const;

export const KAYNAKLAR: { kisa: string; url: string }[] = [
  { kisa: 'Schoenfeld, Ogborn, Krieger 2016 · Sports Med · antrenman frekansı ve hipertrofi', url: 'https://pubmed.ncbi.nlm.nih.gov/27102172/' },
  { kisa: 'Schoenfeld, Ogborn, Krieger 2017 · J Sports Sci · haftalık hacim doz-yanıt', url: 'https://pubmed.ncbi.nlm.nih.gov/27433992/' },
  { kisa: 'Schoenfeld, Grgic, Krieger 2019 · J Sports Sci · hacim eşitken frekans', url: 'https://pubmed.ncbi.nlm.nih.gov/30558493/' },
  { kisa: 'Grgic, Schoenfeld, Latella 2019 · J Sci Med Sport · frekans derlemesi', url: 'https://pubmed.ncbi.nlm.nih.gov/30236847/' },
  { kisa: 'Baz-Valle ve ark. 2022 · J Hum Kinet · 12-20 set bandı', url: 'https://pubmed.ncbi.nlm.nih.gov/35291645/' },
  { kisa: 'Iversen ve ark. 2021 · Sports Med · zaman verimli program, asgari doz', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8449772' },
  { kisa: 'Refalo ve ark. 2023 · Sports Med · tükenişe yakınlık', url: 'https://pubmed.ncbi.nlm.nih.gov/36334240/' },
  { kisa: 'Robinson ve ark. 2023 · RIR doz-yanıt meta-regresyonu', url: 'https://rke.abertay.ac.uk/en/publications/exploring-the-dose-response-relationship-between-estimated-resist/' },
  { kisa: 'Pelland ve ark. 2026 · Sports Med · hacim ve frekans meta-regresyonu (fractional set)', url: 'https://pubmed.ncbi.nlm.nih.gov/41343037/' },
  { kisa: 'Bell ve ark. 2023 · Sports Med Open · deload Delphi uzlaşısı', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10511399/' },
  { kisa: 'ACSM 2026 · direnç antrenmanı reçetesi (kamu özeti; tam metin okunamadı)', url: 'https://acsm.org/resistance-training-guidelines-update-2026/' },
];

export interface UretilenPlan {
  program: Program;
  tercih: PlanTercihi;
  /** Seçilen gün sırasıyla kullanılan şablonlar. */
  sablonlar: { haftaGunu: number; sablon: SablonAdi; ad: string }[];
  /** Kas grubu başına haftalık set (yardımcı kas yarım sayılır). */
  haftalikSet: Record<Grup, number>;
  /** Kas grubu başına hedef haftalık set. */
  hedefSet: Record<Grup, number>;
  /** Gün kimliği başına tahmini süre (dk). */
  tahminiDakika: Record<string, number>;
  /** Kullanıcıya gösterilecek uyarılar (Türkçe). */
  uyarilar: string[];
}

export class PlanHatasi extends Error {}

/** Girdi doğrulama: tekrarsız, 1-7 arası tam sayı gün, geçerli yoğunluk. Sıralı kopya döner. */
export function tercihiDogrula(t: unknown): PlanTercihi {
  const x = t as Partial<PlanTercihi> | null;
  if (!x || !Array.isArray(x.gunler)) throw new PlanHatasi('Gün seçimi yok.');
  const gunler = [...new Set(x.gunler)].sort((a, b) => a - b);
  if (gunler.length === 0) throw new PlanHatasi('En az bir gün seç.');
  if (!gunler.every(g => Number.isInteger(g) && g >= 1 && g <= 7)) throw new PlanHatasi('Gün 1 (Pazartesi) ile 7 (Pazar) arasında olmalı.');
  if (typeof x.yogunluk !== 'string' || !Object.prototype.hasOwnProperty.call(YOGUNLUK, x.yogunluk)) throw new PlanHatasi('Yoğunluk hafif, orta veya yoğun olmalı.');
  return { gunler, yogunluk: x.yogunluk };
}

/** Kayıtlı veri geçerli bir tercih mi (hata fırlatmadan). */
export function gecerliTercihMi(t: unknown): t is PlanTercihi {
  try { tercihiDogrula(t); return true; } catch { return false; }
}

function dogrudanGruplar(s: SablonAdi): Set<Grup> {
  return new Set(SABLONLAR[s].istekler.map(i => i[0]));
}

/** Ardışık iki gün mü (Pazar -> Pazartesi dahil, tek gün seçildiyse hayır). */
function ardisikMi(a: number, b: number, tekGun: boolean): boolean {
  if (tekGun) return false;
  return b - a === 1 || (a === 7 && b === 1);
}

/** Bir şablon dizisinin seçilen günlere yerleşim cezası: ardışık günlerde ortak kas + haftada 2 kezden az çalışan kas. */
function ceza(gunler: number[], dizi: SablonAdi[]): number {
  let c = 0;
  const n = gunler.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    if (j === i || !ardisikMi(gunler[i]!, gunler[j]!, n === 1)) continue;
    const a = dogrudanGruplar(dizi[i]!), b = dogrudanGruplar(dizi[j]!);
    for (const g of a) if (b.has(g)) c += 10;
  }
  if (n >= 2) {
    for (const g of GRUPLAR) {
      const f = dizi.filter(s => dogrudanGruplar(s).has(g)).length;
      if (f < 2) c += 3;
    }
  }
  return c;
}

function dondur<T>(a: T[], k: number): T[] { return a.map((_, i) => a[(i + k) % a.length]!); }

/** En düşük cezalı şablon dizisini seç. Eşitlikte aday listesindeki ve döndürmedeki ilk sıra kazanır. */
export function sablonSec(gunler: number[]): SablonAdi[] {
  const adaylar = ADAY_DIZILER[gunler.length]!;
  let enIyi: SablonAdi[] = adaylar[0]!, enIyiCeza = Infinity;
  for (const d of adaylar) {
    for (let k = 0; k < d.length; k++) {
      const r = dondur(d, k);
      const c = ceza(gunler, r);
      if (c < enIyiCeza) { enIyi = r; enIyiCeza = c; }
    }
  }
  return enIyi;
}

/** Hareketin bir set için gruplara verdiği hacim: ana kas 1, yardımcı kas 0.5. */
export function setKatkisi(hareketId: string): Partial<Record<Grup, number>> {
  const h = HAREKET_HARITASI[hareketId];
  const k: Partial<Record<Grup, number>> = {};
  if (!h) return k;
  for (const kas of h.kaslar.yardimci) { const g = KAS_GRUP[kas]; if (g) k[g] = Math.max(k[g] ?? 0, 0.5); }
  for (const kas of h.kaslar.ana) { const g = KAS_GRUP[kas]; if (g) k[g] = 1; }
  return k;
}

const SEANS_KAS_UST = 10;
const SET_MIN = 2;
const SET_MAX = 4;

interface TaslakSlot { hareketId: string; rol: Rol; set: number }

export function programUret(girdi: PlanTercihi): UretilenPlan {
  const tercih = tercihiDogrula(girdi);
  const ay = YOGUNLUK[tercih.yogunluk];
  const dizi = sablonSec(tercih.gunler);
  const uyarilar: string[] = [];

  const hedefSet = Object.fromEntries(GRUPLAR.map(g => [g, ay.haftalikSet * (GRUP_KATSAYI[g] ?? 1)])) as Record<Grup, number>;
  const frekans = Object.fromEntries(GRUPLAR.map(g => [g, dizi.filter(s => dogrudanGruplar(s).has(g)).length])) as Record<Grup, number>;
  const kullanim: Record<string, number> = {};
  const kisilan: string[] = [];

  const taslaklar: TaslakSlot[][] = dizi.map(sAdi => {
    const katki: Partial<Record<Grup, number>> = {};
    const slotlar: TaslakSlot[] = [];
    for (const [grup, rol] of SABLONLAR[sAdi].istekler) {
      const seansHedef = Math.min(SEANS_KAS_UST, hedefSet[grup] / Math.max(1, frekans[grup]));
      const ihtiyac = seansHedef - (katki[grup] ?? 0);
      if (ihtiyac < 1.5) continue;
      const liste = ADAYLAR[grup][rol] ?? [];
      if (liste.length === 0) continue;
      const anahtar = `${grup}:${rol}`;
      const bas = kullanim[anahtar] ?? 0;
      let secilen: string | undefined;
      for (let k = 0; k < liste.length; k++) {
        const aday = liste[(bas + k) % liste.length]!;
        if (!slotlar.some(s => s.hareketId === aday)) { secilen = aday; break; }
      }
      if (!secilen) continue;
      kullanim[anahtar] = bas + 1;
      const set = Math.min(SET_MAX, Math.max(SET_MIN, Math.round(ihtiyac)));
      slotlar.push({ hareketId: secilen, rol, set });
      for (const [g, v] of Object.entries(setKatkisi(secilen)) as [Grup, number][]) katki[g] = (katki[g] ?? 0) + v * set;
    }
    // Seans sınırı: en çok seti olan hareketten bir set azalt (eşitlikte düşük öncelikli olan),
    // hepsi asgariye inince en düşük öncelikli hareketi çıkar. Kesinti böylece kaslara yayılır.
    let toplam = slotlar.reduce((t, s) => t + s.set, 0);
    let kisildi = false;
    while (toplam > ay.seansUst) {
      kisildi = true;
      let i = -1;
      slotlar.forEach((s, k) => { if (s.set > SET_MIN && (i < 0 || s.set >= slotlar[i]!.set)) i = k; });
      if (i >= 0) { slotlar[i]!.set--; toplam--; }
      else { toplam -= slotlar.pop()!.set; }
    }
    if (kisildi) kisilan.push(SABLONLAR[sAdi].ad);
    return slotlar;
  });

  // Dolaylı hacim (ör. deadlift -> sırt, row -> arka omuz) başka seanslardan gelir; haftalık toplam
  // hedefin %20'sinden fazla aşan kaslarda doğrudan hareketlerin setini sondan azalt.
  const haftalik = (): Record<Grup, number> => {
    const t = Object.fromEntries(GRUPLAR.map(g => [g, 0])) as Record<Grup, number>;
    for (const gun of taslaklar) for (const sl of gun) {
      for (const [g, v] of Object.entries(setKatkisi(sl.hareketId)) as [Grup, number][]) t[g] += v * sl.set;
    }
    return t;
  };
  for (const g of GRUPLAR) {
    const dogrudan = taslaklar.flatMap(gun => gun.filter(sl => setKatkisi(sl.hareketId)[g] === 1)).reverse();
    let fazla = haftalik()[g] - hedefSet[g] * 1.2;
    while (fazla > 0) {
      const sl = dogrudan.filter(x => x.set > SET_MIN).sort((x, y) => y.set - x.set)[0];
      if (!sl) break;
      sl.set--; fazla--;
    }
  }

  const gunlerOut: Gun[] = dizi.map((sAdi, i) => {
    const hg = tercih.gunler[i]!;
    const gid: string = GUN_KIMLIK[hg]!;
    let ilkBilesik = true;
    const slotlar: Slot[] = taslaklar[i]!.map(t => {
      const bilesik = t.rol === 'bilesik';
      const [min, max] = bilesik ? ay.bilesikTekrar : ay.izoleTekrar;
      const slot: Slot = {
        id: `${gid}_${t.hareketId}`,
        hareketId: t.hareketId,
        kural: 'cift_ilerleme',
        bloklar: [{ setSayisi: t.set, tekrar: { min, max }, hedef: bilesik ? ay.bilesikHedef : ay.izoleHedef, tur: 'normal' }],
        dinlenmeSn: bilesik ? ay.bilesikDinlenme : ay.izoleDinlenme,
      };
      if (bilesik && ilkBilesik) { slot.isinmaSetleri = true; ilkBilesik = false; }
      const alt = ALTERNATIFLER[t.hareketId];
      if (alt) slot.alternatifler = [...alt];
      return slot;
    });
    if (sAdi === 'AKTIF') {
      slotlar.push({ id: `${gid}_egimli_yuruyus`, hareketId: 'egimli_yuruyus', kural: 'yok',
        bloklar: [{ setSayisi: 1, tekrar: null, hedef: { tip: 'sure', dakika: 30 }, tur: 'normal' }],
        not: 'Hafif tempo; konuşabileceğin hızda.' });
    }
    return { id: gid, ad: `${GUN_ADLARI[hg]} · ${SABLONLAR[sAdi].ad}`, haftaGunu: hg, slotlar };
  });

  const haftalikSet = Object.fromEntries(GRUPLAR.map(g => [g, 0])) as Record<Grup, number>;
  for (const gun of gunlerOut) for (const sl of gun.slotlar) {
    const n = sl.bloklar.reduce((t, b) => t + (b.tekrar ? b.setSayisi : 0), 0);
    for (const [g, v] of Object.entries(setKatkisi(sl.hareketId)) as [Grup, number][]) haftalikSet[g] += v * n;
  }

  const tahminiDakika: Record<string, number> = {};
  for (const gun of gunlerOut) {
    let sn = 0;
    for (const sl of gun.slotlar) {
      for (const b of sl.bloklar) {
        if (b.hedef.tip === 'sure') sn += b.hedef.dakika * 60;
        else sn += b.setSayisi * (60 + (sl.dinlenmeSn ?? 90));
      }
      if (sl.isinmaSetleri) sn += 3 * 60;
    }
    tahminiDakika[gun.id] = Math.round(sn / 60);
  }

  if (kisilan.length) uyarilar.push(`Seans süresini makul tutmak için (en çok ${ay.seansUst} set) şu seanslar kısaltıldı: ${[...new Set(kisilan)].join(', ')}.`);
  const eksik = GRUPLAR.filter(g => haftalikSet[g] < hedefSet[g] * 0.7);
  if (eksik.length) uyarilar.push(`Haftalık hedefin (${ay.haftalikSet} set) belirgin altında kalan kaslar: ${eksik.map(g => `${GRUP_ADI[g]} ${haftalikSet[g]}/${hedefSet[g]}`).join(', ')}. Daha fazla gün seçmek hedefe yaklaştırır.`);
  for (let i = 0; i < tercih.gunler.length; i++) {
    const j = (i + 1) % tercih.gunler.length;
    if (i === j || !ardisikMi(tercih.gunler[i]!, tercih.gunler[j]!, false)) continue;
    const ortak = [...dogrudanGruplar(dizi[i]!)].filter(g => dogrudanGruplar(dizi[j]!).has(g));
    if (ortak.length >= 3) uyarilar.push(`${GUN_ADLARI[tercih.gunler[i]!]} ve ${GUN_ADLARI[tercih.gunler[j]!]} art arda ve aynı kasları çalıştırıyor; arada bir gün boşluk toparlanmaya yardım eder.`);
  }
  if (tercih.gunler.length === 7) uyarilar.push('Haftada 7 gün seçildi: bir gün aktif dinlenme (hafif kardiyo) olarak ayrıldı.');

  const program: Program = {
    id: `plan_${tercih.yogunluk}_${tercih.gunler.join('')}`,
    ad: `${tercih.gunler.length} gün · ${ay.ad}`,
    gunler: gunlerOut,
    deloadHer: ay.deloadHer,
    deloadKatsayi: 0.7,
    takilmaEsigi: 2,
  };

  return {
    program, tercih,
    sablonlar: dizi.map((s, i) => ({ haftaGunu: tercih.gunler[i]!, sablon: s, ad: SABLONLAR[s].ad })),
    haftalikSet, hedefSet, tahminiDakika, uyarilar,
  };
}
