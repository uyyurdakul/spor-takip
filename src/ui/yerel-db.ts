// Spor Takip · Yalnız yerel veri katmanı. Hesap, sunucu ve ağ yok: veri cihazda (localStorage) kalır.
// shortcut: localStorage ~5 MB sınırı; yıllık seans verisi için yeterli, aşılırsa IndexedDB'ye geç.
import type { Seans } from '../core/types';
import type { PlanTercihi } from '../core/planlayici';

const AKTIF_ANAHTAR = 'spor_kullanici_v1';
const GECMIS_ANAHTAR = 'spor_gecmis_kullanicilar_v1';
const VERI_ONEK = 'spor_veri_v1_';
const SON_YEDEK_ANAHTAR = 'spor_son_yedek_v1';

export interface KullaniciBilgisi {
  id: string;
  ad: string;
}

export interface AyarVerisi { programBaslangic?: string; plan?: PlanTercihi }

export interface YerelVeriPaketi {
  seanslar: Seans[];
  ayarlar: AyarVerisi;
}

const TR_HARF: Record<string, string> = {
  ç: 'c', Ç: 'c', ğ: 'g', Ğ: 'g', ı: 'i', I: 'i', İ: 'i',
  ö: 'o', Ö: 'o', ş: 's', Ş: 's', ü: 'u', Ü: 'u',
};

/** Görünen adı kararlı, 2-24 karakterlik kimliğe çevirir. */
export function kullaniciAnahtari(girdi: string): string {
  const donusen = [...girdi.trim()].map(h => TR_HARF[h] ?? h).join('').toLowerCase();
  return donusen
    .replace(/\s+/g, '_')
    .replace(/[^a-z0-9_-]/g, '')
    .replace(/^[_-]+|[_-]+$/g, '')
    .slice(0, 24);
}

export function gecerliKullaniciMi(id: string): boolean {
  return /^[a-z0-9_-]{2,24}$/.test(id);
}

export function kayitliKullaniciOku(): KullaniciBilgisi | null {
  try {
    const ham = localStorage.getItem(AKTIF_ANAHTAR);
    if (!ham) return null;
    const p = JSON.parse(ham) as KullaniciBilgisi;
    if (p && typeof p.ad === 'string' && gecerliKullaniciMi(p.id)) return p;
  } catch { /* erişim engeli */ }
  return null;
}

export function gecmisKullanicilariOku(): KullaniciBilgisi[] {
  try {
    const ham = localStorage.getItem(GECMIS_ANAHTAR);
    if (!ham) return [];
    const liste = JSON.parse(ham);
    if (!Array.isArray(liste)) return [];
    return liste.filter((x): x is KullaniciBilgisi => x && typeof x.ad === 'string' && gecerliKullaniciMi(x.id));
  } catch {
    return [];
  }
}

export function kullaniciHatirla(bilgi: KullaniciBilgisi) {
  try {
    localStorage.setItem(AKTIF_ANAHTAR, JSON.stringify(bilgi));
    const mevcut = gecmisKullanicilariOku().filter(x => x.id !== bilgi.id);
    localStorage.setItem(GECMIS_ANAHTAR, JSON.stringify([bilgi, ...mevcut].slice(0, 6)));
  } catch { /* depolama kapalı */ }
}

function paketOku(id: string): YerelVeriPaketi {
  try {
    const ham = localStorage.getItem(VERI_ONEK + id);
    if (ham) {
      const p = JSON.parse(ham) as Partial<YerelVeriPaketi>;
      return { seanslar: p.seanslar ?? [], ayarlar: p.ayarlar ?? {} };
    }
  } catch { /* bozuk kayıt: boş başla */ }
  return { seanslar: [], ayarlar: {} };
}

function paketYaz(id: string, paket: YerelVeriPaketi) {
  localStorage.setItem(VERI_ONEK + id, JSON.stringify(paket));
}

export interface BaglantiOlaylari {
  seanslarGeldi: (seanslar: Seans[]) => void;
  ayarlarGeldi: (ayarlar: AyarVerisi) => void;
  hazirOldu: () => void;
  hataOldu: (kod: string) => void;
}

