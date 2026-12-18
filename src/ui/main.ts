// Spor Takip: yerel çalışan web uygulaması (PWA / Android). Hesap ve sunucu yok; veri cihazda kalır.
// Aynı cihazda birden çok kişi için yalnız kullanıcı adıyla veriler ayrı tutulur.

import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { eskiSitedenAktar } from './eski-site';
import type { Hareket, Kas, Oneri, Program, Seans, SetKaydi, Slot } from '../core/types';
import { deloadHaftasiMi, haftaNo, ilkKiloBul, setIciDuzeltme, kiloAdimi } from '../core/hesap';
import { oneriHesapla } from '../core/ilerleme';
import { e1rmGecmisi, kasHacmi, rekorMu } from '../core/analiz';
import { HAREKETLER, HAREKET_HARITASI, gorselAdresleri, videoAdresi } from '../data/hareketler';
import { aktifProgram } from '../data/aktif-program';
import {
  GUN_KIMLIK,
  PlanHatasi,
  YOGUNLUK,
  programUret,
  tercihiDogrula,
  type PlanTercihi,
  type Yogunluk,
} from '../core/planlayici';
import { ANLATIMLAR } from '../data/anlatimlar';
import {
  gecmisKullanicilariOku,
  gecerliKullaniciMi,
  kayitliKullaniciOku,
  kullaniciAnahtari,
  kullaniciBaglantisiAc,
  kullaniciHatirla,
  kullaniciVerisiYaz,
  yedekOlustur,
  yedegiKaydetIsaretle,
  yedegiYukle,
  sonYedektenBeriGun,
  type KullaniciBilgisi,
} from './yerel-db';

/* ---------------- durum ---------------- */

type Sekme = 'kisi' | 'ana' | 'bugun' | 'takvim' | 'gelisim' | 'ayarlar';
type MenuSekme = Exclude<Sekme, 'kisi' | 'ana'>;
interface Ayarlar { programBaslangic?: string; plan?: PlanTercihi }

/** Aktif program: ayarlardaki gün + yoğunluk tercihinden üretilir; tercih yoksa 5 günlük split. */
let PROGRAM: Program = aktifProgram(undefined);

const durum = {
  /** Siteye girildiğinde ilk karşılayan ekran her zaman Giriş Ekranı ('kisi'); ardından Ana Menü ('ana') açılır. */
  sekme: 'kisi' as Sekme,
  /** Son açılan bant: geri tuşuna basınca görsel kendi bandına geri yerleşir. */
  sonBant: 'bugun' as MenuSekme,
  /** Aktif kullanıcı profili (yalnız kullanıcı adı). */
  kullanici: kayitliKullaniciOku() as KullaniciBilgisi | null,
  /** Açık set giriş paneli (slotId). */
  giris: null as string | null,
  /** Takvimde gösterilen ay (YYYY-MM). */
  takvimAy: bugunISO().slice(0, 7),
  /** "Günü bitir" sonrası takvimde tik animasyonu oynayacak gün. */
  tikAnim: null as string | null,
  /** Ayarlar listesinde açık satır. */
  ayarAcik: null as string | null,
  /** Ayarlar -> Antrenman planı taslak seçimi (null = kayıtlı plandan başlatılır). */
  planTaslak: null as { gunler: number[]; yogunluk: Yogunluk } | null,
  /** Dokununca açılan kısa terim/uyarı ipucu anahtarı. */
  ipucuAcik: null as string | null,
  gunId: '',
  tarih: bugunISO(),
  seanslar: [] as Seans[],
  ayarlar: {} as Ayarlar,
  dbDurum: 'bekliyor' as 'bekliyor' | 'hazir' | 'cevrimdisi',
  secimler: {} as Record<string, string>,
  taslak: {} as Record<string, { kg: string; tekrar: string; rir?: string }>,
  /** Cepte (RIR) seçicisi açık olan set satırı (anahtar). */
  rirAcik: null as string | null,
  detay: null as string | null,
  gelisimHareket: '',
  bildirim: '',
  acikSlot: undefined as string | null | undefined,
  geriAl: null as { slot: Slot; kayit: SetKaydi } | null,
};

function bugunISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function haftaGunu(iso: string): number { const g = new Date(iso + 'T12:00:00').getDay(); return g === 0 ? 7 : g; }
const GUN_ADI = ['', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];

function varsayilanGun(): string {
  const hg = haftaGunu(durum.tarih);
  const g = PROGRAM.gunler.find(x => x.haftaGunu === hg) ?? PROGRAM.gunler.find(x => x.haftaGunu > hg) ?? PROGRAM.gunler[0]!;
  return g.id;
}
durum.gunId = varsayilanGun();

/** Tercih değişince programı yeniden üret; seçili gün yeni programda yoksa bugüne en yakın güne geç. */
function programiYenile() {
  const onceki = PROGRAM.id;
  PROGRAM = aktifProgram(durum.ayarlar);
  if (PROGRAM.id !== onceki) {
    // Slot kimlikleri değişti: eski slota bağlı açık panel, taslak ve geri alma temizlenir.
    durum.acikSlot = undefined; durum.giris = null; durum.geriAl = null; durum.taslak = {}; durum.secimler = {}; durum.rirAcik = null;
  }
  if (!PROGRAM.gunler.some(g => g.id === durum.gunId)) durum.gunId = varsayilanGun();
}

/**
 * Arayüz için: gün + yoğunluk tercihini kaydet ve programı hemen yenile (null = 5 günlük splite dön).
 * Program değişirse programBaslangic bugüne çekilir. Geçersiz tercihte PlanHatasi ile reddeder (mesajı Türkçe).
 * Antigravity'nin Ayarlar kontrolü bunu çağırır; doğrulama src/core/planlayici.ts tercihiDogrula.
 */
export async function planKaydet(plan: PlanTercihi | null): Promise<void> {
  const yeni: Ayarlar = { ...durum.ayarlar };
  if (plan) yeni.plan = tercihiDogrula(plan);
  else delete yeni.plan;
  // Program değiştiyse yeni döngü bugün başlar: deload haftası yeni programın deloadHer değerine göre sayılır.
  if (aktifProgram(yeni).id !== PROGRAM.id) yeni.programBaslangic = bugunISO();
  durum.ayarlar = yeni;
  programiYenile();
  ciz();
  await yaz('ayarlar/genel', durum.ayarlar as Record<string, unknown>);
}

const seansId = () => `${durum.tarih}_${durum.gunId}`;
const aktifSeans = (): Seans | undefined => durum.seanslar.find(s => s.id === seansId());

function haftaBilgisi(): { hafta: number | null; deload: boolean } {
  const b = durum.ayarlar.programBaslangic;
  if (!b) return { hafta: null, deload: false };
  const hafta = haftaNo(b, durum.tarih);
  return { hafta, deload: deloadHaftasiMi(hafta, PROGRAM.deloadHer) };
}

/* ---------------- yardımcılar ---------------- */

const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const kgYaz = (kg: number | null | undefined) => kg == null ? '—' : String(kg).replace('.', ',');
const sayi = (s: string) => { const n = parseFloat(s.replace(',', '.')); return Number.isFinite(n) ? n : NaN; };

const KAS_AD: Record<Kas, string> = {
  gogus: 'Göğüs', sirt: 'Orta sırt', kanat: 'Kanat', trapez: 'Trapez', bel: 'Bel', on_omuz: 'Ön omuz', yan_omuz: 'Yan omuz',
  arka_omuz: 'Arka omuz', on_kol: 'Ön kol (biceps)', arka_kol: 'Arka kol (triceps)', onkol: 'Bilek/önkol', on_bacak: 'Ön bacak',
  arka_bacak: 'Arka bacak', kalca: 'Kalça', baldir: 'Baldır', karin: 'Karın', kardiyo: 'Kardiyo',
};

const DURUM_ETIKET: Record<Oneri['durum'], string> = {
  artir: 'Kilo artır', koru: 'Aynı kilo', dusur_onerisi: 'Düşürmeyi düşün', kalibrasyon: 'İlk seans', serbest: 'Serbest', deload: 'Dinlenme haftası',
};

function hedefMetni(slot: Slot): string {
  return slot.bloklar.map(b => {
    const t = b.hedef.tip === 'sure' ? `${b.hedef.dakika} dk`
      : `${b.setSayisi}×${b.tekrar ? (b.tekrar.min === b.tekrar.max ? b.tekrar.min : `${b.tekrar.min}-${b.tekrar.max}`) : 'max'}`;
    const h = b.hedef.tip === 'rir' ? ` · cepte ${b.hedef.min === b.hedef.max ? b.hedef.min : `${b.hedef.min}-${b.hedef.max}`}`
      : b.hedef.tip === 'tukenis' ? ' · tükeniş' : '';
    const tur = b.tur === 'drop' ? ` · ${b.dropSayisi ?? 1} drop` : b.tur === 'cheat' ? ' · cheat' : '';
    return t + h + tur;
  }).join(' + ');
}

function bildir(m: string) {
  durum.bildirim = m; ciz();
  setTimeout(() => { if (durum.bildirim === m) { durum.bildirim = ''; durum.geriAl = null; ciz(); } }, durum.geriAl ? 6000 : 3500);
}

/* ---------------- kullanıcı adı ve yerel veri katmanı ---------------- */

let aktifAbonelikKapat: (() => void) | null = null;
let yazmaKuyrugu: Promise<unknown> = Promise.resolve();

function yaz(yol: string, veri: Record<string, unknown> | null): Promise<void> {
  const k = durum.kullanici;
  if (!k) return Promise.resolve();
  const is = yazmaKuyrugu.then(() => kullaniciVerisiYaz(k.id, yol, veri));
  yazmaKuyrugu = is.catch(() => undefined);
  return is.catch((e: any) => {
    durum.dbDurum = 'cevrimdisi';
    bildir(`Kaydedilemedi (${e?.message ?? 'depolama hatası'}). Depolama dolu ya da kapalı olabilir; yedek al.`);
  });
}

function kullaniciEtkinlestir(adGirdisi: string) {
  const temizAd = adGirdisi.trim().slice(0, 28);
  const id = kullaniciAnahtari(temizAd);
  if (!gecerliKullaniciMi(id)) {
    bildir('En az 2 harf veya rakam içeren bir kullanıcı adı yaz.');
    return;
  }
  const bilgi: KullaniciBilgisi = { id, ad: temizAd };
  const ayniKisi = durum.kullanici?.id === bilgi.id;
  kullaniciHatirla(bilgi);
  if (!ayniKisi) {
    aktifAbonelikKapat?.();
    durum.kullanici = bilgi;
    durum.seanslar = [];
    durum.ayarlar = {};
    durum.planTaslak = null;
    durum.ipucuAcik = null;
    programiYenile();
    durum.taslak = {};
    durum.acikSlot = undefined;
    durum.dbDurum = 'bekliyor';
    baglantiyiBaslat(bilgi);
  }
  sekmeyeGec('ana');
}

