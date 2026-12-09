import { test, expect } from '@playwright/test'
const base = '/services/non-emergency'
test('operational dashboard, locked modules and humanitarian workflow', async ({
  page,
}) => {
  await page.goto('/')
  await expect(
    page.getByRole('heading', { name: 'Dashboard Operasional' }),
  ).toBeVisible()
  await expect(page.locator('.locked-nav[aria-disabled="true"]')).toHaveCount(6)
  await page
    .getByRole('link', { name: 'Transportasi Pasien', exact: true })
    .click()
  await expect(page.locator('.route-card')).toHaveCount(3)
  await page
    .getByRole('link', { name: 'Transportasi Jenazah', exact: true })
    .click()
  await expect(page.locator('.route-card')).toHaveCount(6)
  await page.getByRole('link', { name: 'Penugasan', exact: true }).click()
  await page
    .getByRole('row')
    .filter({ hasText: 'JNZ-DEMO-001' })
    .getByRole('button', { name: 'Detail' })
    .click()
  await expect(page.getByText('1 dari 7 tahap')).toBeVisible()
  await expect(page.locator('.flow-active')).toContainText('FR-JNZ-02')
  await expect(page.locator('.flow-row[disabled]')).toHaveCount(5)
  await expect(page.locator('.incident-button')).toContainText('FR-JNZ-09')
  await expect(page.locator('.flow-row')).toHaveCount(7)
  await page
    .getByRole('button', { name: 'Lanjutkan: Asesmen risiko & koordinasi' })
    .click()
  await page.getByRole('button', { name: 'Selesaikan tahap simulasi' }).click()
  await expect(page.getByRole('alert')).toContainText('Konfirmasi')
})
test('register, verify active stage and clear session on reload', async ({
  page,
}) => {
  await page.goto(base + '/new')
  await page.getByLabel('Kode subjek (fiktif)').fill('UJI-FIKTIF')
  await page.getByLabel('Lokasi jemput').fill('Asal Demo')
  await page.getByLabel('Tujuan').fill('Tujuan Demo')
  await page.getByRole('button', { name: 'Buat penugasan' }).click()
  await expect(page.getByText('0 dari 9 tahap')).toBeVisible()
  await page
    .getByRole('button', { name: 'Lanjutkan: Permohonan & skrining' })
    .click()
  for (const input of await page
    .locator('input[aria-required="true"]:not([readonly])')
    .all())
    await input.fill('Simulasi')
  for (const box of await page
    .locator('.form-confirm input[type=checkbox]')
    .all())
    await box.check()
  await page.getByRole('button', { name: 'Selesaikan tahap simulasi' }).click()
  await expect(page.getByText('1 dari 9 tahap')).toBeVisible()
  await page.getByRole('link', { name: 'Semua penugasan' }).click()
  await expect(page.getByText('UJI-FIKTIF')).toBeVisible()
  await page.reload()
  await expect(page.getByText('UJI-FIKTIF')).toHaveCount(0)
})
test('calculator, documents and offline access', async ({ page, context }) => {
  await page.goto('/')
  await expect(page.locator('.status')).toContainText('Cache siap', {
    timeout: 30000,
  })
  await page
    .getByRole('link', { name: 'Kalkulator tarif', exact: true })
    .click()
  await page.getByLabel('Perjalanan layanan (km)').fill('40')
  await expect(page.locator('.total')).toContainText('290.000')
  await page
    .getByRole('link', { name: 'Pusat Dokumen', exact: true })
    .first()
    .click()
  await expect(page.locator('.form-link')).toHaveCount(20)
  await context.setOffline(true)
  await page.goto(base + '/calculator')
  await expect(page.locator('.total')).toContainText('200.000')
  await context.setOffline(false)
})

test('mobile dashboard fits without page-level horizontal overflow', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await expect(
    page.getByRole('heading', { name: 'Dashboard Operasional' }),
  ).toBeVisible()
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390)
})
