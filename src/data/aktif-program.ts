import type { Program } from '../core/types';
import { gecerliTercihMi, programUret, type PlanTercihi } from '../core/planlayici';
import { SPLIT_PROGRAMI } from './program-split';

/** Ayarlarda saklanan plan tercihi (ayarlar/genel.plan). */
export interface PlanAyari { plan?: PlanTercihi }

/**
 * Kullanıcının aktif programı: ayarlarda geçerli bir plan tercihi varsa ondan üretilir,
 * yoksa mevcut 5 günlük split kullanılır (eski kullanıcılar etkilenmez).
 */
export function aktifProgram(ayarlar: PlanAyari | undefined | null): Program {
  const t = ayarlar?.plan;
  if (!gecerliTercihMi(t)) return SPLIT_PROGRAMI;
  try { return programUret(t).program; } catch { return SPLIT_PROGRAMI; }
}