function baglantiyiBaslat(bilgi: KullaniciBilgisi) {
  aktifAbonelikKapat?.();
  aktifAbonelikKapat = kullaniciBaglantisiAc(bilgi, {
    seanslarGeldi: seanslar => { durum.seanslar = seanslar; ciz(); },
    ayarlarGeldi: ayarlar => { durum.ayarlar = ayarlar; if (durum.ayarAcik !== 'plan') durum.planTaslak = null; programiYenile(); ciz(); },
    hazirOldu: () => { if (durum.dbDurum !== 'hazir') { durum.dbDurum = 'hazir'; ciz(); } },
    hataOldu: () => { durum.dbDurum = 'cevrimdisi'; ciz(); },
  });
}

/* ---------------- açık hareket ---------------- */

function setSayisi(slot: Slot, hareketId: string, deload: boolean): number {
  const h = HAREKET_HARITASI[hareketId];
  if (h?.yuk === 'sure') return 1;
  const ilk = slot.bloklar[0]!;
  return Math.max(1, deload ? Math.ceil(ilk.setSayisi / 2)
    : slot.bloklar.filter(b => b.tur === 'normal' || b.tur === 'cheat').reduce((t, b) => t + b.setSayisi, 0));
}

function slotBittiMi(slot: Slot, seans: Seans | undefined, deload: boolean): boolean {
  const kayitli = seans?.setler.filter(s => s.slotId === slot.id && s.tur === 'normal') ?? [];
  const hId = kayitli[0]?.hareketId ?? durum.secimler[slot.id] ?? slot.hareketId;
  return kayitli.length >= setSayisi(slot, hId, deload);
}

function acikSlotId(): string | null {
  if (durum.acikSlot !== undefined) return durum.acikSlot;
  const gun = PROGRAM.gunler.find(g => g.id === durum.gunId)!;
  const { deload } = haftaBilgisi();
  const seans = aktifSeans();
  return gun.slotlar.find(s => !slotBittiMi(s, seans, deload))?.id ?? null;
}

/* ---------------- seans işlemleri ---------------- */

function seansiYaz(seans: Seans) {
  const i = durum.seanslar.findIndex(s => s.id === seans.id);
  if (i >= 0) durum.seanslar[i] = seans; else durum.seanslar.push(seans);
  ciz();
  const { id, ...govde } = seans;
  return yaz(`seanslar/${id}`, govde as unknown as Record<string, unknown>);
}

function setKaydet(slot: Slot, hareketId: string, sira: number, alan: { kg?: number; tekrar?: number; dakika?: number; rir?: number }) {
  const { deload } = haftaBilgisi();
  const eski = aktifSeans();
  const seans: Seans = eski
    ? { ...eski, setler: [...eski.setler] }
    : { id: seansId(), tarih: durum.tarih, programId: PROGRAM.id, gunId: durum.gunId, deload, setler: [] };
  const onceki = durum.seanslar.filter(s => s.tarih <= seans.tarih);
  const gecmisVar = e1rmGecmisi(hareketId, onceki).length > 0;
  const kayit: SetKaydi = { slotId: slot.id, hareketId, sira, kg: alan.kg ?? 0, tekrar: alan.tekrar ?? 0, tur: 'normal', ...(alan.dakika ? { dakika: alan.dakika } : {}), ...(alan.rir !== undefined ? { rir: alan.rir } : {}) };
  const j = seans.setler.findIndex(s => s.slotId === slot.id && s.sira === sira && s.tur === 'normal');
  if (j >= 0) seans.setler[j] = kayit; else seans.setler.push(kayit);
  durum.acikSlot = slot.id;
  seansiYaz(seans);
  if (gecmisVar && kayit.kg > 0 && kayit.tekrar > 0 && rekorMu(hareketId, kayit.kg, kayit.tekrar, onceki)) {
    bildir(`Yeni rekor: ${HAREKET_HARITASI[hareketId]?.ad} ${kgYaz(kayit.kg)} kg × ${kayit.tekrar}`);
  } else {
    sonrakiSetOnerisi(slot, hareketId, sira, kayit, gecmisVar);
  }
}

/** K4 (kayıt yoksa ilk kilo bulma, en çok 3 deneme) ve K5 (1. setten sonra seans içi düzeltme). */
function sonrakiSetOnerisi(slot: Slot, hareketId: string, sira: number, kayit: SetKaydi, gecmisVar: boolean) {
  const blok = slot.bloklar.find(b => b.tur === 'normal' && b.tekrar);
  const h = HAREKET_HARITASI[hareketId];
  if (!blok?.tekrar || !h || h.yuk === 'sure' || h.yuk === 'vucut' || !(kayit.kg > 0 && kayit.tekrar > 0)) return;
  const ortak = { kg: kayit.kg, tekrar: kayit.tekrar, ...(kayit.rir !== undefined ? { rir: kayit.rir } : {}), aralik: blok.tekrar, adim: kiloAdimi(h), altMakine: h.altMakine };
  const sonraki = `${slot.id}_${sira + 1}`;
  let yeni: number | null = null; let mesaj = '';
  if (!gecmisVar && sira <= 3) {
    const r = ilkKiloBul({ ...ortak, deneme: sira });
    if (r.durum === 'bulundu') { bildir(`Kilonu buldun: ${kgYaz(r.kg)} kg`); return; }
    if (r.kg !== kayit.kg) { yeni = r.kg; mesaj = `Sıradaki deneme: ${kgYaz(r.kg)} kg`; }
  } else if (gecmisVar && sira === 1) {
    const nk = setIciDuzeltme(ortak);
    if (nk !== kayit.kg) { yeni = nk; mesaj = `Sıradaki set için ${kgYaz(nk)} kg öneriyorum`; }
  }
  if (yeni !== null) {
    durum.taslak[sonraki] = { kg: String(yeni), tekrar: durum.taslak[sonraki]?.tekrar ?? '' };
    bildir(mesaj);
  }
}

function setSil(slotId: string, sira: number) {
  const s = aktifSeans(); if (!s) return;
  const kayit = s.setler.find(x => x.slotId === slotId && x.sira === sira && x.tur === 'normal');
  const slot = PROGRAM.gunler.flatMap(g => g.slotlar).find(x => x.id === slotId);
  durum.acikSlot = slotId;
  seansiYaz({ ...s, setler: s.setler.filter(x => x !== kayit) });
  if (kayit && slot) { durum.geriAl = { slot, kayit }; bildir(`${sira}. set silindi.`); }
}

function gunuAc(iso: string) {
  durum.tarih = iso; durum.gunId = varsayilanGun(); durum.taslak = {}; durum.acikSlot = undefined; durum.giris = null;
}

function gunuBitir() {
  const { deload } = haftaBilgisi();
  const eski = aktifSeans();
  const seans: Seans = eski ? { ...eski, bitti: true }
    : { id: seansId(), tarih: durum.tarih, programId: PROGRAM.id, gunId: durum.gunId, deload, setler: [], bitti: true };
  durum.giris = null; durum.detay = null;
  durum.sekme = 'takvim'; durum.sonBant = 'takvim'; durum.takvimAy = durum.tarih.slice(0, 7); durum.tikAnim = durum.tarih;
  seansiYaz(seans);
  window.scrollTo(0, 0);
  const iso = durum.tarih;
  setTimeout(() => { if (durum.tikAnim === iso) durum.tikAnim = null; }, 1800);
}

/* ---------------- çizim ---------------- */

const kok = document.getElementById('uygulama')!;
const elleGirilen = new Map<string, string>();
const YONETILEN = new Set(['tarih', 'gelisimSec']);
let animKilit = false;
let bekleyenCiz = false;
let sayfaGirisAnim = false;

function ciz() {
  if (animKilit) { bekleyenCiz = true; return; }
  const odak = document.activeElement as HTMLInputElement | null;
  const odakId = odak?.id; const secim = odak && 'selectionStart' in odak ? [odak.selectionStart, odak.selectionEnd] : null;
  const videoAnahtar = (v: Element) => `${v.className}|${v.getAttribute('src')}`;
  const eskiVideolar = new Map([...kok.querySelectorAll('video')].map(v => [videoAnahtar(v), v]));

  kok.dataset.sekme = durum.sekme;

  kok.innerHTML = `
    ${ustBar()}
    <main>${durum.sekme === 'kisi' ? girisEkrani() : durum.sekme === 'ana' ? anaEkran() : durum.sekme === 'bugun' ? bugun() : durum.sekme === 'takvim' ? takvim() : durum.sekme === 'gelisim' ? gelisim() : ayarlar()}</main>
    ${durum.sekme === 'bugun' && durum.giris && !durum.detay ? girisPaneli(durum.giris) : ''}
    ${durum.detay ? detayPaneli(durum.detay) : ''}
    ${durum.bildirim ? `<div class="bildirim" role="status">${esc(durum.bildirim)}${durum.geriAl ? ' <button class="geri-al" data-gerial="1">Geri al</button>' : ''}</div>` : ''}`;

  for (const yeni of kok.querySelectorAll<HTMLVideoElement>('video')) {
    const eski = eskiVideolar.get(videoAnahtar(yeni)) as HTMLVideoElement | undefined;
    if (eski) {
      eskiVideolar.delete(videoAnahtar(yeni));
      yeni.replaceWith(eski);
      eski.muted = true;
      if (eski.paused) eski.play().catch(() => undefined);
    } else {
      yeni.muted = true;
      yeni.play().catch(() => undefined);
    }
  }
  for (const [id, deger] of elleGirilen) {
    const el = document.getElementById(id) as HTMLInputElement | null;
    if (el) el.value = deger; else elleGirilen.delete(id);
  }
  if (odakId) {
    const el = document.getElementById(odakId) as HTMLInputElement | null;
    if (el) { el.focus(); if (secim && el.setSelectionRange && secim[0] != null) try { el.setSelectionRange(secim[0], secim[1]!); } catch { /* yoksay */ } }
  }
  sayfaGirisAnim = false;
}

const GUN_ODAK: Record<string, string> = {
  pzt: 'İtiş 1', sal: 'Çekiş 1', car: 'Bacak', cum: 'İtiş 2', cmt: 'Çekiş 2',
};

