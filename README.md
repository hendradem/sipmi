# SIPMI — Sistem Informasi PMI
Prototype v0.1.0 untuk toolkit operasional PMI Kabupaten Sleman. **SIMULASI, DATA SINTETIS SAJA.** Bukan sistem resmi, rekam medis, dispatch atau persetujuan layanan. Naskah SPO dan workbook asli bersifat internal dan tidak disertakan.

## Cakupan
- Modul non-emergency: 3 rute pasien dan 6 rute jenazah; modul lain hanya roadmap.
- Draf permohonan dalam memori Pinia, skrining, verifikasi persyaratan, estimasi versi simulasi-v1, persetujuan, penugasan, checklist, serah terima, rekonsiliasi, dan penutupan simulasi.
- Kalkulator tarif, biaya satuan kendaraan, BBM dan durasi; 20 formulir turunan draft Rev.00, editor dalam sesi dan cetak A4.
- Static SPA Nuxt 4, TypeScript, Vue, Pinia, Zod, Nuxt UI/Tailwind, Lucide.
- Service worker generated after static build, precache only bundled static assets, supports use offline after initial successful loading. Does not cache request data.
- Rule engines are independent from Vue in shared/domain; versioned non-sensitive schemas in shared/config.

## Local development
Requires Node.js 22.12+.
```sh
npm ci
npm run dev
npm run test
npm run typecheck
npm run generate
npm run test:e2e
```
For browser tests first install Chromium with `npx playwright install chromium`.
Static output: `dist` on Netlify (`netlify-static` preset) or `.output/public` locally. Serve using HTTP localhost or HTTPS, not file://.

## Netlify
Import existing GitHub project hendradem/sipmi, select main, use `netlify.toml`: command `npm run generate`, publish `dist`, Node 22. Netlify automatically deploys later pushes when continuous deployment is enabled.

## Privacy, safety and limitations
No backend, authentication, database, analytics, actual payment validation, medical decision support, official receipt, signature or actual dispatch. Reload/tab close clears memory; no personal data in localStorage, sessionStorage, cache or URL. Printed/copied material leaves application memory; default calculator copy excludes identities. Use fictitious input only. Repository is public: no original internal files, credentials or personal data committed.
Tariff numbers are original simulation-v1 from the initial specification, not approved fee policy. Humanitarian funeral transport is simulated at Rp0; internal costs are separate. Checklist and form labels derived from draft forms and requirements; official SOP numbering, approved eligibility rules, tariff and templates must be validated. Form entries are independently editable; wizard and standalone forms are not automatically synchronized. Current release is a rebuilt MVP, not the prior prototype's exact source. Review print layout, checklist semantics, offline behavior, accessibility and clinical/administrative governance before any production use.
