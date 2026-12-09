// ID corto de equipo "C1-E1" como prefijo en los selectores de equipo
// del Plano (BACKLOG item 7, Parte A) — usuario, 2026-12-06: "en vez
// de elegirlo de una lista larga". Prueba la UI real: el selector
// "¿Equipo ya ingresado?" muestra "C1-E1 — ..."/"C1-E2 — ..." como
// prefijo de cada opción, y se recalcula si el circuito se renombra.
import { chromium } from "playwright";
import { fileURLToPath } from "url";
const DIR = fileURLToPath(new URL(".", import.meta.url));

const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 1300 } });
const errores = [];
page.on("pageerror", (e) => errores.push(String(e)));
await page.goto(process.env.BASE_URL || "http://localhost:4343", { waitUntil: "networkidle" });

function assert(cond, msg) {
  if (!cond) { console.error("FALLO:", msg); process.exitCode = 1; } else { console.log("OK:", msg); }
}

// --- 1. Circuito "C1" (autosugerido) con 2 equipos: "Lámpara" (C1-E1) y "Tomacorriente" (C1-E2) ---
await page.getByRole("button", { name: "Circuitos y resultados", exact: true }).click();
await page.waitForTimeout(300);
await page.getByPlaceholder("Ej: Iluminación cocina").fill("Circuito ID corto");
await page.locator("label", { hasText: "Distancia (m)" }).locator("xpath=following-sibling::input[1]").fill("10");
await page.getByRole("button", { name: "+ Crear circuito" }).click();
await page.waitForTimeout(200);

await page.getByPlaceholder("Ej: Refrigerador").fill("Lámpara");
await page.locator("label", { hasText: "P unitaria (W)" }).locator("xpath=following-sibling::input[1]").fill("15");
await page.getByRole("button", { name: "+ Agregar equipo" }).click();
await page.waitForTimeout(200);

await page.getByPlaceholder("Ej: Refrigerador").fill("Tomacorriente");
await page.locator("label", { hasText: "P unitaria (W)" }).locator("xpath=following-sibling::input[1]").fill("100");
await page.getByRole("button", { name: "+ Agregar equipo" }).click();
await page.waitForTimeout(200);

// --- 2. Plano: calibrar y entrar en modo "Colocar equipo" ---
await page.getByRole("button", { name: "Esquemas", exact: true }).click();
await page.waitForTimeout(150);
await page.getByRole("button", { name: "Plano", exact: true }).click();
await page.waitForTimeout(300);
await page.locator('input[type="file"][accept="image/*,application/pdf"]').setInputFiles(DIR + "fixtures/plano_test.png");
await page.waitForTimeout(400);

const panelPlano = page.locator('div[style*="grid-template-columns: 1fr 280px"]').first();
await panelPlano.getByRole("button", { name: "Colocar equipo", exact: true }).click();
await page.waitForTimeout(150);

const selectEquipoYaIngresado = panelPlano.locator("select", { hasText: "¿Equipo ya ingresado?" });
const opcionesTexto = await selectEquipoYaIngresado.locator("option").allTextContents();

// --- 3. Las opciones muestran "C1-E1 — .../"C1-E2 — ..." como prefijo ---
assert(opcionesTexto.some((t) => t.startsWith("C1-E1 — Lámpara")), `Alguna opción empieza con "C1-E1 — Lámpara" (reales: ${JSON.stringify(opcionesTexto)})`);
assert(opcionesTexto.some((t) => t.startsWith("C1-E2 — Tomacorriente")), `Alguna opción empieza con "C1-E2 — Tomacorriente" (reales: ${JSON.stringify(opcionesTexto)})`);

// --- 4. Renombrar el circuito a "Cocina": el prefijo se recalcula (a diferencia de Equipo.etiqueta, que quedaría en "C1-E1") ---
await page.getByRole("button", { name: "Circuitos y resultados", exact: true }).click();
await page.waitForTimeout(300);
await page.getByRole("button", { name: "Editar circuito Circuito ID corto" }).click();
await page.waitForTimeout(150);
await page.locator("label").filter({ hasText: /^Etiqueta$/ }).first().locator("xpath=following-sibling::input[1]").fill("Cocina");
await page.getByRole("button", { name: "Guardar cambios" }).click();
await page.waitForTimeout(200);

await page.getByRole("button", { name: "Esquemas", exact: true }).click();
await page.waitForTimeout(150);
await page.getByRole("button", { name: "Plano", exact: true }).click();
await page.waitForTimeout(300);
await panelPlano.getByRole("button", { name: "Colocar equipo", exact: true }).click();
await page.waitForTimeout(150);
const opcionesTrasRenombrar = await selectEquipoYaIngresado.locator("option").allTextContents();
assert(opcionesTrasRenombrar.some((t) => t.startsWith("Cocina-E1 — Lámpara")), `Tras renombrar el circuito, el prefijo pasa a "Cocina-E1" (reales: ${JSON.stringify(opcionesTrasRenombrar)})`);

console.log("\nErrores de página:", errores);
assert(errores.length === 0, "Sin errores de página en todo el flujo");

await browser.close();