const IKON = {
  antrenman: `<svg class="ikon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="square" aria-hidden="true"><path d="M4 9v6M7 6v12M17 6v12M20 9v6M7 12h10"/></svg>`,
  gelisim: `<svg class="ikon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="square" aria-hidden="true"><path d="M4 19V5M4 19h16"/><path d="M7 15l4-4 3 3 5-6"/></svg>`,
  ayarlar: `<svg class="ikon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="square" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/><circle cx="9" cy="7" r="2" fill="var(--yuzey)"/><circle cx="15" cy="12" r="2" fill="var(--yuzey)"/><circle cx="10" cy="17" r="2" fill="var(--yuzey)"/></svg>`,
  tik: `<svg class="ikon" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="square" aria-hidden="true"><path d="M4.5 10.5l3.5 3.5 7.5-8"/></svg>`,
  sil: `<svg class="ikon" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15"/></svg>`,
  takvim: `<svg class="ikon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="square" aria-hidden="true"><rect x="4" y="5" width="16" height="15"/><path d="M4 10h16M9 3v4M15 3v4"/></svg>`,
  geri: `<svg class="ikon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>`,
  ileri: `<svg class="ikon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>`,
  kalem: `<svg class="ikon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="square" aria-hidden="true"><path d="M5 19l1-4L16 5l3 3L9 18z"/></svg>`,
  ok: `<svg class="ikon liste-ok" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="square" aria-hidden="true"><path d="M7.5 4.5L13 10l-5.5 5.5"/></svg>`,
  soru: `<svg class="ikon-soru" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="6.5"/><path d="M6.2 6.2a1.9 1.9 0 0 1 3.6.7c0 1.2-1.8 1.4-1.8 2.5"/><circle cx="8" cy="11.8" r=".45" fill="currentColor" stroke="none"/></svg>`,
};

function ipucuBtn(anahtar: string, etiket: string, uyari = false): string {
  const acik = durum.ipucuAcik === anahtar;
  return `<button type="button" class="ipucu-btn ${acik ? 'acik' : ''} ${uyari ? 'uyari' : ''}" data-ipucu="${anahtar}" aria-expanded="${acik}" aria-label="${esc(etiket)} hakkında bilgi">${IKON.soru}</button>`;
}

function ipucuKutu(anahtar: string, metinler: string[]): string {
  if (durum.ipucuAcik !== anahtar || !metinler.length) return '';
  return `<div class="ipucu-kutu" role="note">${metinler.map(m => `<p>${esc(m)}</p>`).join('')}</div>`;
}

function kisiRozeti(ekSinif = '') {
  if (!durum.kullanici) return '';
  return `<button class="kisi-rozet ${ekSinif}" data-kisi-ac="1" aria-label="Aktif kullanıcı: ${esc(durum.kullanici.ad)}. Giriş ekranına dönmek için dokun.">
    <i class="kisi-nokta" aria-hidden="true"></i><span>${esc(durum.kullanici.ad)}</span>
  </button>`;
}

/** Siteye girildiğinde ilk karşılayan tam ekran Giriş Ekranı -> seçim sonrası Ana Menüye geçer. */
function girisEkrani() {
  const gecmis = gecmisKullanicilariOku();
  return `<section class="giris-kapisi" aria-label="Giriş ekranı">
    <div class="giris-kapisi-arka">
      <video src="g/v/bench_press.mp4" autoplay muted loop playsinline preload="metadata" aria-hidden="true"></video>
    </div>
    <div class="kisi-kart">
      <span class="kisi-ust-etiket">Spor Takip</span>
      <h1>Giriş</h1>
      <p class="kisi-aciklama">Üyelik veya şifre gerekmez. Kendi ağırlıkların ve ilerlemen seçtiğin kullanıcı adıyla kaydedilir.</p>
      ${gecmis.length ? `<div class="kisi-kayitlilar" aria-label="Kayıtlı kullanıcılar">${gecmis.map(k =>
        `<button type="button" class="kisi-secim-btn ${durum.kullanici?.id === k.id ? 'aktif' : ''}" data-kisi-sec="${esc(k.ad)}">
          <span class="kisi-secim-sol"><i class="kisi-nokta" aria-hidden="true"></i><span>${esc(k.ad)}</span></span>
          <span class="kisi-secim-sag">Ana menü ${IKON.ileri}</span>
        </button>`,
      ).join('')}</div>
      <div class="kisi-ayirici">farklı kullanıcı adı</div>` : ''}
      <form id="kisiForm" class="kisi-form">
        <input id="kisiAdGiris" class="kisi-giris" type="text" maxlength="24" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="Kullanıcı adı (ör. ayse)" aria-label="Kullanıcı adı">
        <button type="submit" class="kisi-basla">Ana menüye geç ${IKON.ileri}</button>
      </form>
      <a class="kisi-yasal" href="aydinlatma.html">Aydınlatma metni</a>
    </div>
  </section>`;
}

function ustBar() {
  if (durum.sekme === 'kisi' || durum.sekme === 'ana') return '';
  const { hafta, deload } = haftaBilgisi();
  return `<header class="ust">
    <button class="ev" data-sekme="ana" aria-label="Geri">${IKON.geri}</button>
    <div class="ust-sag">
      <span class="alt">${hafta ? `${String(hafta).padStart(2, '0')}. HAFTA${deload ? ' · DİNLENME' : ''}` : ''}</span>
      ${kisiRozeti()}
    </div>
  </header>`;
}

const SEKMELER: [MenuSekme, string, string][] = [
  ['bugun', 'Antrenman', IKON.antrenman],
  ['takvim', 'Takvim', IKON.takvim],
  ['gelisim', 'Gelişim', IKON.gelisim],
  ['ayarlar', 'Ayarlar', IKON.ayarlar],
];

const GIRIS_GORSEL: Record<MenuSekme, string> = {
  bugun: 'g/v/bench_press.mp4',
  takvim: 'g/giris/takvim.jpg',
  gelisim: 'g/giris/gelisim.jpg',
  ayarlar: 'g/giris/ayarlar.jpg',
};

const AY_ADI = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];

function girisEtiketi(k: MenuSekme): string {
  if (k === 'bugun') {
    const g = PROGRAM.gunler.find(x => x.haftaGunu === haftaGunu(bugunISO()));
    return g ? ((PROGRAM.id === 'split5' ? GUN_ODAK[g.id] : undefined) ?? g.ad.split(' · ')[1] ?? '') : 'Dinlenme günü';
  }
  if (k === 'takvim') { const d = bugunISO(); return `${Number(d.slice(8))} ${AY_ADI[Number(d.slice(5, 7)) - 1]}`; }
  if (k === 'gelisim') return `${durum.seanslar.length} seans`;
  return durum.kullanici ? durum.kullanici.ad : 'Program';
}

function arkaMedya(dosya: string) {
  return /\.(mp4|webm)$/i.test(dosya)
    ? `<video class="giris-video" src="${dosya}" autoplay muted loop playsinline preload="metadata"></video>`
    : `<img src="${dosya}" alt="">`;
}

function sayfaVitrini(k: 'takvim' | 'gelisim' | 'ayarlar', baslik: string, etiket: string) {
  return `<div class="sayfa-vitrin" data-vitrin="${k}">
    ${arkaMedya(GIRIS_GORSEL[k])}
    <div class="sayfa-vitrin-baslik">
      <h1>${esc(baslik)}</h1>
      <span class="sayfa-vitrin-etiket">${esc(etiket)}</span>
    </div>
  </div>`;
}

function anaEkran() {
  return `<div class="ana-sarmal">
    ${kisiRozeti('ana-kisi')}
    <section class="ana-ekran">${SEKMELER.map(([k, ad, ikon], i) => `
      <button class="giris-bant ${i % 2 ? 'sag' : ''}" data-acilis="${k}" aria-label="${ad}">
        <span class="giris-gorsel">${arkaMedya(GIRIS_GORSEL[k])}</span>
        <span class="giris-kart">
          <span class="giris-etiket">${esc(girisEtiketi(k))}</span>
          <span class="giris-baslik">${ikon}${ad}</span>
        </span>
      </button>`).join('')}
    </section>
  </div>`;
}

/* ---------------- kesintisiz ortak görsel geçişi (View Transitions + FLIP yedeği) ---------------- */

function bantEtiketle(odakSekme: MenuSekme) {
  const bantlar = [...kok.querySelectorAll<HTMLElement>('.giris-bant')];
  const secilenIdx = bantlar.findIndex(b => b.dataset.acilis === odakSekme);
  if (secilenIdx < 0) return;
  bantlar.forEach((b, i) => {
    if (i === secilenIdx) {
      b.querySelector<HTMLElement>('.giris-gorsel')?.style.setProperty('view-transition-name', 'ortak-vitrin');
      b.querySelector<HTMLElement>('.giris-kart')?.style.setProperty('view-transition-name', 'secilen-kart');
    } else if (i < secilenIdx) {
      b.style.setProperty('view-transition-name', `perde-ust-${i}`);
    } else {
      b.style.setProperty('view-transition-name', `perde-alt-${i}`);
    }
  });
}

function hedefVitrinBul(): HTMLElement | null {
  return kok.querySelector<HTMLElement>('.odak-gorsel, .sayfa-vitrin');
}

function vtTemizle() {
  delete document.documentElement.dataset.vt;
  for (const el of kok.querySelectorAll<HTMLElement>('[style*="view-transition-name"]')) {
    el.style.removeProperty('view-transition-name');
  }
}

function durumDegistir(k: Sekme, giristen: boolean) {
  sayfaGirisAnim = true;
  if (k !== 'ana' && k !== 'kisi') durum.sonBant = k;
  durum.sekme = k;
  durum.detay = null;
  durum.giris = null;
  durum.planTaslak = null;
  durum.ipucuAcik = null;
  if (k === 'bugun' && giristen && durum.tarih !== bugunISO()) gunuAc(bugunISO());
  if (k === 'takvim') durum.takvimAy = durum.tarih.slice(0, 7);
}

