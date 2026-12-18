import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';

const BASE_URL = process.env.MIRA_URL || 'http://127.0.0.1:8765';
const OUT_DIR = process.env.MIRA_SHOTS_DIR || path.resolve('../../results/screenshots');
fs.mkdirSync(OUT_DIR, { recursive: true });

const ROUTES = [
  { id: '00-inicio', path: '/inicio', waitPlot: false },
  { id: '01-escena', path: '/escena', waitPlot: false },
  { id: '02-geometria', path: '/geometria', waitPlot: true },
  { id: '03-atmosfera', path: '/atmosfera', waitPlot: true },
  { id: '04-sincronizacion', path: '/sincronizacion', waitPlot: true },
  { id: '05-versiones', path: '/versiones', waitPlot: true },
  { id: '06-atlas', path: '/atlas', waitPlot: true },
  { id: '07-metricas', path: '/metricas', waitPlot: true },
  { id: '08-trl', path: '/trl', waitPlot: false },
  { id: '09-laboratorio', path: '/laboratorio', waitPlot: true },
  { id: '10-ciencia-abierta', path: '/ciencia-abierta', waitPlot: false },
];

async function waitBootstrapped(page) {
  await page.waitForFunction(() => {
    const readout = document.querySelector('.mira-timeline-readout');
    const title = document.querySelector('.mira-hero-title');
    return Boolean(readout && readout.textContent?.includes('t =') && title && title.textContent && title.textContent.length > 5);
  }, { timeout: 15000 });
}

async function waitReady(page, waitPlot) {
  const start = Date.now();
  while (Date.now() - start < 18000) {
    const ok = await page.evaluate((needPlot) => {
      const txt = document.body.innerText || '';
      if (/Calculando en motor Python|Cargando láminas|Cargando módulo|Cargando métricas|Cargando Roadmap|Inicializando escena 3D/i.test(txt)) return false;
      if (needPlot) {
        const plots = Array.from(document.querySelectorAll('.js-plotly-plot'));
        if (!plots.length) return false;
        return plots.every((p) => Array.isArray(p.data) && p.data.length > 0 && Array.isArray(p.data[0].x) && p.data[0].x.length > 0);
      }
      return txt.trim().length > 150;
    }, waitPlot);
    if (ok) break;
    await page.waitForTimeout(250);
  }
  await page.waitForTimeout(450);
}

const browser = await chromium.launch({
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: true,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'],
});

const consoleErrors = [];
const pageErrors = [];
const failedReqs = [];
let ignore400 = false;

const context = await browser.newContext({ viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1 });
const page = await context.newPage();
page.on('console', (m) => {
  if (m.type() === 'error') {
    const t = m.text();
    if (ignore400 && t.includes('400')) return;
    consoleErrors.push(t);
  }
});
page.on('pageerror', (e) => pageErrors.push(String(e)));
page.on('requestfailed', (req) => failedReqs.push(`${req.method()} ${req.url()}`));

await page.goto(`${BASE_URL}/escena`, { waitUntil: 'domcontentloaded', timeout: 30000 });
await waitBootstrapped(page);
await waitReady(page, false);

const viewResults = [];
for (const r of ROUTES) {
  await page.locator(`a.mira-rail-link[href="${r.path}"]`).click();
  await waitReady(page, r.waitPlot);
  if (r.path === '/escena') {
    await page.waitForSelector('#mira-3d-card canvas', { timeout: 15000 });
    await page.waitForTimeout(900);
  }
  const metrics = await page.evaluate(() => {
    const scrollX = document.documentElement.scrollWidth - window.innerWidth;
    const plots = Array.from(document.querySelectorAll('.js-plotly-plot')).map((el) => {
      const rect = el.getBoundingClientRect();
      return { w: Math.round(rect.width), h: Math.round(rect.height), traces: Array.isArray(el.data) ? el.data.length : 0 };
    });
    return { scrollX, plots };
  });
  await page.screenshot({ path: path.join(OUT_DIR, `${r.id}_1366x768.png`), fullPage: false });
  viewResults.push({ id: r.id, viewport: '1366x768', ...metrics });
}

