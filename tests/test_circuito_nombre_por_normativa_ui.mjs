// Nombre del nodo "Circuito" según familia de normativa — usuario,
// 2026-12-06, probando en su PC con normativa NEC: "'PIA' ... eso
// podría llevar a confusión para quien esté utilizando el programa
// por que esa es una característica de la normativa europea". "PIA"
// (Pequeño Interruptor Automático) es terminología de la familia IEC
// (España/Europa) — con NEC o CIEN (familias americanas) el nodo debe
// decir "Circuito (Breaker)" en su lugar. Ver nombreComponentePorNormativa
// en shared/data/bibliotecaComponentes.ts.
import { chromium } from "playwright";
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const page = await browser.newPage();
const errores = [];
page.on("pageerror", (e) => errores.push(String(e)));
await page.goto(process.env.BASE_URL || "http://localhost:4343", { waitUntil: "networkidle" });

function assert(cond, msg) {
  if (!cond) { console.error("FALLO:", msg); process.exitCode = 1; } else { console.log("OK:", msg); }
}

await page.getByRole("button", { name: "Esquemas", exact: true }).click();
await page.waitForTimeout(150);
await page.getByRole("button", { name: "Diagrama unifilar", exact: true }).click();
await page.waitForTimeout(200);
const panelDiagrama = page.locator("div", { hasText: "Diagrama unifilar" }).filter({ has: page.locator("select") }).first();
const selectTipo = panelDiagrama.locator("select").filter({ has: page.locator('option:has-text("Acometida")') });

// --- 1. Por defecto (NEC, Config.normativaPorDefecto) → "Circuito (Breaker)", nunca "Circuito (PIA)" ---
const opcionesNEC = await selectTipo.locator("option").allTextContents();
assert(opcionesNEC.includes("Circuito (Breaker)"), `Con NEC (por defecto) el nodo dice "Circuito (Breaker)" (real: ${opcionesNEC.join(", ")})`);
assert(!opcionesNEC.includes("Circuito (PIA)"), "Con NEC no aparece \"Circuito (PIA)\" (terminología IEC/europea)");

// --- 2. Cambiar a normativa IEC (REBT España) → "Circuito (PIA)" ---
await page.getByRole("button", { name: "Normativa", exact: true }).click();
await page.waitForTimeout(150);
await page.getByRole("button", { name: "NEC ▾" }).click();
await page.getByRole("button", { name: "IEC", exact: true }).click();
await page.getByRole("button", { name: "Validar", exact: true }).click();
await page.waitForTimeout(200);
const botonContinuar = page.getByRole("button", { name: "Continuar y recalcular", exact: true });
if (await botonContinuar.count()) {
  await botonContinuar.click();
  await page.waitForTimeout(200);
}
await page.getByRole("button", { name: "Esquemas", exact: true }).click();
await page.waitForTimeout(150);
await page.getByRole("button", { name: "Diagrama unifilar", exact: true }).click();
await page.waitForTimeout(200);

const opcionesIEC = await selectTipo.locator("option").allTextContents();
assert(opcionesIEC.includes("Circuito (PIA)"), `Con IEC (REBT España) el nodo dice "Circuito (PIA)" (real: ${opcionesIEC.join(", ")})`);
assert(!opcionesIEC.includes("Circuito (Breaker)"), "Con IEC no aparece \"Circuito (Breaker)\" (terminología NEC/americana)");

console.log("\nErrores de página:", errores);
assert(errores.length === 0, "Sin errores de página en todo el flujo");

await browser.close();
