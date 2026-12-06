// "Valores de las protecciones" (parte UI) — usuario, 2026-12-06:
// faltaban datos propios en Diferencial (tipo AC/A/F/B), DPS (clase +
// corriente de descarga) y Tablero (polos del IGA). El amperaje del
// IGA YA se calculaba — este cambio solo lo relabela como "Breaker
// (IGA)" para que quede claro qué protección es. La advertencia de
// curva B/motor y tipo AC/motor se prueba en capa pura (sin UI, ver
// test_valores_protecciones_puro.mjs — hoy no hay selector de "Tipo de
// equipo NEC" en el formulario de equipo para producir un MOTOR desde
// el navegador).
import { chromium } from "playwright";
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 1400 } });
const errores = [];
page.on("pageerror", (e) => errores.push(String(e)));
await page.goto(process.env.BASE_URL || "http://localhost:4343", { waitUntil: "networkidle" });

function assert(cond, msg) {
  if (!cond) { console.error("FALLO:", msg); process.exitCode = 1; } else { console.log("OK:", msg); }
}

await page.getByRole("button", { name: "Normativa", exact: true }).click();
await page.waitForTimeout(150);
await page.getByRole("button", { name: "NEC ▾" }).click();
await page.getByRole("button", { name: "IEC", exact: true }).click();
await page.getByRole("button", { name: "Validar", exact: true }).click();
await page.waitForTimeout(200);
const botonContinuar = page.getByRole("button", { name: "Continuar y recalcular", exact: true });
if (await botonContinuar.count()) { await botonContinuar.click(); await page.waitForTimeout(200); }

await page.getByRole("button", { name: "Tableros", exact: true }).click();
await page.waitForTimeout(300);

// --- 1. Diferencial con tipo F ---
await page.getByRole("button", { name: "+ Nuevo diferencial" }).click();
await page.getByPlaceholder("Ej: ID planta baja").fill("ID bomba");
await page.locator("select").filter({ has: page.locator('option:has-text("AC — cargas lineales")') }).selectOption({ label: "F — variador de frecuencia monofásico" });
await page.getByRole("button", { name: "+ Crear diferencial" }).click();
await page.waitForTimeout(200);
assert((await page.getByText(/Tipo F/).count()) >= 1, "El diferencial recién creado muestra 'Tipo F' en su resumen");

// --- 2. Tablero con DPS (clase + kA) y polos del IGA ---
await page.getByRole("button", { name: "+ Nuevo tablero" }).click();
await page.getByPlaceholder("Ej: Tablero principal, Subpanel cocina").fill("TD-Protecciones");
await page.getByPlaceholder("Desde la fuente de energía").fill("10");
await page.locator("label", { hasText: "Polos del IGA" }).locator("xpath=following-sibling::input[1]").fill("3");
await page.getByText("¿Lleva protector contra sobretensiones (DPS)?", { exact: true }).click();
await page.waitForTimeout(100);
const selectClaseDPS = page.locator("select").filter({ has: page.locator('option:has-text("Clase II")') });
assert((await selectClaseDPS.count()) === 1, "Al marcar '¿Lleva DPS?' aparece el selector de Clase");
await selectClaseDPS.selectOption({ label: "Clase II — caso general, en el cuadro principal" });
await page.getByPlaceholder("Ficha técnica del DPS").fill("15");
await page.getByRole("button", { name: "+ Crear tablero" }).click();
await page.waitForTimeout(300);

// --- 3. Reabrir para editar: los 3 datos nuevos quedaron guardados ---
await page.locator('[aria-label="Editar tablero TD-Protecciones"]').click();
await page.waitForTimeout(200);
const polosGuardados = await page.locator("label", { hasText: "Polos del IGA" }).locator("xpath=following-sibling::input[1]").inputValue();
assert(polosGuardados === "3", `Los polos del IGA quedan guardados al reabrir (real: "${polosGuardados}")`);
const claseGuardada = await page.locator("select").filter({ has: page.locator('option:has-text("Clase II")') }).inputValue();
assert(claseGuardada === "II", `La Clase del DPS queda guardada al reabrir (real: "${claseGuardada}")`);
const kaGuardada = await page.getByPlaceholder("Ficha técnica del DPS").inputValue();
assert(kaGuardada === "15", `La corriente de descarga queda guardada al reabrir (real: "${kaGuardada}")`);
await page.getByRole("button", { name: "Cancelar", exact: true }).click();

// --- 4. El amperaje del tablero (columna ya existente) ahora se relabela explícitamente como IGA ---
await page.getByRole("button", { name: "Informe técnico", exact: true }).click();
await page.waitForTimeout(300);
assert((await page.getByText("Breaker (IGA)", { exact: true }).count()) === 1, "La columna 'Breaker' de la tabla de Tableros se relabela como 'Breaker (IGA)'");

console.log("\nErrores de página:", errores);
assert(errores.length === 0, "Sin errores de página en todo el flujo");

await browser.close();
