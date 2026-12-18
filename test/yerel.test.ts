// Uygulama yalnız yerelde çalışır: kaynakta dış sunucuya giden adres olmamalı.
// İzin listesi bilerek kısa tutulur; yeni bir dış adres eklemek aydınlatma metnini de değiştirmeyi gerektirir.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const IZINLI = new Set(['src/ui/eski-site.ts']); // eski Firebase sitesinden tek seferlik aktarım (Kullanıcı isteğiyle)

function dosyalar(kok: string): string[] {
  return readdirSync(kok, { withFileTypes: true }).flatMap(d => (d.isDirectory() ? dosyalar(join(kok, d.name)) : [join(kok, d.name)]));
}

describe('yerel çalışma', () => {
  it('arayüz, şablon ve service worker dış adres içermez', () => {
    const adaylar = [...dosyalar('src/ui'), 'public/sw.js', 'public/manifest.webmanifest', 'public/aydinlatma.html'];
    const ihlal = adaylar
      .filter(f => !IZINLI.has(f))
      .filter(f => /https?:\/\//.test(readFileSync(f, 'utf8').replace(/<!--[\s\S]*?-->/g, '')));
    expect(ihlal).toEqual([]);
  });
});