function sekmeyeGec(k: Sekme, giristen = false) {
  if (k === durum.sekme) return;
  const azHareket = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const eskiSekme = durum.sekme;
  const vtDestek = typeof (document as any).startViewTransition === 'function';

  if (azHareket || animKilit) {
    durumDegistir(k, giristen);
    ciz();
    window.scrollTo(0, 0);
    return;
  }

  // Giriş Ekranı <-> Ana Menü geçişi: yumuşak sahne açılışı
  if (vtDestek && (eskiSekme === 'kisi' || k === 'kisi')) {
    vtTemizle();
    document.documentElement.dataset.vt = eskiSekme === 'kisi' ? 'ac' : 'kapat';
    const vt = (document as any).startViewTransition(() => {
      durumDegistir(k, giristen);
      ciz();
      window.scrollTo(0, 0);
    });
    animKilit = true;
    const kilidiAc = () => {
      if (!animKilit) return;
      animKilit = false;
      vtTemizle();
      if (bekleyenCiz) { bekleyenCiz = false; ciz(); }
    };
    const emniyet = setTimeout(kilidiAc, 600);
    Promise.resolve(vt.finished).catch(() => undefined).finally(() => {
      clearTimeout(emniyet);
      kilidiAc();
    });
    return;
  }

  // Ana Menü <-> İç Sayfa: seçilen görsel kaybolmadan hedef vitrine dönüşür, diğer bantlar perde gibi ayrılır.
  if (vtDestek && (eskiSekme === 'ana' || k === 'ana')) {
    const ortakBant = (eskiSekme === 'ana' ? k : eskiSekme) as MenuSekme;
    vtTemizle();
    document.documentElement.dataset.vt = eskiSekme === 'ana' ? 'ac' : 'kapat';
    if (eskiSekme === 'ana') {
      bantEtiketle(ortakBant);
    } else {
      hedefVitrinBul()?.style.setProperty('view-transition-name', 'ortak-vitrin');
    }

    const vt = (document as any).startViewTransition(() => {
      durumDegistir(k, giristen);
      ciz();
      window.scrollTo(0, 0);
      if (k === 'ana') {
        bantEtiketle(ortakBant);
      } else {
        hedefVitrinBul()?.style.setProperty('view-transition-name', 'ortak-vitrin');
      }
    });

    animKilit = true;
    const kilidiAc = () => {
      if (!animKilit) return;
      animKilit = false;
      vtTemizle();
      if (bekleyenCiz) { bekleyenCiz = false; ciz(); }
    };
    const emniyet = setTimeout(kilidiAc, 650);
    Promise.resolve(vt.finished).catch(() => undefined).finally(() => {
      clearTimeout(emniyet);
      kilidiAc();
    });
    return;
  }

  if (eskiSekme === 'kisi' || k === 'kisi') {
    durumDegistir(k, giristen);
    ciz();
    window.scrollTo(0, 0);
    return;
  }

  // FLIP yedeği (View Transitions olmayan tarayıcılar için kesintisiz GPU dönüşümü):
  const kaynakEl = eskiSekme === 'ana'
    ? kok.querySelector<HTMLElement>(`.giris-bant[data-acilis="${k}"] .giris-gorsel`)
    : hedefVitrinBul();
  const ilk = kaynakEl?.getBoundingClientRect();

  durumDegistir(k, giristen);
  ciz();
  window.scrollTo(0, 0);

  const hedefEl = k === 'ana'
    ? kok.querySelector<HTMLElement>(`.giris-bant[data-acilis="${eskiSekme}"] .giris-gorsel`)
    : hedefVitrinBul();
  const son = hedefEl?.getBoundingClientRect();
  if (ilk && son && hedefEl && son.width > 0 && son.height > 0) {
    const dx = ilk.left - son.left;
    const dy = ilk.top - son.top;
    const sx = ilk.width / son.width;
    const sy = ilk.height / son.height;
    hedefEl.animate(
      [
        { transformOrigin: 'top left', transform: `translate3d(${dx}px, ${dy}px, 0) scale(${sx}, ${sy})` },
        { transformOrigin: 'top left', transform: 'none' },
      ],
      { duration: 500, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
    );
  }
}

/* ---------------- sayfalar ---------------- */

function gunBittiMi(iso: string): boolean {
  // Başka programdan kalan seansın slotları bu programda yok: yalnız "Günü bitir" işaretine bakılır.
  return durum.seanslar.some(s => s.tarih === iso && (s.bitti
    || (s.programId === PROGRAM.id
      && (PROGRAM.gunler.find(g => g.id === s.gunId)?.slotlar.every(sl => slotBittiMi(sl, s, !!s.deload)) ?? false))));
}

function takvim() {
  const [y, a] = durum.takvimAy.split('-').map(Number) as [number, number];
  const ilk = new Date(y, a - 1, 1);
  const bosluk = (ilk.getDay() + 6) % 7;
  const gunSay = new Date(y, a, 0).getDate();
  const bugun = bugunISO();
  const programGunleri = new Set(PROGRAM.gunler.map(g => g.haftaGunu));
  const bitenToplam = durum.seanslar.filter(s => s.tarih.startsWith(durum.takvimAy) && gunBittiMi(s.tarih)).length;
  const hucreler: string[] = Array.from({ length: bosluk }, () => '<span class="takvim-bos"></span>');
  for (let g = 1; g <= gunSay; g++) {
    const iso = `${y}-${String(a).padStart(2, '0')}-${String(g).padStart(2, '0')}`;
    const bitti = gunBittiMi(iso);
    const cls = ['takvim-gun', iso === bugun ? 'bugun' : '', iso === durum.tarih ? 'secili' : '',
      programGunleri.has(haftaGunu(iso)) ? 'program' : '', bitti ? 'bitti' : '', durum.tikAnim === iso ? 'yeni-tik' : ''].filter(Boolean).join(' ');
    hucreler.push(`<button class="${cls}" data-takvim-gun="${iso}" aria-label="${g} ${AY_ADI[a - 1]}${bitti ? ', tamamlandı' : ''}">
      <span class="takvim-no">${g}</span>${bitti ? `<svg class="takvim-tik" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>` : ''}</button>`);
  }
  return `${sayfaVitrini('takvim', 'Takvim', `${bitenToplam} gün tamam`)}
    <div class="${sayfaGirisAnim ? 'icerik-akis' : ''}">
      <div class="takvim-ust">
        <button class="takvim-ok" data-ay="-1" aria-label="Önceki ay">${IKON.geri}</button>
        <h2>${AY_ADI[a - 1]} ${y}</h2>
        <button class="takvim-ok" data-ay="1" aria-label="Sonraki ay">${IKON.ileri}</button>
      </div>
      <div class="takvim-izgara">
        ${['P', 'S', 'Ç', 'P', 'C', 'C', 'P'].map(x => `<span class="takvim-hg">${x}</span>`).join('')}
        ${hucreler.join('')}
      </div>
    </div>`;
}

function bugun() {
  const gun = PROGRAM.gunler.find(g => g.id === durum.gunId)!;
  const { deload } = haftaBilgisi();
  const seans = aktifSeans();
  const bugunHg = haftaGunu(durum.tarih);
  const toplam = gun.slotlar.length;
  const bitenSayisi = gun.slotlar.filter(s => slotBittiMi(s, seans, deload)).length;
  const aktifId = acikSlotId();
  const aktifIdx = aktifId ? gun.slotlar.findIndex(s => s.id === aktifId) : -1;

  const icerik = aktifIdx >= 0
    ? `${hareketOdak(gun.slotlar[aktifIdx]!, deload, seans)}
       <div class="odak-eylem">
         <button class="odak-giris" data-giris="${gun.slotlar[aktifIdx]!.id}">${IKON.kalem}<span>Set gir</span></button>
       </div>`
    : `<section class="gun-bitti">
         <div>
           <h2>${bitenSayisi >= toplam ? 'Antrenman tamamlandı' : 'Gün özeti'}</h2>
           <p class="ozet">${bitenSayisi}/${toplam} hareket bitti</p>
         </div>
         <div class="bitti-liste">${gun.slotlar.map((s, i) => {
           const hId = seans?.setler.find(x => x.slotId === s.id)?.hareketId ?? durum.secimler[s.id] ?? s.hareketId;
           const h = HAREKET_HARITASI[hId]!;
           const kayitli = seans?.setler.filter(x => x.slotId === s.id && x.tur === 'normal') ?? [];
           const top = setSayisi(s, hId, deload);
           const tam = kayitli.length >= top;
           const bilgi = h.yuk === 'sure' ? (kayitli[0]?.dakika ? `${kayitli[0].dakika} dk` : hedefMetni(s)) : `${kayitli.length}/${top} set`;
           return `<button class="bitti-satir ${tam ? 'tam' : ''}" data-ac="${s.id}">
             <span class="sira-no">${String(i + 1).padStart(2, '0')}</span>
             <span class="bitti-satir-ad">${esc(h.ad)}</span>
             <span class="bitti-satir-bilgi">${esc(bilgi)}</span>
             ${tam ? IKON.tik : IKON.ok}
           </button>`;
         }).join('')}</div>
         <div class="adim-alt"><button class="adim-geri" data-ac="${gun.slotlar[0]!.id}">İlk harekete dön</button>${seans?.bitti ? '' : '<button class="adim-devam" data-gunbitir="1">Günü bitir</button>'}</div>
       </section>`;

  const tarihMetni = durum.tarih === bugunISO() ? 'Bugün' : `${Number(durum.tarih.slice(8))} ${AY_ADI[Number(durum.tarih.slice(5, 7)) - 1]}`;
  return `
    <div class="gun-baslik">
      ${durum.tarih !== bugunISO() ? `<p class="gun-tarih">${tarihMetni} · ${GUN_ADI[bugunHg]}</p>` : ''}
      ${gun.haftaGunu !== bugunHg ? `<p class="ozet">Program günü değil · ${GUN_ADI[gun.haftaGunu]} antrenmanı</p>` : ''}
      <div class="adim-iz" style="--adim-n:${toplam}">${gun.slotlar.map((s, i) => `<button class="adim-parca ${i === aktifIdx ? 'aktif' : ''} ${slotBittiMi(s, seans, deload) ? 'bitti' : ''}" data-ac="${s.id}" aria-label="${i + 1}. hareket: ${esc(HAREKET_HARITASI[s.hareketId]?.ad ?? '')}"></button>`).join('')}</div>
    </div>
    ${deload ? `<p class="bilgi">Dinlenme haftası: kilolar son kilonun %70'i, setleri yarıya indir.</p>` : ''}
    ${icerik}`;
}

let adAcilis: string | null = null;
function hareketeGec(id: string | null, yon: 'ileri' | 'geri') {
  durum.acikSlot = id; durum.giris = null; adAcilis = id;
  kok.dataset.yon = yon;
  ciz(); window.scrollTo(0, 0);
  setTimeout(() => { if (adAcilis === id) { adAcilis = null; delete kok.dataset.yon; } }, 900);
}

function hareketOdak(slot: Slot, deload: boolean, seans?: Seans) {
  const secenekler = [slot.hareketId, ...(slot.alternatifler ?? [])];
  const hId = durum.secimler[slot.id] ?? seans?.setler.find(s => s.slotId === slot.id)?.hareketId ?? slot.hareketId;
  const h = HAREKET_HARITASI[hId]!;
  const kayitli = seans?.setler.filter(s => s.slotId === slot.id && s.tur === 'normal') ?? [];
  const toplamSet = setSayisi(slot, hId, deload);
  const video = videoAdresi(h);
  const gorsel = gorselAdresleri(h)[0];
  const ilk = slot.bloklar[0]!;
  const tekrar = ilk.hedef.tip === 'sure' ? `${ilk.hedef.dakika} dk`
    : ilk.tekrar ? `${ilk.tekrar.min === ilk.tekrar.max ? ilk.tekrar.min : `${ilk.tekrar.min}-${ilk.tekrar.max}`} tekrar` : 'max tekrar';
  return `<section class="odak">
    <button class="odak-gorsel" data-detay="${hId}" aria-label="${esc(h.ad)} nasıl yapılır">${video
      ? `<video class="odak-video" src="${esc(video)}" autoplay muted loop playsinline preload="auto" aria-hidden="true"></video>`
      : gorsel ? `<img src="${gorsel}" alt="">` : ''}</button>
    <h2 class="odak-ad ${adAcilis === slot.id ? 'acilis' : ''}" aria-label="${esc(h.ad)}">${[...h.ad].map((c, i) => `<span style="--h:${i}" aria-hidden="true">${c === ' ' ? '&nbsp;' : esc(c)}</span>`).join('')}</h2>
    <p class="odak-set">${h.yuk === 'sure' ? tekrar : `${toplamSet} set · ${tekrar}`}</p>
    ${h.yuk === 'sure' ? '' : `<div class="set-kutular" aria-label="${kayitli.length}/${toplamSet} set girildi">${Array.from({ length: toplamSet }, (_, i) => `<i class="${kayitli.some(s => s.sira === i + 1) ? 'dolu' : ''}"></i>`).join('')}</div>`}
    ${secenekler.length > 1 ? `<div class="secenek">${secenekler.map(id => `<button data-sec="${slot.id}" data-id="${id}" class="${id === hId ? 'aktif' : ''}">${esc(HAREKET_HARITASI[id]!.ad)}</button>`).join('')}</div>` : ''}
  </section>`;
}

function gunSlotlari() { return PROGRAM.gunler.find(g => g.id === durum.gunId)!.slotlar; }
function sonrakiSlot(id: string) { const s = gunSlotlari(); return s[s.findIndex(x => x.id === id) + 1]; }
function oncekiSlot(id: string) { const s = gunSlotlari(); const i = s.findIndex(x => x.id === id); return i > 0 ? s[i - 1] : undefined; }

function girisPaneli(slotId: string) {
  const slot = PROGRAM.gunler.flatMap(g => g.slotlar).find(s => s.id === slotId); if (!slot) return '';
  const { deload } = haftaBilgisi();
  return `<div class="perde" data-giris-kapat="1"></div>
  <aside class="detay giris" role="dialog" aria-label="Set gir">
    <button class="kapat" data-giris-kapat="1" aria-label="Kapat">${IKON.sil}</button>
    ${slotKarti(slot, deload, aktifSeans())}
    ${sonrakiSlot(slot.id)
      ? `<button class="btn-ana giris-tamam" data-ac="${sonrakiSlot(slot.id)!.id}">Devam et ${IKON.ileri}</button>`
      : `<button class="btn-ana giris-tamam bitir" data-gunbitir="1">${IKON.tik} Günü bitir</button>`}
  </aside>`;
}

function rirGoster(v: string): string { return v === '' ? '—' : v === '4' ? '4+' : v; }

function rirSecici(anahtar: string, secili: string): string {
  return `<div class="rir-secim" role="group" aria-label="Cepte kaç tekrar kaldı">${['', '0', '1', '2', '3', '4'].map(n =>
    `<button type="button" class="plan-yog-btn ${secili === n ? 'aktif' : ''}" data-rir-sec="${anahtar}" data-deger="${n}" aria-pressed="${secili === n}">${rirGoster(n)}</button>`).join('')}</div>`;
}

function slotKarti(slot: Slot, deload: boolean, seans?: Seans) {
  const hId = durum.secimler[slot.id] ?? seans?.setler.find(s => s.slotId === slot.id)?.hareketId ?? slot.hareketId;
  const h = HAREKET_HARITASI[hId]!;
  const gecmis = durum.seanslar.filter(s => s.id !== seansId() && s.tarih <= durum.tarih);
  const o = oneriHesapla({ slot, hareket: h, program: PROGRAM, gecmis, deload });
  const kayitli = seans?.setler.filter(s => s.slotId === slot.id && s.tur === 'normal') ?? [];
  const sureli = h.yuk === 'sure';
  const ilkBlok = slot.bloklar[0]!;
  const toplamSet = setSayisi(slot, hId, deload);
  const bitti = kayitli.length >= toplamSet;

  const satirlar = Array.from({ length: Math.max(toplamSet, kayitli.length) }, (_, i) => {
    const sira = i + 1;
    const k = kayitli.find(s => s.sira === sira);
    const anahtar = `${slot.id}_${sira}`;
    const t = durum.taslak[anahtar];
    if (sureli) {
      return `<div class="set ${k ? 'tamam' : ''}"><span class="no">${sira}</span>
        <label class="alan"><input id="dk_${anahtar}" inputmode="decimal" value="${esc(t?.kg ?? (k?.dakika ?? ''))}" placeholder="${ilkBlok.hedef.tip === 'sure' ? ilkBlok.hedef.dakika : ''}" data-taslak="${anahtar}" data-alan="kg"><span>dk</span></label>
        <button class="tik" data-kaydet="${slot.id}" data-sira="${sira}" data-hareket="${hId}" data-sure="1" aria-label="${k ? 'Kayıtlı: değiştirmeden dokunursan silinir' : 'Kaydet'}" aria-pressed="${k ? 'true' : 'false'}">${IKON.tik}</button></div>`;
    }
    const oncekiSet = [...kayitli].filter(s => s.sira < sira).sort((a, b) => b.sira - a.sira)[0];
    const kgVal = t?.kg ?? (k ? String(k.kg) : oncekiSet ? String(oncekiSet.kg) : (o.kg != null ? String(o.kg) : ''));
    const tekrarPh = ilkBlok.tekrar ? (ilkBlok.tekrar.min === ilkBlok.tekrar.max ? ilkBlok.tekrar.min : `${ilkBlok.tekrar.min}-${ilkBlok.tekrar.max}`) : 'max';
    const kgBirimi = h.yuk === 'vucut' ? 'ek kg' : h.yuk === 'tek_el' ? 'kg/el' : 'kg';
    return `<div class="set ${k ? 'tamam' : ''}"><span class="no">${sira}</span>
      <label class="alan"><input id="kg_${anahtar}" inputmode="decimal" value="${esc(kgVal)}" placeholder="${h.yuk === 'vucut' ? '0' : '—'}" data-taslak="${anahtar}" data-alan="kg"><span>${kgBirimi}</span></label>
      <label class="alan"><input id="tk_${anahtar}" inputmode="numeric" value="${esc(t?.tekrar ?? (k ? String(k.tekrar) : ''))}" placeholder="${tekrarPh}" data-taslak="${anahtar}" data-alan="tekrar"><span>tekrar</span></label>
      <button type="button" class="alan rir-alan ${durum.rirAcik === anahtar ? 'acik' : ''}" data-rir-ac="${anahtar}" aria-expanded="${durum.rirAcik === anahtar}" aria-label="Cepte kaç tekrar kaldı"><b>${rirGoster(t?.rir ?? (k?.rir !== undefined ? String(k.rir) : ''))}</b><span>cepte</span></button>
      <button class="tik" data-kaydet="${slot.id}" data-sira="${sira}" data-hareket="${hId}" aria-label="${k ? 'Kayıtlı set: değiştirmeden dokunursan silinir' : 'Seti kaydet'}" aria-pressed="${k ? 'true' : 'false'}">${IKON.tik}</button>${durum.rirAcik === anahtar ? rirSecici(anahtar, t?.rir ?? (k?.rir !== undefined ? String(k.rir) : '')) : ''}</div>`;
  }).join('');

  return `<section class="giris-icerik ${bitti ? 'bitti' : ''}">
    <div class="kart-bas">
      <div class="kart-ad">
        <h2>${esc(h.ad)}</h2>
        <p class="hedef">${esc(hedefMetni(slot))}${slot.dinlenmeSn ? ` · ${slot.dinlenmeSn >= 120 ? `${kgYaz(slot.dinlenmeSn / 60)} dk` : `${slot.dinlenmeSn} sn`} dinlen` : ''}${slot.superset ? ' · süperset' : ''}</p>
      </div>
    </div>
    ${o.durum !== 'serbest' || o.kg != null ? `<div class="oneri d-${o.durum}">
      <div class="oneri-ust">
        <strong>${o.kg != null ? `${kgYaz(o.kg)} kg${h.yuk === 'tek_el' ? '/el' : ''}` : 'Serbest kilo'}</strong>
        <span class="oneri-durum">${DURUM_ETIKET[o.durum]}</span>
      </div>
      <p>${esc(o.gerekce)}</p>
      ${o.isinma.length ? `<p class="isinma">Isınma: ${o.isinma.map(kgYaz).join(' · ')} kg</p>` : ''}
    </div>` : ''}
    ${slot.not ? `<p class="not">${esc(slot.not)}</p>` : ''}
    ${slot.bloklar.filter(b => b.not).map(b => `<p class="not">${esc(b.not)}</p>`).join('')}
    <div class="setler">${satirlar}</div>
  </section>`;
}

const SILUET_YARI =
  'M 0,14 C 7,14 11,19 10.5,26 C 10,32 7.5,37 4.5,39 L 5.5,45 C 11,46 19,48 26,51 C 31,53 33,59 32.5,66 ' +
  'L 35.5,87 C 38.5,95 40,106 42,118 L 45,127 C 45.5,131 43,133 41,130 L 38.5,122 L 36,125 C 34.5,125 34.5,122 36,118 ' +
  'L 30.5,93 L 24,69 C 23.5,77 20,86 17.5,95 C 17,102 20,108 21,116 C 22,129 20,145 16.5,158 C 15.5,163 16,167 17,172 ' +
  'C 18.5,180 15.5,193 12.5,204 L 16.5,210 C 17,212 13,213 9,212 L 6.5,206 C 5.5,194 4.5,181 5.5,171 ' +
  'C 6.5,166 6,161 5.5,157 C 4.5,143 3,129 2,118 L 0,117';

const ON_KASLAR: [Kas, string][] = [
  ['trapez', 'M 5.5,45 C 10,46 16,48 21,50 L 14,52 L 5.5,49 Z'],
  ['on_omuz', 'M 21,50 C 26,51 29.5,54 29,60 C 27,63 23.5,64 21,61 C 19.5,58 19.5,53 21,50 Z'],
  ['yan_omuz', 'M 27.5,52 C 31.5,54 32.8,60 32.2,66 L 28.5,64 C 29,59 28.5,55 27.5,52 Z'],
  ['gogus', 'M 1.5,53 C 8,52 16,53 20.5,57 C 21.5,62 20,68 15,70 C 9.5,71.5 3.5,70.5 1.5,68 Z'],
  ['on_kol', 'M 24.5,66 C 28,65 31.5,67 32.5,73 C 33.5,79 33,85 30,87 C 27.5,86 26,79 24.5,66 Z'],
  ['onkol', 'M 31.5,90 C 34.5,89 37,93 38.5,102 C 39.5,109 40.5,115 38.5,117 C 36.5,116 34.5,108 32,98 Z'],
  ['karin', 'M 1.5,73 L 10.5,73.5 L 10,82 L 1.5,82 Z M 1.5,84 L 10,84 L 9.5,93 L 1.5,93 Z M 1.5,95 L 9.5,95 L 8,107 L 1.5,107 Z'],
  ['on_bacak', 'M 4.5,117 C 10,115 17,117 19.5,124 C 20.5,134 18.5,147 15,156 C 11,158 7.5,155 6.5,147 C 5,137 4,126 4.5,117 Z'],
];

const ARKA_KASLAR: [Kas, string][] = [
  ['trapez', 'M 1,45 L 6,45 C 11,46 17,48 21,50 L 16,59 L 9,68 L 1,73 Z'],
  ['arka_omuz', 'M 21,50 C 26,51 29.5,54 29,60 C 27.5,64 23,65 20.5,61 C 19.5,57 19.5,53 21,50 Z'],
  ['yan_omuz', 'M 27.5,52 C 31.5,54 32.8,60 32.2,66 L 28.5,64 C 29,59 28.5,55 27.5,52 Z'],
  ['sirt', 'M 1.5,62 L 14,59 L 15.5,72 L 10,80 L 1.5,81 Z'],
  ['kanat', 'M 15.5,64 C 20,65 23.5,69 22.5,76 C 21,84 18.5,91 15,96 L 10,86 C 12,78 14,71 15.5,64 Z'],
  ['bel', 'M 1.5,83 L 10,83 L 12.5,96 L 10.5,104 L 1.5,104 Z'],
  ['arka_kol', 'M 24.5,65 C 28.5,65 32,68 33.2,75 C 34,82 33.5,87 30,88 C 27,86 25.5,78 24.5,65 Z'],
  ['onkol', 'M 31.5,90 C 34.5,89 37,93 38.5,102 C 39.5,109 40.5,115 38.5,117 C 36.5,116 34.5,108 32,98 Z'],
  ['kalca', 'M 1.5,106 C 9,105 16.5,107 19.5,113 C 20.5,119 18.5,125 13,126 C 7.5,127 3,124 1.5,119 Z'],
  ['arka_bacak', 'M 4.5,127 C 10,127 16,126 18.5,131 C 19,140 17.5,150 14.5,157 C 10.5,158 7,155 6,147 C 4.5,139 4,132 4.5,127 Z'],
  ['baldir', 'M 7,168 C 11,166 15.5,168 16.5,175 C 17,183 14.5,191 11.5,196 C 9,195 7,188 6.5,180 C 6,174 6.2,170 7,168 Z'],
];

function kasDiyagrami(h: Hareket): string {
  const ana = new Set<Kas>(h.kaslar.ana);
  const yar = new Set<Kas>(h.kaslar.yardimci);
  if (ana.has('kardiyo')) {
    if (!ana.has('on_bacak')) yar.add('on_bacak');
    if (!ana.has('baldir')) yar.add('baldir');
  }
  const cls = (k: Kas) => ana.has(k) ? 'kas-bolge ana' : yar.has(k) ? 'kas-bolge yardimci' : 'kas-bolge';
  const cizParca = (liste: [Kas, string][]) => liste.map(([k, d]) =>
    `<path d="${d}" class="${cls(k)}"/><path d="${d}" class="${cls(k)}" transform="scale(-1, 1)"/>`,
  ).join('');

  return `<div class="kas-diyagram">
    <svg viewBox="0 0 320 228" role="img" aria-label="Çalışan kas grubu diyagramı">
      <text x="80" y="10" class="kas-etiket">ÖN</text>
      <g transform="translate(80, 0)">
        <path d="${SILUET_YARI}" class="kas-siluet"/>
        <path d="${SILUET_YARI}" class="kas-siluet" transform="scale(-1, 1)"/>
        <line x1="0" y1="14" x2="0" y2="214" class="kas-eksen"/>
        ${cizParca(ON_KASLAR)}
        ${ana.has('kardiyo') ? '<circle cx="0" cy="62" r="7" class="kas-bolge ana"/>' : ''}
      </g>
      <text x="240" y="10" class="kas-etiket">ARKA</text>
      <g transform="translate(240, 0)">
        <path d="${SILUET_YARI}" class="kas-siluet"/>
        <path d="${SILUET_YARI}" class="kas-siluet" transform="scale(-1, 1)"/>
        <line x1="0" y1="14" x2="0" y2="214" class="kas-eksen"/>
        ${cizParca(ARKA_KASLAR)}
      </g>
    </svg>
    <div class="kas-lejant">
      <span><i class="kas-nokta ana"></i>Ana: ${esc(h.kaslar.ana.map(k => KAS_AD[k]).join(', '))}</span>
      ${h.kaslar.yardimci.length ? `<span><i class="kas-nokta yardimci"></i>Yardımcı: ${esc(h.kaslar.yardimci.map(k => KAS_AD[k]).join(', '))}</span>` : ''}
    </div>
  </div>`;
}

function detayPaneli(id: string) {
  const h = HAREKET_HARITASI[id]; if (!h) return '';
  const g = gorselAdresleri(h);
  const anlatim = h.gorsel ? ANLATIMLAR[h.gorsel.fedbId] ?? [] : [];
  const hazirVideo = videoAdresi(h);
  return `<div class="perde" data-kapat="1"></div>
  <aside class="detay" role="dialog" aria-label="${esc(h.ad)}">
    <button class="kapat" data-kapat="1" aria-label="Kapat">${IKON.sil}</button>
    <h2>${esc(h.ad)}</h2>
    ${hazirVideo ? `<div class="video-kapsam"><video class="kendi-video" src="${hazirVideo}" autoplay muted loop playsinline preload="auto" aria-label="${esc(h.ad)} 3B animasyon"></video></div>` : ''}
    ${!hazirVideo && g.length ? `<div class="animasyon-kapsam">
      <div class="animasyon">
        ${g.map((src, i) => `<img src="${src}" alt="${i === 0 ? 'Başlangıç' : 'Bitiş'} pozisyonu" class="kare k${i}">`).join('')}
        ${g.length > 1 ? `<div class="faz-cubuk" aria-hidden="true"><div class="faz-etiket"><span class="faz-a">01 BAŞLANGIÇ</span><span class="faz-b">02 BİTİŞ</span></div><div class="faz-iz"><i></i></div></div>` : ''}
      </div>
    </div>` : ''}
    <h3>Çalıştırdığı kaslar</h3>
    ${kasDiyagrami(h)}
    ${h.ipuclari.length ? `<h3>Notlar</h3><ul>${h.ipuclari.map(i => `<li>${esc(i)}</li>`).join('')}</ul>` : ''}
    ${anlatim.length ? `<h3>Nasıl yapılır</h3><ol>${anlatim.map(a => `<li>${esc(a)}</li>`).join('')}</ol>` : ''}
  </aside>`;
}

function gelisim() {
  const yapilan = HAREKETLER.filter(h => h.yuk !== 'sure' && durum.seanslar.some(s => s.setler.some(x => x.hareketId === h.id && x.kg > 0)));
  if (!durum.gelisimHareket || !yapilan.some(h => h.id === durum.gelisimHareket)) durum.gelisimHareket = yapilan[0]?.id ?? '';
  const bit = durum.tarih; const bas = new Date(Date.parse(bit) - 6 * 86400000).toISOString().slice(0, 10);
  const hacim = kasHacmi(durum.seanslar, HAREKET_HARITASI, bas, bit);
  const hacimSira = (Object.entries(hacim) as [Kas, number][]).filter(([k]) => k !== 'kardiyo').sort((a, b) => b[1] - a[1]);
  const enCok = Math.max(1, ...hacimSira.map(([, v]) => v));

  return `${sayfaVitrini('gelisim', 'Gelişim', `${durum.seanslar.length} seans`)}
    <div class="${sayfaGirisAnim ? 'icerik-akis' : ''}">
      ${yapilan.length ? `
        <label class="etiket" for="gelisimSec">Hareket</label>
        <select id="gelisimSec">${yapilan.map(h => `<option value="${h.id}" ${h.id === durum.gelisimHareket ? 'selected' : ''}>${esc(h.ad)}</option>`).join('')}</select>
        ${grafik(durum.gelisimHareket)}` : `<p class="bos">İlk setini kaydettiğinde 1 tekrar max eğrin burada çıkar.</p>`}
      <h2>Son 7 gün · kas başına set</h2>
      ${hacimSira.length ? `<div class="hacim">${hacimSira.map(([k, v]) => `<div class="hsatir"><span>${KAS_AD[k]}</span><div class="cubuk"><i style="width:${(v / enCok) * 100}%"></i></div><b>${String(v).replace('.', ',')}</b></div>`).join('')}</div>
        <p class="kucuk" style="margin-top:8px">Ana kas 1, yardımcı kas yarım set sayılır.</p>` : `<p class="bos">Bu hafta henüz set yok.</p>`}
    </div>`;
}

function grafik(hareketId: string) {
  const n = e1rmGecmisi(hareketId, durum.seanslar);
  if (!n.length) return '';
  const G = 340, Y = 170, P = { l: 36, r: 12, t: 12, b: 24 };
  const deg = n.map(x => x.e1rm);
  let min = Math.min(...deg), max = Math.max(...deg);
  if (max - min < 5) { min -= 2.5; max += 2.5; }
  const xs = (i: number) => P.l + (n.length === 1 ? (G - P.l - P.r) / 2 : (i / (n.length - 1)) * (G - P.l - P.r));
  const ys = (v: number) => P.t + (1 - (v - min) / (max - min)) * (Y - P.t - P.b);
  const yol = n.map((x, i) => `${i ? 'L' : 'M'}${xs(i).toFixed(1)},${ys(x.e1rm).toFixed(1)}`).join(' ');
  const alan = `${yol} L${xs(n.length - 1).toFixed(1)},${Y - P.b} L${xs(0).toFixed(1)},${Y - P.b} Z`;
  const ticks = [min, (min + max) / 2, max];
  const son = n[n.length - 1]!;
  return `<div class="grafik-kutu">
    <p class="buyuk">${kgYaz(Math.round(son.e1rm * 2) / 2)} kg <small>TAHMİNİ 1RM · SON: ${kgYaz(son.kg)} KG × ${son.tekrar}</small></p>
    <svg viewBox="0 0 ${G} ${Y}" role="img" aria-label="1 tekrar max gelişimi">
      <defs>
        <linearGradient id="alanGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="var(--vurgu)" stop-opacity="0.28"/>
          <stop offset="100%" stop-color="var(--vurgu)" stop-opacity="0"/>
        </linearGradient>
      </defs>
      ${ticks.map(t => `<line x1="${P.l}" x2="${G - P.r}" y1="${ys(t)}" y2="${ys(t)}" class="izgara"/><text x="${P.l - 6}" y="${ys(t) + 4}" text-anchor="end" class="eksen">${Math.round(t)}</text>`).join('')}
      <path d="${alan}" fill="url(#alanGrad)"/>
      <path d="${yol}" class="cizgi" fill="none"/>
      ${n.map((x, i) => `<circle cx="${xs(i)}" cy="${ys(x.e1rm)}" r="${i === n.length - 1 ? 4.5 : 2.5}" class="nokta"/>`).join('')}
      <text x="${xs(0)}" y="${Y - 6}" class="eksen" text-anchor="${n.length === 1 ? 'middle' : 'start'}">${n[0]!.tarih.slice(5).split('-').reverse().join('.')}</text>
      ${n.length > 1 ? `<text x="${xs(n.length - 1)}" y="${Y - 6}" class="eksen" text-anchor="end">${son.tarih.slice(5).split('-').reverse().join('.')}</text>` : ''}
    </svg></div>`;
}

const GUN_KISA = ['', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'] as const;
const YOGUNLUK_SIRA: Yogunluk[] = ['hafif', 'orta', 'yogun'];

function planTaslagiAl(): { gunler: number[]; yogunluk: Yogunluk } {
  if (durum.planTaslak) return { gunler: [...durum.planTaslak.gunler], yogunluk: durum.planTaslak.yogunluk };
  if (durum.ayarlar.plan) return { gunler: [...durum.ayarlar.plan.gunler], yogunluk: durum.ayarlar.plan.yogunluk };
  return { gunler: [1, 2, 3, 5, 6], yogunluk: 'orta' };
}

function planAyniMi(a: { gunler: number[]; yogunluk: Yogunluk }, b: PlanTercihi | undefined): boolean {
  return !!b && a.yogunluk === b.yogunluk && a.gunler.length === b.gunler.length && a.gunler.every((g, i) => g === b.gunler[i]);
}

function planBolumu(): string {
  const taslak = planTaslagiAl();
  const kayitliPlan = durum.ayarlar.plan;
  const ayni = planAyniMi(taslak, kayitliPlan);
  let onizleme: ReturnType<typeof programUret> | null = null;
  if (taslak.gunler.length > 0) {
    try { onizleme = programUret(taslak); } catch { onizleme = null; }
  }
  const planNotlari = onizleme ? onizleme.uyarilar.filter(u => !u.startsWith('Haftalık hedefin')) : [];

  return `<div class="plan-secici">
    <div class="plan-bolum">
      <div class="plan-ust">
        <span>Günler</span>
        <span class="plan-meta ${taslak.gunler.length ? '' : 'uyari-metin'}">${taslak.gunler.length}</span>
      </div>
      <div class="plan-gunler">${[1, 2, 3, 4, 5, 6, 7].map(g => {
        const secili = taslak.gunler.includes(g);
        return `<button type="button" class="plan-gun ${secili ? 'aktif' : ''}" data-plan-gun="${g}" aria-pressed="${secili}" aria-label="${GUN_ADI[g]}">${GUN_KISA[g]}</button>`;
      }).join('')}</div>
    </div>
    <div class="plan-bolum">
      <div class="plan-ust">
        <span class="terim-satir">Yoğunluk ${ipucuBtn('yogunluk', 'Yoğunluk')}</span>
      </div>
      ${ipucuKutu('yogunluk', ['Hafif: düşük yorgunluk, 12 hf deload · Orta: dengeli, 6 hf · Yoğun: yüksek hacim, 5 hf.'])}
      <div class="plan-yogunluk">${YOGUNLUK_SIRA.map(y =>
        `<button type="button" class="plan-yog-btn ${taslak.yogunluk === y ? 'aktif' : ''}" data-plan-yogunluk="${y}" aria-pressed="${taslak.yogunluk === y}">${YOGUNLUK[y].ad}</button>`,
      ).join('')}</div>
    </div>
    <div class="plan-onizleme">
      ${onizleme ? `
        <div class="plan-ust">
          <span class="terim-satir">Program ${ipucuBtn('plan_ozet', 'Program', planNotlari.length > 0)}</span>
        </div>
        ${ipucuKutu('plan_ozet', planNotlari.length ? planNotlari : ['Günlere göre kas dinlenmesi gözetilerek dağıtılır.'])}
        <div class="plan-gun-liste">${onizleme.sablonlar.map(s => {
          const eslesme = s.ad.match(/^(.+?)\s*\((.+)\)$/);
          const kisaAd = eslesme ? eslesme[1]! : s.ad;
          const detay = eslesme ? eslesme[2]! : '';
          const ipucuId = `sablon_${s.haftaGunu}`;
          return `<div class="plan-gun-satir">
            <span class="plan-satir-gun">${GUN_KISA[s.haftaGunu]}</span>
            <span class="plan-satir-ad"><span class="terim-satir">${esc(kisaAd)}${detay ? ` ${ipucuBtn(ipucuId, kisaAd)}` : ''}</span></span>
            <span class="plan-satir-dk">~${onizleme.tahminiDakika[GUN_KIMLIK[s.haftaGunu]!] ?? 0} dk</span>
          </div>${detay ? ipucuKutu(ipucuId, [detay]) : ''}`;
        }).join('')}</div>` : '<p class="kucuk">Gün seç.</p>'}
    </div>
    <div class="plan-eylem">
      <button type="button" class="btn-ana ${ayni ? 'guncel' : ''}" data-plan-kaydet="1">${ayni ? 'Güncel' : 'Uygula'}</button>
      ${kayitliPlan ? '<button type="button" class="btn-ikincil" data-plan-sifirla="1" aria-label="5 günlük splite dön">Varsayılan</button>' : ''}
    </div>
  </div>`;
}

function yedekOzet(): string {
  const g = sonYedektenBeriGun();
  return g === null ? 'hiç alınmadı' : g === 0 ? 'bugün' : `${g} gün önce`;
}

async function yedekIndir() {
  const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  if (cap?.isNativePlatform?.()) {
    // Android WebView'da <a download> çalışmaz: dosyayı önbelleğe yazıp paylaşma menüsünü aç.
    try {
      const adi = `spor-takip-yedek-${bugunISO()}.json`;
      const yaz = await Filesystem.writeFile({ path: adi, data: JSON.stringify(yedekOlustur(), null, 2), directory: Directory.Cache, encoding: Encoding.UTF8 });
      await Share.share({ title: 'Spor Takip yedeği', url: yaz.uri, dialogTitle: 'Yedeği kaydet' });
      yedegiKaydetIsaretle();
      bildir('Yedek hazır. Seçtiğin yere kaydettiğinden emin ol.');
    } catch (e) {
      if (!/cancel/i.test(String((e as Error)?.message))) bildir('Yedek alınamadı.');
    }
    return;
  }
  const blob = new Blob([JSON.stringify(yedekOlustur(), null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `spor-takip-yedek-${bugunISO()}.json`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  yedegiKaydetIsaretle();
  bildir('Yedek dosyası indirildi. Güvenli bir yere kaydet.');
}

function ayarlar() {
  const planOzet = durum.ayarlar.plan ? `${durum.ayarlar.plan.gunler.length} gün · ${YOGUNLUK[durum.ayarlar.plan.yogunluk].ad}` : '5 gün · Split';
  const satir = (k: string, ad: string, sag: string, icerik: string) => `<section class="ayar-satir ${durum.ayarAcik === k ? 'acik' : ''}">
      <button class="ayar-baslik" data-ayar="${k}" aria-expanded="${durum.ayarAcik === k}">
        <span>${ad}</span>
        <span class="ayar-baslik-sag">${sag ? `<span>${esc(sag)}</span>` : ''}${IKON.ok}</span>
      </button>
      ${durum.ayarAcik === k ? `<div class="ayar-govde">${icerik}</div>` : ''}
    </section>`;
  return `${sayfaVitrini('ayarlar', 'Ayarlar', durum.kullanici ? durum.kullanici.ad : '')}
    <div class="ayar-liste ${sayfaGirisAnim ? 'icerik-akis' : ''}">
      ${satir('plan', 'Antrenman planı', planOzet, planBolumu())}
      ${satir('kullanici', 'Kullanıcı', durum.kullanici?.ad ?? '', `
        <div class="satir"><button class="btn-ikincil" data-kisi-ac="1">Değiştir</button>${ipucuBtn('ayar_kisi', 'Kullanıcı')}</div>
        ${ipucuKutu('ayar_kisi', ['Kayıtların bu adla bu cihazda ayrı tutulur. Veri sunucuya gitmez.'])}`)}
      ${satir('baslangicTarihi', 'Program başlangıcı', durum.ayarlar.programBaslangic ?? '', `
        <div class="satir"><input type="date" id="programBaslangic" value="${esc(durum.ayarlar.programBaslangic ?? '')}"><button class="btn-ana" data-eylem="baslangicKaydet">Kaydet</button>${ipucuBtn('ayar_tarih', 'Program başlangıcı')}</div>
        ${ipucuKutu('ayar_tarih', [`Hafta sayısı ve ${PROGRAM.deloadHer} haftada bir dinlenme haftası buradan hesaplanır.`])}`)}
      ${satir('eskiSite', 'Eski siteden aktar', '', `
        <div class="satir"><input id="eskiAd" type="text" maxlength="28" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="Eski sitedeki kullanıcı adın" aria-label="Eski sitedeki kullanıcı adı"><button class="btn-ana" data-eylem="eskiAktar">Aktar</button>${ipucuBtn('ayar_eski', 'Eski siteden aktar')}</div>
        ${ipucuKutu('ayar_eski', ['Eski sitede kullandığın kullanıcı adını yaz. Seansların ve plan ayarların bu cihaza kopyalanır; eski sitede bir şey değişmez. Aynı seanslar iki kez eklenmez.'])}`)}
      ${satir('yedek', 'Yedek', yedekOzet(), `
        <div class="satir"><button class="btn-ana" data-eylem="yedekAl">Yedek dosyası indir</button><label class="btn-ikincil dosya-sec">Yedekten yükle<input type="file" id="yedekDosya" accept="application/json,.json" hidden></label>${ipucuBtn('ayar_yedek', 'Yedek')}</div>
        ${ipucuKutu('ayar_yedek', ['Veri yalnız bu cihazın tarayıcısında durur. Tarayıcı verisini ya da uygulamayı silersen kayıtlar gider. Yedek dosyasını Dosyalar, Drive ya da bilgisayara kaydet.'])}`)}
      <section class="ayar-satir">
        <a class="ayar-baslik" href="aydinlatma.html"><span>Aydınlatma metni</span><span class="ayar-baslik-sag">${IKON.ok}</span></a>
      </section>
    </div>`;
}

/* ---------------- olaylar ---------------- */

document.addEventListener('submit', e => {
  const f = e.target as HTMLFormElement;
  if (f.id !== 'kisiForm') return;
  e.preventDefault();
  const girdi = document.getElementById('kisiAdGiris') as HTMLInputElement | null;
  if (girdi) kullaniciEtkinlestir(girdi.value);
});

document.addEventListener('click', e => {
  const hedef = e.target as HTMLElement;
  if (durum.rirAcik && !hedef.closest('.rir-secim,[data-rir-ac]')) { durum.rirAcik = null; ciz(); }
  const b = hedef.closest('[data-rir-ac],[data-rir-sec],[data-kisi-ac],[data-kisi-sec],[data-giris],[data-giris-kapat],[data-gunbitir],[data-takvim-gun],[data-ay],[data-ayar],[data-plan-gun],[data-plan-yogunluk],[data-plan-kaydet],[data-plan-sifirla],[data-ipucu],[data-acilis],[data-sekme],[data-gun],[data-detay],[data-kapat],[data-sec],[data-kaydet],[data-sil],[data-eylem],[data-bkaydet],[data-bsil],[data-ac],[data-gerial]') as HTMLElement | null;
  if (!b) return;
  const d = b.dataset;

  if (d.rirAc) { durum.rirAcik = durum.rirAcik === d.rirAc ? null : d.rirAc; ciz(); return; }
  if (d.rirSec) {
    const t = (durum.taslak[d.rirSec] ??= { kg: '', tekrar: '' });
    const kgEl = document.getElementById(`kg_${d.rirSec}`) as HTMLInputElement | null;
    const tkEl = document.getElementById(`tk_${d.rirSec}`) as HTMLInputElement | null;
    if (kgEl) t.kg = kgEl.value;
    if (tkEl) t.tekrar = tkEl.value;
    t.rir = d.deger ?? '';
    durum.rirAcik = null; ciz(); return;
  }

  if (d.kisiAc) {
    sekmeyeGec('kisi');
    setTimeout(() => (document.getElementById('kisiAdGiris') as HTMLInputElement | null)?.focus(), 60);
    return;
  }
  if (d.kisiSec) { kullaniciEtkinlestir(d.kisiSec); return; }

  if (d.acilis) { sekmeyeGec(d.acilis as Sekme, true); return; }
  if (d.sekme) { sekmeyeGec(d.sekme as Sekme); return; }
  if (d.giris) { durum.giris = d.giris; ciz(); return; }
  if (d.girisKapat) { durum.giris = null; ciz(); return; }
  if (d.takvimGun) { gunuAc(d.takvimGun); durum.sekme = 'bugun'; durum.sonBant = 'bugun'; ciz(); window.scrollTo(0, 0); return; }
  if (d.ay) {
    const [y, a] = durum.takvimAy.split('-').map(Number) as [number, number];
    const t = new Date(y, a - 1 + Number(d.ay), 1);
    durum.takvimAy = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}`; ciz(); return;
  }
  if (d.gunbitir) { gunuBitir(); return; }
  if (d.ayar) { durum.ayarAcik = durum.ayarAcik === d.ayar ? null : d.ayar; durum.ipucuAcik = null; ciz(); return; }
  if (d.planGun) {
    const t = planTaslagiAl();
    const g = Number(d.planGun);
    const gunler = t.gunler.includes(g) ? t.gunler.filter(x => x !== g) : [...t.gunler, g].sort((a, b) => a - b);
    durum.planTaslak = { gunler, yogunluk: t.yogunluk };
    ciz();
    return;
  }
  if (d.planYogunluk) {
    const t = planTaslagiAl();
    durum.planTaslak = { gunler: t.gunler, yogunluk: d.planYogunluk as Yogunluk };
    ciz();
    return;
  }
  if (d.ipucu) {
    durum.ipucuAcik = durum.ipucuAcik === d.ipucu ? null : d.ipucu;
    ciz();
    return;
  }
  if (d.planKaydet) {
    const t = planTaslagiAl();
    try {
      tercihiDogrula(t);
    } catch (err) {
      bildir(err instanceof PlanHatasi ? err.message : 'Plan kaydedilemedi.');
      return;
    }
    durum.planTaslak = null;
    void planKaydet({ gunler: [...t.gunler], yogunluk: t.yogunluk }).catch((err: unknown) => {
      bildir(err instanceof PlanHatasi ? err.message : 'Plan kaydedilemedi.');
    });
    bildir('Program güncellendi.');
    return;
  }
  if (d.planSifirla) {
    durum.planTaslak = null;
    void planKaydet(null).catch((err: unknown) => {
      bildir(err instanceof PlanHatasi ? err.message : 'Plan kaydedilemedi.');
    });
    bildir('5 günlük splite dönüldü.');
    return;
  }
  if (d.gun) { durum.gunId = d.gun; durum.acikSlot = undefined; ciz(); return; }
  if (d.ac) {
    const s = gunSlotlari(); const once = s.findIndex(x => x.id === acikSlotId());
    hareketeGec(acikSlotId() === d.ac ? null : d.ac, s.findIndex(x => x.id === d.ac) < once ? 'geri' : 'ileri'); return;
  }
  if (d.gerial) {
    const g = durum.geriAl; durum.geriAl = null; durum.bildirim = '';
    if (g) setKaydet(g.slot, g.kayit.hareketId, g.kayit.sira, { kg: g.kayit.kg, tekrar: g.kayit.tekrar, dakika: g.kayit.dakika });
    else ciz();
    return;
  }
  if (d.detay) { durum.detay = d.detay; ciz(); return; }
  if (d.kapat) { durum.detay = null; ciz(); return; }
  if (d.sec) { durum.secimler[d.sec] = d.id!; ciz(); return; }
  if (d.kaydet) {
    const slot = PROGRAM.gunler.flatMap(g => g.slotlar).find(s => s.id === d.kaydet)!;
    const sira = Number(d.sira); const anahtar = `${slot.id}_${sira}`;
    const mevcut = aktifSeans()?.setler.find(s => s.slotId === slot.id && s.sira === sira && s.tur === 'normal');
    if (d.sure) {
      const dk = sayi((document.getElementById(`dk_${anahtar}`) as HTMLInputElement).value || (document.getElementById(`dk_${anahtar}`) as HTMLInputElement).placeholder);
      if (!(dk > 0)) { bildir('Dakika gir.'); return; }
      if (mevcut && mevcut.dakika === dk) { delete durum.taslak[anahtar]; setSil(slot.id, sira); return; }
      setKaydet(slot, d.hareket!, sira, { dakika: dk });
    } else {
      const h = HAREKET_HARITASI[d.hareket!]!;
      const kgEl = document.getElementById(`kg_${anahtar}`) as HTMLInputElement;
      const kg = kgEl.value.trim() === '' && h.yuk === 'vucut' ? 0 : sayi(kgEl.value);
      const tekrar = sayi((document.getElementById(`tk_${anahtar}`) as HTMLInputElement).value);
      if (!(kg >= 0) || Number.isNaN(kg)) { bildir('Kilo gir.'); return; }
      if (!(tekrar > 0)) { bildir('Kaç tekrar yaptığını gir.'); return; }
      if (mevcut && mevcut.kg === kg && mevcut.tekrar === Math.round(tekrar) && mevcut.hareketId === d.hareket) { delete durum.taslak[anahtar]; setSil(slot.id, sira); return; }
      const rirDeger = durum.taslak[anahtar]?.rir ?? (mevcut?.rir !== undefined ? String(mevcut.rir) : '');
      setKaydet(slot, d.hareket!, sira, { kg, tekrar: Math.round(tekrar), ...(rirDeger !== '' ? { rir: Number(rirDeger) } : {}) });
    }
    delete durum.taslak[anahtar];
    return;
  }
  if (d.sil) { setSil(d.sil, Number(d.sira)); return; }
  if (d.eylem === 'yedekAl') { yedekIndir(); return; }
  if (d.eylem === 'eskiAktar') {
    const ad = (document.getElementById('eskiAd') as HTMLInputElement).value;
    bildir('Eski siteden çekiliyor…');
    eskiSitedenAktar(ad).then(r => {
      const aktif = durum.kullanici;
      if (aktif) { aktifAbonelikKapat?.(); baglantiyiBaslat(aktif); }
      bildir(`${r.seans} seans aktarıldı (${r.ad}). Veriyi kendi adınla görmek için Kullanıcı'dan "${r.ad}" profiline geç.`);
    }).catch((e: Error) => bildir(e.message || 'Aktarılamadı.'));
    return;
  }
  if (d.eylem === 'baslangicKaydet') {
    const v = (document.getElementById('programBaslangic') as HTMLInputElement).value;
    if (!v) { bildir('Tarih seç.'); return; }
    elleGirilen.delete('programBaslangic');
    durum.ayarlar = { ...durum.ayarlar, programBaslangic: v }; ciz();
    yaz('ayarlar/genel', durum.ayarlar as Record<string, unknown>).then(() => bildir('Kaydedildi.'));
  }
});

