import type { Hareket, Kas, Seans } from './types';
import { e1rm } from './hesap';
import { HAREKET_HARITASI } from '../data/hareketler';

// Gelişim grafikleri için veri.

export interface E1rmNoktasi { tarih: string; e1rm: number; kg: number; tekrar: number }

/** Her seansta bu hareketin en iyi setinin 1RM tahmini. */
export function e1rmGecmisi(hareketId: string, seanslar: Seans[]): E1rmNoktasi[] {
  const out: E1rmNoktasi[] = [];
  for (const s of [...seanslar].sort((a, b) => a.tarih.localeCompare(b.tarih))) {
    let en: E1rmNoktasi | null = null;
    for (const set of s.setler) {
      if (set.hareketId !== hareketId || set.tur === 'isinma') continue;
      const deger = e1rm(set.kg, set.tekrar, set.rir ?? 0, HAREKET_HARITASI[hareketId]?.altMakine);
      if (!en || deger > en.e1rm) en = { tarih: s.tarih, e1rm: Number(deger.toFixed(1)), kg: set.kg, tekrar: set.tekrar };
    }
    if (en) out.push(en);
  }
  return out;
}

/** Bu seanstaki set, hareketin önceki tüm 1RM tahminlerini geçiyorsa kişisel rekor. */
export function rekorMu(hareketId: string, kg: number, tekrar: number, oncekiSeanslar: Seans[], rir = 0): boolean {
  const onceki = e1rmGecmisi(hareketId, oncekiSeanslar);
  const yeni = e1rm(kg, tekrar, rir, HAREKET_HARITASI[hareketId]?.altMakine);
  return yeni > 0 && onceki.every(n => yeni > n.e1rm);
}

/** Tarih aralığında kas grubu başına çalışma seti sayısı (ana kas 1, yardımcı kas 0.5). */
export function kasHacmi(seanslar: Seans[], hareketler: Record<string, Hareket>, basISO: string, bitISO: string): Partial<Record<Kas, number>> {
  const out: Partial<Record<Kas, number>> = {};
  for (const s of seanslar) {
    if (s.tarih < basISO || s.tarih > bitISO) continue;
    for (const set of s.setler) {
      if (set.tur === 'isinma') continue;
      const h = hareketler[set.hareketId];
      if (!h) continue;
      for (const k of h.kaslar.ana) out[k] = (out[k] ?? 0) + 1;
      for (const k of h.kaslar.yardimci) out[k] = (out[k] ?? 0) + 0.5;
    }
  }
  return out;
}
