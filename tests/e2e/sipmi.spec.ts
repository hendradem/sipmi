import {test,expect} from '@playwright/test'
test('catalog calculator and 20 forms',async({page})=>{
 await page.goto('/');await expect(page.getByRole('heading',{name:'Katalog layanan'})).toBeVisible()
 await expect(page.locator('.service-row')).toHaveCount(9)
 await page.getByRole('link',{name:'Kalkulator tarif',exact:true}).first().click()
 await page.getByLabel('Perjalanan layanan (km)').fill('40')
 await expect(page.locator('.total')).toContainText('290.000')
 await page.getByRole('link',{name:'Formulir & dokumen',exact:true}).first().click()
 await expect(page.locator('.form-link')).toHaveCount(20)
})
test('session clears on reload and offline route works',async({page,context})=>{
 await page.goto('/');await expect(page.locator('.status')).toContainText('Cache siap',{timeout:30000})
 await page.getByRole('link',{name:'Permohonan layanan',exact:true}).click()
 await page.getByLabel('Nama pemohon (fiktif)').fill('Uji fiktif')
 await page.reload();await expect(page.getByLabel('Nama pemohon (fiktif)')).toHaveValue('')
 await context.setOffline(true);await page.goto('/services/non-emergency/calculator')
 await expect(page.locator('.total')).toContainText('200.000')
 await context.setOffline(false)
})
