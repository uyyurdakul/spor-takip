import type { Grup, Yogunluk } from './planlayici';
import { YOGUNLUK } from './planlayici';

// K10: haftalık hacim uyarıları (docs/FORMULLER.md). Saf fonksiyon; planlayıcıyı değiştirmez, onun
// YOGUNLUK tablosundaki hedefleri okur. Sayım kesirlidir: ana kas 1 set, yardımcı kas 0,5 set (planlayici.setKatkisi).

/** Ön omuz itiş hareketlerinden dolaylı yük alır: hedef yarısı (planlayici.GRUP_KATSAYI ile aynı). */
const GRUP_KATSAYI: Partial<Record<Grup, number>> = { on_omuz: 0.5 };
const SET_MIN = 2;

export interface HacimUyarisi {
  durum: 'eksik' | 'tamam' | 'fazla';
  hedef: number;
  /** fazla ise doğrudan setlerden kaç set çıkarılmalı (hareket başına alt sınır 2 set korunur). */
  azalt: number;
}

/**
 * @param toplam   gruba haftalık toplam set (doğrudan + dolaylı, kesirli)
 * @param dogrudan gruba doğrudan çalışan hareketlerin haftalık set toplamı (azaltma bunlardan yapılır)
 * @param hareketSayisi doğrudan çalışan hareket sayısı (her biri en az 2 set kalır)
 */
export function hacimUyarisi(grup: Grup, yogunluk: Yogunluk, toplam: number, dogrudan = toplam, hareketSayisi = 1): HacimUyarisi {
  const hedef = YOGUNLUK[yogunluk].haftalikSet * (GRUP_KATSAYI[grup] ?? 1);
  if (toplam < 0.7 * hedef) return { durum: 'eksik', hedef, azalt: 0 };
  if (toplam > 1.2 * hedef) {
    const fazla = Math.ceil(toplam - 1.2 * hedef - 1e-9);
    return { durum: 'fazla', hedef, azalt: Math.max(0, Math.min(fazla, dogrudan - SET_MIN * hareketSayisi)) };
  }
  return { durum: 'tamam', hedef, azalt: 0 };
}

/** Seans üst sınırı (hafif 15, orta 20, yoğun 26): aşılıyorsa kaç set fazla. */
export function seansSetFazlasi(yogunluk: Yogunluk, seansSet: number): number {
  return Math.max(0, seansSet - YOGUNLUK[yogunluk].seansUst);
}
