// Resumen OK/advertencia/error clickeable en "Advertencias de
// integridad del proyecto" (Informe técnico) — usuario, 2026-12-06:
// "me gustaría que al tocar todo lo que está bien, advertencia y lo
// que está mal me señale con un resumen o mini lista para que el
// instalador esté consciente de esos datos". Antes el conteo era solo
// texto fijo y la lista de abajo solo nombraba las entradas CON
// problemas — las "OK" nunca se nombraban, solo se contaban.
import { chromium } from "playwright";

const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 1400 } });
const errores = [];
page.on("pageerror", (e) => errores.push(String(e)));
await page.goto(process.env.BASE_URL || "http://localhost:4343", { waitUntil: "networkidle" });

function assert(cond, msg) {
  if (!cond) { console.error("FALLO:", msg); process.exitCode = 1; } else { console.log("OK:", msg); }
}

// --- 0. Un tablero + circuito + equipo (deja al menos 1 entrada OK y 1 con problemas: el tablero sin alimentador declarado avisa) ---
await page.getByRole("button", { name: "Tableros", exact: true }).click();
await page.waitForTimeout(200);
await page.getByRole("button", { name: "+ Nuevo tablero" }).click();
await page.getByPlaceholder("Ej: Tablero principal, Subpanel cocina").fill("TD-Integridad");
await page.getByRole("button", { name: "+ Crear tablero" }).click();
await page.waitForTimeout(200);

await page.getByRole("button", { name: "Circuitos y resultados", exact: true }).click();
await page.waitForTimeout(200);
await page.getByPlaceholder("Ej: Iluminación cocina").fill("Circuito Integridad");
await page.locator("label", { hasText: "Distancia (m)" }).locator("xpath=following-sibling::input[1]").fill("10");
await page.getByRole("button", { name: "+ Crear circuito" }).click();
await page.waitForTimeout(200);
await page.getByPlaceholder("Ej: Refrigerador").fill("Equipo Integridad");
await page.locator("label", { hasText: "P unitaria (W)" }).locator("xpath=following-sibling::input[1]").fill("150");
await page.getByRole("button", { name: "+ Agregar equipo" }).click();
await page.waitForTimeout(200);

// --- 1. Abrir Informe técnico: el resumen interactivo existe, sin ninguna categoría abierta por defecto ---
await page.getByRole("button", { name: "Informe técnico", exact: true }).click();
await page.waitForTimeout(300);
const interactivo = page.locator("#informe-integridad-interactivo");
assert(await interactivo.isVisible(), "El bloque interactivo de integridad existe y es visible en pantalla");

const spanOK = interactivo.getByText(/\d+ OK/, { exact: false });
const spanAdvertencia = interactivo.getByText(/\d+ advertencia/, { exact: false });
assert(await spanOK.count() === 1, "Hay un conteo clickeable de 'OK'");
assert(await spanAdvertencia.count() === 1, "Hay un conteo clickeable de 'advertencia(s)'");

const textoOKAntes = await spanOK.textContent();
const cantidadOK = parseInt(textoOKAntes, 10);
console.log("Entradas OK reportadas:", cantidadOK);

// --- 2. Tocar "OK": despliega la mini-lista con nombres (antes nunca se nombraban) ---
await spanOK.click();
await page.waitForTimeout(150);
if (cantidadOK > 0) {
  assert((await interactivo.getByText(/equipo "Equipo Integridad"/).count()) > 0, "Al tocar 'OK' aparece la entrada nombrada del equipo (sin problemas propios)");
}

// --- 3. Tocar "OK" de nuevo: se cierra (toggle) ---
await spanOK.click();
await page.waitForTimeout(150);
assert((await interactivo.getByText(/equipo "Equipo Integridad"/).count()) === 0, "Tocar 'OK' de nuevo cierra la mini-lista (toggle)");

// --- 4. Tocar "advertencia(s)": muestra una categoría DISTINTA a la de "OK" ---
await spanAdvertencia.click();
await page.waitForTimeout(150);
const textoTrasAdvertencia = await interactivo.textContent();
console.log("Contenido tras tocar 'advertencia(s)':", textoTrasAdvertencia.slice(0, 300));
assert(/tablero "TD-Integridad"/.test(textoTrasAdvertencia), "La categoría 'advertencia(s)' nombra el tablero con problemas (distinta de 'OK')");
assert(!/equipo "Equipo Integridad"/.test(textoTrasAdvertencia), "La categoría 'advertencia(s)' NO repite la entrada 'OK' del equipo");

// --- 5. La versión de impresión (oculta en pantalla) existe y trae las 3 categorías siempre, para no perder nada al imprimir ---
const impresion = page.locator("#informe-integridad-impresion");
assert((await impresion.count()) === 1, "Existe el bloque de versión impresa (oculto en pantalla, visible solo al imprimir)");
assert(!(await impresion.isVisible()), "El bloque de impresión está oculto EN PANTALLA (display:none salvo @media print)");

console.log("\nErrores de página:", errores);
assert(errores.length === 0, "Sin errores de página en todo el flujo");

await browser.close();