/** Kullanıcının yerel verisini yükler. Dönen işlev: bağlantıyı kapatır (yerelde yapacak iş yok). */
export function kullaniciBaglantisiAc(bilgi: KullaniciBilgisi, olaylar: BaglantiOlaylari): () => void {
  const p = paketOku(bilgi.id);
  olaylar.seanslarGeldi(p.seanslar);
  olaylar.ayarlarGeldi(p.ayarlar);
  olaylar.hazirOldu();
  return () => undefined;
}

/** yol: 'seanslar/<id>' | 'ayarlar/genel'. veri null ise siler. */
export async function kullaniciVerisiYaz(kullaniciId: string, yol: string, veri: Record<string, unknown> | null): Promise<void> {
  const [tur, ad] = yol.split('/').filter(Boolean);
  const p = paketOku(kullaniciId);
  if (tur === 'seanslar' && ad) {
    p.seanslar = p.seanslar.filter(s => s.id !== ad);
    if (veri) p.seanslar.push({ ...(veri as unknown as Seans), id: ad });
  } else if (tur === 'ayarlar') {
    p.ayarlar = (veri ?? {}) as AyarVerisi;
  } else {
    throw new Error(`Bilinmeyen yol: ${yol}`);
  }
  paketYaz(kullaniciId, p);
}

/* ---------------- yedek: dışa / içe aktarma ---------------- */

export interface YedekDosyasi {
  uygulama: 'spor-takip';
  surum: 1;
  tarih: string;
  kullanicilar: { bilgi: KullaniciBilgisi; veri: YerelVeriPaketi }[];
}

export function yedekOlustur(): YedekDosyasi {
  const kisiler = new Map<string, KullaniciBilgisi>();
  const aktif = kayitliKullaniciOku();
  if (aktif) kisiler.set(aktif.id, aktif);
  for (const k of gecmisKullanicilariOku()) kisiler.set(k.id, k);
  return {
    uygulama: 'spor-takip',
    surum: 1,
    tarih: new Date().toISOString(),
    kullanicilar: [...kisiler.values()].map(bilgi => ({ bilgi, veri: paketOku(bilgi.id) })),
  };
}

export function yedegiKaydetIsaretle() {
  try { localStorage.setItem(SON_YEDEK_ANAHTAR, new Date().toISOString()); } catch { /* yoksay */ }
}

/** Son dosya yedeğinden bu yana geçen gün; hiç alınmadıysa null. */
export function sonYedektenBeriGun(): number | null {
  try {
    const t = localStorage.getItem(SON_YEDEK_ANAHTAR);
    if (!t) return null;
    return Math.floor((Date.now() - Date.parse(t)) / 86_400_000);
  } catch {
    return null;
  }
}

/** Dosyayı doğrular. Geçerliyse kullanıcıların verisini mevcutların üzerine birleştirir (seans kimliğine göre). */
export function yedegiYukle(metin: string): { kisi: number; seans: number } {
  let y: unknown;
  try { y = JSON.parse(metin); } catch { throw new Error('Dosya okunamadı: geçerli bir yedek değil.'); }
  const d = y as Partial<YedekDosyasi>;
  if (d?.uygulama !== 'spor-takip' || d.surum !== 1 || !Array.isArray(d.kullanicilar)) throw new Error('Bu dosya bir Spor Takip yedeği değil.');
  let kisi = 0; let seans = 0;
  for (const k of d.kullanicilar) {
    if (!k?.bilgi || !gecerliKullaniciMi(k.bilgi.id) || typeof k.bilgi.ad !== 'string' || !k.veri) continue;
    const mevcut = paketOku(k.bilgi.id);
    const seansHaritasi = new Map(mevcut.seanslar.map(s => [s.id, s] as const));
    for (const s of k.veri.seanslar ?? []) if (s?.id) seansHaritasi.set(s.id, s);
    paketYaz(k.bilgi.id, {
      seanslar: [...seansHaritasi.values()],
      ayarlar: { ...mevcut.ayarlar, ...(k.veri.ayarlar ?? {}) },
    });
    const gecmis = gecmisKullanicilariOku().filter(x => x.id !== k.bilgi.id);
    try { localStorage.setItem(GECMIS_ANAHTAR, JSON.stringify([k.bilgi, ...gecmis].slice(0, 6))); } catch { /* yoksay */ }
    kisi++; seans += (k.veri.seanslar ?? []).length;
  }
  return { kisi, seans };
}
