# AGENTS.md — PlateLog Geliştirici & Ajan Kılavuzu

Bu belge, **PlateLog** kod tabanında çalışan geliştiriciler ve yapay zeka ajanları için mimariyi, ikili veri katmanını (Self-Hosted SQLite & Tarayıcı IndexedDB), komutları ve MCP sunucusunu özetler.

---

## 1. Proje Genel Bakışı

- **Stack:** Next.js 16 (App Router), React 19, Tailwind CSS v4, TypeScript 5, Node.js 24 yerleşik `node:sqlite`, `@modelcontextprotocol/sdk`.
- **İki Çalışma Modu:**
  1. **Self-Hosted (Varsayılan):** Tüm `/api/*` uç noktaları yerel SQLite veritabanı (`data/gym.db`) ile konuşur. Otomatik günlük `VACUUM INTO` yedekleme ve yerleşik `/api/mcp` sunucusu aktiftir.
  2. **Tarayıcı Modu (`NEXT_PUBLIC_STORAGE_MODE=browser`):** GitHub Pages gibi statik ortamlarda çalışır. `src/lib/api-client.ts` (`apiFetch`) tüm `/api/*` isteklerini `src/lib/browser-db.ts` üzerinden tarayıcı içi IndexedDB (`platelog_local_db`) katmanına yönlendirir.
- **Taşınabilirlik:** `GET/POST /api/backup` her iki modda aynı JSON şemasını üretir ve geri yükler.

---

## 2. Dizin & Veri Mimarisi

- `src/lib/db.ts` — SQLite bağlantısı, runtime şeması ve migrasyonlar, otomatik başlangıç seed'i (`ensureSeedExercises`, `seedFoods`) ve günlük yedekleme.
- `src/lib/api-client.ts` — `apiFetch`, `IS_BROWSER_STORAGE`, `BASE_PATH`, `withBasePath`. Tüm istemci `/api/*` çağrıları bu sarmalayıcı üzerinden yapılmalıdır.
- `src/lib/browser-db.ts` — Tarayıcı modu için eksiksiz IndexedDB API yönlendiricisi (Node testleri için bellek içi fallback destekli).
- `src/lib/demo-seed.ts` — Tarayıcı modu ilk açılışında yüklenen örnek profil, 3 rutin, 6 antrenman, kilo trendi ve beslenme kayıtları.
- `src/lib/plates.ts` — Sınırlı dinamik programlama (bounded DP) tabanlı plaka hesaplama motoru, bar/plaka envanteri ve sabit istasyon algoritması. Envanterler paylaşımlı salon (`gyms`) kayıtlarında tutulur; her profil `active_gym_id` ile aktif salona bağlanır.
- `src/lib/seed-exercises.ts` — 451 standart egzersiz (Türkçe talimatlı, medya bağımsız).
- `src/lib/seed-foods.ts` — 196 yerleşik Türkçe besin.
- `src/lib/nutrition-queries.ts` & `src/lib/browser-db.ts` — Kalori harcama tahmini hem SQLite hem IndexedDB modunda aynı hesaplamayı kullanır; ortak hareket ve kalibrasyon yardımcıları `src/lib/nutrition.ts` içindedir.
- `src/lib/mcp-server.ts` & `src/app/api/mcp/route.ts` — Self-hosted modda çalışan Streamable HTTP MCP sunucusu (41 araç, opsiyonel `PLATELOG_MCP_TOKEN` Bearer doğrulaması; browser modda aktif değildir).
- `src/lib/oauth.ts` & `src/app/.well-known/`, `/authorize`, `/register`, `/token`, `/revoke` — Yalnızca `PLATELOG_OAUTH_ISSUER` tanımlı self-hosted kurulumlarda MCP OAuth 2.1; static browser export kapsamı dışındadır.
- `src/lib/routine-version-diff.ts` & `src/components/RoutineVersionHistoryModal.tsx` — Kayıtlı rutin sürümlerini mevcut rutinle karşılaştırır.
- `src/components/SvgMuscleHeatmap.tsx` & `src/components/RoutineHeatmapCard.tsx` — Harici görsel bağımlılığı olmayan vektörel ön/arka kas ısı haritası.

---

## 3. Geliştirme & Derleme Komutları

- `npm run dev` — Geliştirme sunucusunu LAN erişimli (`0.0.0.0:3000`) başlatır.
- `npx tsc --noEmit` — `.next/` dizinine dokunmadan TypeScript tip kontrolü yapar.
- `npm run build` — Self-hosted üretim derlemesi oluşturur.
- `npm run start` — Self-hosted üretim sunucusunu başlatır.
- `npm run build:pages` — Statik GitHub Pages çıktısı (`out/`) üretir (`scripts/build-pages.mjs` derleme sırasında API ve yalnızca self-hosted OAuth route dosyalarını aynı dizinde geçici olarak yeniden adlandırır ve `finally` bloğunda geri yükler).

---

## 4. Geliştirme Kuralları

1. İstemci bileşenlerinde doğrudan `fetch('/api/...')` yerine her zaman `apiFetch('/api/...')` kullanın ki hem Self-Hosted hem Tarayıcı Modu birebir çalışsın.
2. Yeni bir API uç noktası eklediğinizde karşılığını `src/lib/browser-db.ts` içine de ekleyin.
3. Dinamik yol parametreleri yerine statik export ile uyumlu sorgu parametreleri (`/history/detail?id=...`, `/routines/edit?id=...`) kullanın.
4. PWA varlık yolları için `withBasePath(...)` veya göreli `./` yollarını koruyun.
