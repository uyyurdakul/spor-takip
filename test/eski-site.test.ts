import { describe, it, expect } from 'vitest';
import { belgeCoz } from '../src/ui/eski-site';

describe('eski site belge çözücü', () => {
  it('Firestore türlü değerlerini düz değere çevirir', () => {
    const b = { fields: {
      tarih: { stringValue: '2026-11-25' }, deload: { booleanValue: false },
      setler: { arrayValue: { values: [{ mapValue: { fields: { kg: { doubleValue: 22.5 }, tekrar: { integerValue: '8' }, sira: { integerValue: '1' } } } }] } },
      bos: { arrayValue: {} },
    } };
    expect(belgeCoz(b)).toEqual({ tarih: '2026-11-25', deload: false, setler: [{ kg: 22.5, tekrar: 8, sira: 1 }], bos: [] });
  });
});
