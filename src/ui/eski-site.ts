// Eski (Firebase) siteden tek seferlik veri aktarımı. Yalnız okur, hiçbir şey yazmaz; anahtar gerekmez.
// shortcut: eski site kapanınca bu dosyayı, Yedek bölümündeki aktar satırını ve testini sil.
import type { Seans } from '../core/types';
import { kullaniciAnahtari, gecerliKullaniciMi, yedegiYukle, type AyarVerisi, type YedekDosyasi } from './yerel-db';

const TABAN = 'https://firestore.googleapis.com/v1/projects/spor-takip-utku-26/databases/(default)/documents/kullanicilar';

type FsDeger = {
  stringValue?: string; integerValue?: string; doubleValue?: number; booleanValue?: boolean; nullValue?: null;
  arrayValue?: { values?: FsDeger[] }; mapValue?: { fields?: Record<string, FsDeger> };
};

/** Firestore REST'in türlü değerini düz JS değerine çevirir. */
export function fsCoz(d: FsDeger): unknown {
  if ('stringValue' in d) return d.stringValue;
  if ('integerValue' in d) return Number(d.integerValue);
  if ('doubleValue' in d) return d.doubleValue;
  if ('booleanValue' in d) return d.booleanValue;
  if ('nullValue' in d) return null;
  if (d.arrayValue) return (d.arrayValue.values ?? []).map(fsCoz);
  if (d.mapValue) return Object.fromEntries(Object.entries(d.mapValue.fields ?? {}).map(([k, v]) => [k, fsCoz(v)]));
  return undefined;
}

export function belgeCoz(b: { fields?: Record<string, FsDeger> }): Record<string, unknown> {
  return Object.fromEntries(Object.entries(b.fields ?? {}).map(([k, v]) => [k, fsCoz(v)]));
}

async function getir(yol: string): Promise<Response> {
  const r = await fetch(`${TABAN}/${yol}`);
  if (!r.ok && r.status !== 404) throw new Error(`Eski siteye ulaşılamadı (${r.status}).`);
  return r;
}

/** Eski sitedeki kullanıcının seanslarını ve ayarlarını çekip yerel veriyle birleştirir. */
export async function eskiSitedenAktar(girdi: string): Promise<{ seans: number; ad: string }> {
  const id = kullaniciAnahtari(girdi);
  if (!gecerliKullaniciMi(id)) throw new Error('Geçerli bir kullanıcı adı yaz (en az 2 harf ya da rakam).');
  const seanslar: Seans[] = [];
  let sayfa = '';
  do {
    const r = await getir(`${id}/seanslar?pageSize=300${sayfa ? `&pageToken=${encodeURIComponent(sayfa)}` : ''}`);
    const j = (await r.json()) as { documents?: { name: string; fields?: Record<string, FsDeger> }[]; nextPageToken?: string };
    for (const b of j.documents ?? []) {
      const veri = belgeCoz(b);
      if (typeof veri.tarih !== 'string' || !Array.isArray(veri.setler)) continue;
      seanslar.push({ ...(veri as unknown as Seans), id: b.name.split('/').pop()! });
    }
    sayfa = j.nextPageToken ?? '';
  } while (sayfa);
  if (seanslar.length === 0) throw new Error(`"${id}" adıyla eski sitede kayıt bulunamadı. Adı eski sitede yazdığın gibi gir.`);

  let ayarlar: AyarVerisi = {};
  const ra = await getir(`${id}/ayarlar/genel`);
  if (ra.ok) {
    const a = belgeCoz((await ra.json()) as { fields?: Record<string, FsDeger> });
    ayarlar = { ...(typeof a.programBaslangic === 'string' ? { programBaslangic: a.programBaslangic } : {}), ...(a.plan ? { plan: a.plan as AyarVerisi['plan'] } : {}) };
  }
  const yedek: YedekDosyasi = { uygulama: 'spor-takip', surum: 1, tarih: new Date().toISOString(), kullanicilar: [{ bilgi: { id, ad: girdi.trim().slice(0, 28) }, veri: { seanslar, ayarlar } }] };
  yedegiYukle(JSON.stringify(yedek));
  return { seans: seanslar.length, ad: yedek.kullanicilar[0]!.bilgi.ad };
}
