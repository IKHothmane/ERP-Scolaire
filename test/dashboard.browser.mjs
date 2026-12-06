import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { PW, startServer } from './helpers.js';

const playwright = process.env.PLAYWRIGHT_MODULE
  ? pathToFileURL(path.resolve(process.env.PLAYWRIGHT_MODULE)).href : 'playwright';
const { chromium } = await import(playwright);
const output = process.env.ERP_SCREENSHOTS || 'artifacts/dashboard';
const server = await startServer({ port: 4173 });
let browser;
try {
  const db = new DatabaseSync(server.env.ERP_DB);
  const former = db.prepare("INSERT INTO years(label,start_date,end_date) VALUES ('2025-2026','2025-09-01','2026-06-30')").run().lastInsertRowid;
  const student = db.prepare('SELECT first_name,last_name,massar FROM students WHERE massar IS NOT NULL LIMIT 1').get();
  const teacher = db.prepare("SELECT email FROM users WHERE role='enseignant' LIMIT 1").get();
  db.close();
  await fs.mkdir(output, { recursive: true });
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, acceptDownloads: true });
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const open = () => page.goto(server.base.replace('/api', ''));
  const login = async (email) => {
    await open();
    await page.locator('input[type=email]').fill(email);
    await page.locator('input[type=password]').fill(PW);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await page.locator('.dashboard-title h1').waitFor();
  };
  const fit = async () => {
    await page.evaluate(() => document.fonts.ready);
    const sizing = await page.evaluate(() => ({
      actual: document.documentElement.scrollWidth,
      viewport: innerWidth,
    }));
    assert.equal(sizing.actual, sizing.viewport, JSON.stringify(sizing));
  };
  await login('admin@ecole.local');
  await page.locator('[data-widget=payments] canvas').waitFor();
  for (const [width, height] of [[1920,1080], [1440,900], [1366,768], [390,844]]) {
    await page.setViewportSize({ width, height });
    await fit();
    await page.screenshot({ path: path.join(output, width + 'x' + height + '.png') });
  }
  const checkContrast = async () => {
    if (!process.env.AXE_SCRIPT) return;
    await page.evaluate(await fs.readFile(process.env.AXE_SCRIPT, 'utf8'));
    const violations = await page.evaluate(async () => (await window.axe.run({
      runOnly: { type: 'rule', values: ['color-contrast'] },
    })).violations.map(({ id, nodes }) => [id, nodes.map((node) => node.target)]));
    assert.deepEqual(violations, []);
  };
  await checkContrast();
  const toggle = page.getByRole('button', { name: 'Afficher ou réduire le menu' });
  await toggle.click();
  await page.getByRole('navigation').waitFor();
  await page.getByRole('button', { name: 'Fermer le menu', exact: true }).click({ position: { x: 360, y: 100 } });
  assert.equal(await page.getByRole('navigation').isVisible(), false);

  await page.setViewportSize({ width: 1440, height: 900 });
  await toggle.click();
  assert.equal(await page.locator('.erp-shell').evaluate((node) => node.classList.contains('compact')), true);
  await toggle.click();
  const group = page.locator('.erp-nav summary').filter({ hasText: 'Scolarité' });
  await group.click();
  assert.equal(await group.evaluate((node) => node.parentElement.open), false);
  await group.click();

  const favorite = page.getByRole('button', { name: 'Ajouter ou retirer des favoris' });
  await favorite.click();
  assert.equal(await favorite.getAttribute('aria-pressed'), 'true');
  assert.equal(await page.locator('.nav-favorites a').count(), 1);
  await favorite.click();

  await page.keyboard.press('Control+k');
  const search = page.getByRole('searchbox');
  await search.fill('emploi');
  await search.press('Enter');
  await page.locator('.current-crumb').getByText('Emploi du temps').waitFor();
  await page.keyboard.press('Control+k');
  await search.fill('massar');
  await page.getByRole('dialog').getByText('Import Massar').waitFor();
  await page.keyboard.press('Escape');
  await page.keyboard.press('Control+k');
  await search.fill(student.massar);
  await page.getByRole('dialog').getByRole('link', { name: student.first_name + ' ' + student.last_name }).click();
  await page.waitForFunction((massar) => document.querySelector('main input')?.value === massar, student.massar);

  const notices = page.getByRole('button', { name: 'Notifications' });
  await notices.click();
  await page.getByRole('dialog').getByText('Bienvenue', { exact: true }).waitFor();
  await page.keyboard.press('Escape');
  await page.locator('.breadcrumb a').click();
  await page.getByRole('button', { name: 'Personnaliser' }).click();
  await page.getByRole('checkbox', { name: 'Encaissements mensuels' }).uncheck();
  assert.equal(await page.locator('[data-widget=payments]').isVisible(), false);
  await page.keyboard.press('Escape');
  await page.reload();
  await page.locator('.dashboard-title h1').waitFor();
  assert.equal(await page.locator('[data-widget=payments]').isVisible(), false);
  await page.getByRole('button', { name: 'Personnaliser' }).click();
  await page.getByRole('checkbox', { name: 'Encaissements mensuels' }).check();
  await page.keyboard.press('Escape');
  const cycle = page.getByRole('combobox', { name: 'Cycle', exact: true });
  await cycle.selectOption('primaire');
  await page.waitForFunction(() => document.querySelector('.metric strong')?.textContent === '102');
  const klass = page.getByRole('combobox', { name: 'Classe', exact: true });
  await klass.selectOption({ label: '1AP-A' });
  await page.waitForFunction(() => document.querySelector('.metric strong')?.textContent === '17');
  await page.getByRole('combobox', { name: 'Période', exact: true }).selectOption('1');
  await page.waitForFunction(() => !document.querySelector('.dashboard-title p')?.textContent.includes('juin'));
  await page.locator('.dashboard-title h1').waitFor();
  const year = page.getByRole('combobox', { name: 'Année scolaire' });
  assert.equal(await year.inputValue(), '1');
  await year.selectOption(String(former));
  await page.waitForFunction(() => document.querySelector('.metric strong')?.textContent === '0');
  await year.selectOption('1');
  await page.waitForFunction(() => document.querySelector('.metric strong')?.textContent === '17');
  await page.locator('.export-menu summary').click();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Excel (.xlsx)' }).click();
  const file = await (await download).path();
  const content = await fs.readFile(file);
  const xml = await page.evaluate((bytes) => {
    const zip = window.fflate.unzipSync(new Uint8Array(bytes));
    return window.fflate.strFromU8(zip['xl/worksheets/sheet1.xml']);
  }, [...content]);
  assert.match(xml, /<v>17<\/v>/);
  await page.evaluate(() => { window.print = () => { document.body.dataset.printed = 'yes'; }; });
  await page.locator('.export-menu summary').click();
  await page.getByRole('button', { name: 'Imprimer / PDF' }).click();
  assert.equal(await page.locator('body').getAttribute('data-printed'), 'yes');
  const pdf = await page.pdf({ printBackground: true, format: 'A4' });
  assert.equal(pdf.subarray(0, 4).toString(), '%PDF');

  await page.locator('.erp-account summary').click();
  await page.getByRole('button', { name: 'Mot de passe', exact: true }).click();
  await page.getByText('Changer mon mot de passe', { exact: true }).waitFor();
  await page.getByRole('button', { name: 'Annuler', exact: true }).click();
  await page.locator('.erp-account summary').click();
  await page.getByRole('button', { name: 'Changer de langue' }).click();
  await page.waitForFunction(() => document.documentElement.dir === 'rtl');
  await page.locator('.dashboard-title h1').waitFor();
  await page.setViewportSize({ width: 390, height: 844 });
  await fit();
  await checkContrast();
  await page.screenshot({ path: path.join(output, '390x844-ar.png') });
  await page.locator('.erp-account summary').click();
  await page.getByRole('button', { name: 'تغيير اللغة' }).click();
  await page.locator('.dashboard-title h1').waitFor();
  await page.locator('.erp-account summary').click();
  await page.getByRole('button', { name: 'Déconnexion' }).click();
  await page.locator('input[type=email]').waitFor();
  await login('parent1@exemple.ma');
  await page.locator('[data-widget=children]').waitFor();
  await page.locator('[data-widget=billing]').waitFor();
  assert.equal(await page.locator('[data-widget=finance]').count(), 0);
  assert.equal(await page.locator('.erp-nav [data-k=students]').count(), 0);
  await page.locator('.erp-account summary').click();
  await page.getByRole('button', { name: 'Déconnexion' }).click();
  await page.locator('input[type=email]').waitFor();
  await login(teacher.email);
  await page.locator('[data-widget=teaching]').waitFor();
  assert.equal(await page.locator('[data-widget=finance]').count(), 0);
  assert.deepEqual(errors, []);
  console.log('Parcours Playwright validés. Captures dans ' + output);
} finally {
  await browser?.close();
  await server.stop();
}