document.addEventListener('input', e => {
  const el = e.target as HTMLInputElement;
  if (el.dataset.taslak) {
    const t = (durum.taslak[el.dataset.taslak] ??= { kg: '', tekrar: '' });
    const kgEl = document.getElementById(`kg_${el.dataset.taslak}`) as HTMLInputElement | null;
    const tkEl = document.getElementById(`tk_${el.dataset.taslak}`) as HTMLInputElement | null;
    if (kgEl) t.kg = kgEl.value;
    if (tkEl) t.tekrar = tkEl.value;
    t[el.dataset.alan as 'kg' | 'tekrar' | 'rir'] = el.value;
    return;
  }
  if (el.id && !YONETILEN.has(el.id)) elleGirilen.set(el.id, el.value);
});

document.addEventListener('change', e => {
  const el = e.target as HTMLInputElement;
  if (el.id === 'yedekDosya' && el.files?.[0]) {
    el.files[0].text().then(m => {
      const r = yedegiYukle(m);
      const aktif = durum.kullanici;
      if (aktif) { aktifAbonelikKapat?.(); baglantiyiBaslat(aktif); }
      bildir(`Yüklendi: ${r.kisi} kullanıcı, ${r.seans} seans.`);
    }).catch((err: Error) => bildir(err.message));
    el.value = '';
    return;
  }
  if (el.id === 'tarih' && el.value) { durum.tarih = el.value; durum.gunId = varsayilanGun(); durum.taslak = {}; durum.acikSlot = undefined; ciz(); }
  if (el.id === 'gelisimSec') { durum.gelisimHareket = el.value; ciz(); return; }
  if (el.id && !YONETILEN.has(el.id) && !el.dataset.taslak) elleGirilen.set(el.id, el.value);
});

let kaydirBas: { x: number; y: number } | null = null;
document.addEventListener('touchstart', e => {
  const t = e.touches[0];
  kaydirBas = t && (e.target as HTMLElement).closest('.odak') && !durum.giris && !durum.detay ? { x: t.clientX, y: t.clientY } : null;
}, { passive: true });
document.addEventListener('touchend', e => {
  const t = e.changedTouches[0]; const b = kaydirBas; kaydirBas = null;
  if (!t || !b) return;
  const dx = t.clientX - b.x, dy = t.clientY - b.y;
  if (Math.abs(dx) < 60 || Math.abs(dy) > 50) return;
  const id = acikSlotId(); if (!id) return;
  const hedef = dx < 0 ? sonrakiSlot(id) : oncekiSlot(id);
  if (hedef) hareketeGec(hedef.id, dx < 0 ? 'ileri' : 'geri');
}, { passive: true });

document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (durum.detay) { durum.detay = null; ciz(); }
  else if (durum.giris) { durum.giris = null; ciz(); }
});

ciz();
if (durum.kullanici) {
  baglantiyiBaslat(durum.kullanici);
} else {
  setTimeout(() => (document.getElementById('kisiAdGiris') as HTMLInputElement | null)?.focus(), 40);
}
