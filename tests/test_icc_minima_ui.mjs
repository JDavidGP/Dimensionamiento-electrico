// Icc MÍNIMA en el extremo de un circuito, en la UI real — BACKLOG item
// 13, hallazgo 2 (encontrado en la auditoría de cortocircuito del
// 2026-12-08, pospuesto esa vez, resuelto el 2026-12-09). A diferencia
// del chequeo de Icu vs. Icc máxima en la barra (ya existente, ver
// test_capacidad_interrupcion_ui.mjs), este chequeo compara la Icc
// MÍNIMA en el extremo de CADA circuito (impedancia propia sumada,
// c≈0.95) contra el disparo magnético garantizado de su curva declarada
// (B/C/D, select "Curva de disparo del breaker/PIA" del circuito) — sin
// comparar nada si no se declaró curva.
import { chromium } from "playwright";

const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 1400 } });
const errores = [];
page.on("pageerror", (e) => errores.push(String(e)));
await page.goto(process.env.BASE_URL || "http://localhost:4343", { waitUntil: "networkidle" });

function assert(cond, msg) {
  if (!cond) { console.error("FALLO:", msg); process.exitCode = 1; } else { console.log("OK:", msg); }
}

// --- 0. Comercial/industrial + IEC_ES ---
await page.getByRole("button", { name: "Normativa", exact: true }).click();
await page.waitForTimeout(200);
await page.getByRole("button", { name: "Comercial / Industrial", exact: true }).click();
await page.waitForTimeout(150);
await page.getByRole("button", { name: "NEC ▾" }).click();
await page.getByRole("button", { name: "IEC", exact: true }).click();
await page.getByRole("button", { name: "Validar", exact: true }).click();
await page.waitForTimeout(250);

await page.getByRole("button", { name: "Tableros", exact: true }).click();
await page.waitForTimeout(300);

// --- 1. Transformador chico a propósito (10kVA/400V/4%/aceite, Icc en bornes ≈0.36kA) — necesario para que la curva D
// (requiere 20×breaker) falle con un breaker modesto sin romper el límite de caída de tensión del propio alimentador ---
await page.getByRole("button", { name: "+ Nuevo transformador" }).click();
await page.getByPlaceholder("Ej: Transformador reductor 480V→240V").fill("TR-ICCMIN");
await page.getByRole("button", { name: "Tri", exact: true }).first().click();
await page.getByPlaceholder("Ej: 480").fill("13800");
await page.getByPlaceholder("Ej: 240").fill("400");
await page.getByPlaceholder("Ej: 75").fill("10");
await page.getByPlaceholder("Ej: 4", { exact: true }).fill("4");
await page.getByRole("button", { name: "Aceite", exact: true }).click();
await page.getByRole("button", { name: "+ Crear transformador" }).click();
await page.waitForTimeout(250);

await page.getByRole("button", { name: "+ Nuevo tablero" }).click();
await page.getByPlaceholder("Ej: Tablero principal, Subpanel cocina").fill("TD-ICCMIN");
const selectOrigen = page.locator("select").filter({ has: page.locator('option:has-text("TR-ICCMIN")') });
await selectOrigen.selectOption({ label: "TR-ICCMIN (tri · 13800V→400V)" });
await page.waitForTimeout(150);
await page.getByPlaceholder("Desde la fuente de energía").fill("20");
await page.getByRole("button", { name: "+ Crear tablero" }).click();
await page.waitForTimeout(250);

// --- 2. 3 circuitos en TD-ICCMIN (12kW/12kW/1.5kW, breaker 20A en los 2 primeros): con Icc en la barra ≈0.36kA,
// el umbral de curva D (20×20A=400A) supera la Icc mínima real en el extremo del circuito, mientras el de curva B
// (5×20A=100A) queda cómodamente por debajo — y el circuito sin curva no se compara contra nada ---
await page.getByRole("button", { name: "Circuitos y resultados", exact: true }).click();
await page.waitForTimeout(300);

async function crearCircuitoConCurva(nombre, curva, potenciaW) {
  await page.getByPlaceholder("Ej: Iluminación cocina").fill(nombre);
  await page.getByRole("button", { name: "Tri", exact: true }).first().click();
  await page.locator("label", { hasText: "Distancia (m)" }).locator("xpath=following-sibling::input[1]").fill("15");
  if (curva) {
    await page.locator("label", { hasText: "Protección del circuito" }).locator("..").locator("select").first().selectOption(curva);
  }
  await page.getByRole("button", { name: "+ Crear circuito" }).click();
  await page.waitForTimeout(200);
  await page.getByLabel(`Tablero de ${nombre}`).selectOption({ label: "TD-ICCMIN" });
  await page.waitForTimeout(150);
  await page.getByPlaceholder("Ej: Refrigerador").first().fill(`Carga de ${nombre}`);
  await page.locator("label", { hasText: "P unitaria (W)" }).first().locator("xpath=following-sibling::input[1]").fill(String(potenciaW));
  await page.getByRole("button", { name: "+ Agregar equipo" }).first().click();
  await page.waitForTimeout(200);
}

await crearCircuitoConCurva("Circuito curva D riesgo", "D", 12000);
await crearCircuitoConCurva("Circuito curva B ok", "B", 12000);
await crearCircuitoConCurva("Circuito sin curva", null, 1500);

// --- 3. Ir a Tableros y confirmar el chequeo automático completo ---
await page.getByRole("button", { name: "Tableros", exact: true }).click();
await page.waitForTimeout(300);

assert((await page.getByText(/✗ 1 circuito con Icc mínima insuficiente.*Circuito curva D riesgo/).count()) === 1, "El circuito con curva D (requiere 20×breaker) aparece como insuficiente");
assert((await page.getByText(/1 circuito de este tablero sin curva de disparo/).count()) === 1, "El circuito sin curva declarada se reporta aparte, sin comparar nada");
assert((await page.getByText(/✗ 1 circuito con Icc mínima insuficiente/).count()) === 1, "Solo 1 circuito en la lista de insuficientes (el de curva B NO aparece ahí)");

console.log("\nErrores de página:", errores);
assert(errores.length === 0, "Sin errores de página en todo el flujo");

await browser.close();
