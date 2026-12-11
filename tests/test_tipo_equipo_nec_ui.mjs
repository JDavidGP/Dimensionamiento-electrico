// Selector "Tipo de equipo (NEC)" en FormularioEquipo.tsx — usuario,
// 2026-12-06: descubierto al implementar la advertencia "curva B +
// motor" (ver BACKLOG.md item 10) que no existía NINGÚN selector para
// esto — un equipo cargado a mano quedaba SIEMPRE en "Carga general".
// Cierra el hueco y confirma que, ahora sí, la advertencia de curva B
// + motor (ya implementada antes, probada solo en capa pura) dispara
// desde el navegador real.
import { chromium } from "playwright";
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 1400 } });
const errores = [];
page.on("pageerror", (e) => errores.push(String(e)));
await page.goto(process.env.BASE_URL || "http://localhost:4343", { waitUntil: "networkidle" });

function assert(cond, msg) {
  if (!cond) { console.error("FALLO:", msg); process.exitCode = 1; } else { console.log("OK:", msg); }
}

await page.getByRole("button", { name: "Circuitos y resultados", exact: true }).click();
await page.waitForTimeout(200);
await page.getByPlaceholder("Ej: Iluminación cocina").fill("Bomba de agua");
await page.locator("label", { hasText: "Distancia (m)" }).locator("xpath=following-sibling::input[1]").fill("10");
await page.getByRole("button", { name: "+ Crear circuito" }).click();
await page.waitForTimeout(200);

// --- 1. Por defecto, el selector queda en "Carga general" ---
const selectTipoEquipo = page.locator("select").filter({ has: page.locator('option:has-text("Motor (Art. 430.24)")') });
assert((await selectTipoEquipo.count()) === 1, "Existe el selector 'Tipo de equipo (NEC)' en el formulario de equipo");
assert((await selectTipoEquipo.inputValue()) === "CARGA_GENERAL", "Por defecto queda en 'Carga general', sin forzar nada");

// --- 2. Elegir "Motor" muestra el campo de LRA, antes inalcanzable ---
assert((await page.getByPlaceholder(/subestimarse/).count()) === 0, "Sin elegir Motor, el campo de LRA no aparece");
await selectTipoEquipo.selectOption({ label: "Motor (Art. 430.24)" });
await page.waitForTimeout(100);
const inputLRA = page.getByPlaceholder(/subestimarse/);
assert((await inputLRA.count()) === 1, "Al elegir Motor, aparece el campo de corriente de rotor bloqueado (LRA)");
await inputLRA.fill("45");

await page.getByPlaceholder("Ej: Refrigerador").fill("Bomba 1HP");
await page.locator("label", { hasText: "P unitaria (W)" }).locator("xpath=following-sibling::input[1]").fill("750");
await page.getByRole("button", { name: "+ Agregar equipo" }).click();
await page.waitForTimeout(200);

// --- 3. Marcar curva B en el circuito dispara la advertencia real (antes solo probada en capa pura) ---
// La curva de disparo (B/C/D/K/Z) se gateó a IEC (usuario, 2026-12-11:
// B/C/D es IEC 60898-1/60947-2, no UL 489 — un breaker NEC/CIEN normal
// no la lleva) — hay que cambiar de normativa para llegar al selector.
await page.getByRole("button", { name: "Normativa", exact: true }).click();
await page.waitForTimeout(150);
await page.getByRole("button", { name: "NEC ▾" }).click();
await page.getByRole("button", { name: "IEC", exact: true }).click();
await page.getByRole("button", { name: "Validar", exact: true }).click();
await page.waitForTimeout(250);
const botonContinuar = page.getByRole("button", { name: "Continuar y recalcular", exact: true });
if (await botonContinuar.count()) { await botonContinuar.click(); await page.waitForTimeout(200); }

await page.getByRole("button", { name: "Circuitos y resultados", exact: true }).click();
await page.waitForTimeout(200);
await page.locator('[aria-label="Editar circuito Bomba de agua"]').click();
await page.waitForTimeout(150);
const selectCurva = page.locator("select").filter({ has: page.locator('option:has-text("B — resistivo")') });
await selectCurva.selectOption({ label: "B — resistivo/iluminación (3-5×In)" });
await page.getByRole("button", { name: "Guardar cambios" }).click();
await page.waitForTimeout(300);

assert(
  (await page.getByText(/Breaker curva B con un motor en el circuito/).count()) >= 1,
  "La advertencia de curva B + motor aparece en 'Circuitos y resultados' usando el flujo real de UI (ya no solo en capa pura)"
);

console.log("\nErrores de página:", errores);
assert(errores.length === 0, "Sin errores de página en todo el flujo");

await browser.close();