// Verificar 800x600 y 1920x1080 en Escena y Temporal sin recargas abruptas
for (const [w, h] of [[800, 600], [1920, 1080]]) {
  await page.setViewportSize({ width: w, height: h });
  await page.goto(`${BASE_URL}/escena`, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await waitBootstrapped(page);
  for (const r of [ROUTES[1], ROUTES[3]]) {
    await page.locator(`a.mira-rail-link[href="${r.path}"]`).click();
    await waitReady(page, r.waitPlot);
    const scrollX = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    await page.screenshot({ path: path.join(OUT_DIR, `${r.id}_${w}x${h}.png`), fullPage: false });
    viewResults.push({ id: r.id, viewport: `${w}x${h}`, scrollX });
  }
}

// Pruebas interactivas en 1366x768
await page.setViewportSize({ width: 1366, height: 768 });
await page.goto(`${BASE_URL}/escena`, { waitUntil: 'domcontentloaded' });
await waitBootstrapped(page);
await waitReady(page, false);

// 1) Cambiar escenario a bloqueo y verificar intervalo de pérdida
await page.selectOption('#mira-scenario-sel', 'bloqueo');
await page.waitForTimeout(900);
const bloqueoText = await page.evaluate(() => document.body.innerText);
const bloqueoOk = /Intervalos M < 0 dB:\s*\[/.test(bloqueoText);
await page.screenshot({ path: path.join(OUT_DIR, '09-escenario-bloqueo_1366x768.png'), fullPage: false });

// 2) Probar vista 3D con lluvia intensa supuesta (Avión 3D + gotas de lluvia)
await page.selectOption('#mira-scenario-sel', 'lluvia_intensa_supuesta');
await page.waitForSelector('#mira-3d-card canvas', { timeout: 15000 });
await page.waitForTimeout(1200);
const has3dCanvas = await page.evaluate(() => {
  const c = document.querySelector('#mira-3d-card canvas');
  return Boolean(c && c.getBoundingClientRect().width > 200 && c.getBoundingClientRect().height > 200);
});
await page.screenshot({ path: path.join(OUT_DIR, '10-escena-3d_1366x768.png'), fullPage: false });

// 2b) Cambiar cámara Superior / Lateral y Tren 3D
await page.getByRole('button', { name: 'Superior', exact: true }).click();
await page.waitForTimeout(500);
await page.screenshot({ path: path.join(OUT_DIR, '11-escena-superior_1366x768.png'), fullPage: false });
await page.getByRole('button', { name: 'Lateral', exact: true }).click();
await page.waitForTimeout(500);
await page.getByRole('button', { name: 'Perspectiva', exact: true }).click();
await page.getByRole('button', { name: /Tren 3D/i }).click();
await page.waitForTimeout(600);
await page.screenshot({ path: path.join(OUT_DIR, '12-escena-tren3d_1366x768.png'), fullPage: false });
await page.getByRole('button', { name: /Avión 3D/i }).click();

// 3) Probar vista 2D + animación temporal (Play/Pausar)
await page.getByRole('button', { name: /Vista 2D/i }).click();
await page.waitForTimeout(450);
await page.screenshot({ path: path.join(OUT_DIR, '13-escena-2d_1366x768.png'), fullPage: false });
const tBefore = await page.locator('.mira-timeline-readout').innerText();
await page.click('#mira-play-btn');
await page.waitForTimeout(600);
await page.click('#mira-play-btn');
const tAfter = await page.locator('.mira-timeline-readout').innerText();
const animationAdvanced = tBefore !== tAfter;

// 4) Probar error visible ante parámetro fuera de dominio (offset_m = 0)
ignore400 = true;
await page.getByRole('spinbutton', { name: 'Distancia lateral b' }).fill('0');
await page.click('#mira-btn-simular');
await page.waitForTimeout(500);
ignore400 = false;
const errorVisible = await page.locator('[role="alert"]').isVisible();
await page.click('#mira-btn-restaurar');
await page.waitForTimeout(500);

// 5) Probar comparador A/B en /versiones (v1 vs v1 => 0.000e+0)
await page.locator('a.mira-rail-link[href="/versiones"]').click();
await waitReady(page, true);
const selects = page.locator('.mira-compare-bar select');
await selects.nth(0).selectOption('v1');
await selects.nth(1).selectOption('v1');
await page.waitForTimeout(500);
const compareZeroOk = await page.evaluate(() => /0\.000e\+0/.test(document.body.innerText));

// 6) Probar Modo Sustentación guiado desde botón Demo Guiada
await page.getByRole('button', { name: /Demo Guiada/i }).click();
await page.waitForSelector('button:has-text("Siguiente")', { timeout: 10000 });
await waitReady(page, false);
await page.getByRole('button', { name: /Siguiente/i }).click();
await page.waitForTimeout(500);
const guidedAdvanced = await page.evaluate(() => /Escenario 2\/6/.test(document.body.innerText));
await page.screenshot({ path: path.join(OUT_DIR, '14-sustentacion-paso2_1366x768.png'), fullPage: false });

await browser.close();

const summary = {
  viewResults,
  interactive: { bloqueoOk, has3dCanvas, animationAdvanced, errorVisible, compareZeroOk, guidedAdvanced },
  consoleErrors,
  pageErrors,
  failedReqs,
};
console.log(JSON.stringify(summary, null, 2));

if (
  consoleErrors.length > 0 ||
  pageErrors.length > 0 ||
  failedReqs.length > 0 ||
  viewResults.some((v) => v.scrollX > 0) ||
  !bloqueoOk ||
  !has3dCanvas ||
  !animationAdvanced ||
  !errorVisible ||
  !compareZeroOk ||
  !guidedAdvanced
) {
  process.exit(1);
}
