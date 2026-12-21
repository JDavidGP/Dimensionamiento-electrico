// "Diagrama multifilar" rehecho para reusar el grafo de Diagrama
// unifilar (BACKLOG.md item 20, usuario 2026-12-21: "el diagrama
// multifilar es similar que el unifilar solo que se ve la cantidad de
// conductores y cómo están conectado... no es necesario tener plano").
// Prueba end-to-end: tablero + circuito reales, 1 conexión entre sus
// nodos en Diagrama unifilar, y "Diagrama multifilar" dibuja esa MISMA
// conexión con sus conductores reales (no la línea genérica).
import { chromium } from "playwright";

const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 1100 } });
const errores = [];
page.on("pageerror", (e) => errores.push(String(e)));
await page.goto((process.env.BASE_URL || "http://localhost:4343"), { waitUntil: "networkidle" });

function assert(cond, msg) {
  if (!cond) {
    console.error("FALLO:", msg);
    process.exitCode = 1;
  } else {
    console.log("OK:", msg);
  }
}

// --- 1. Un tablero y un circuito mono reales (circuito mono -> conductoresNeutro=1 por defecto) ---
await page.getByRole("button", { name: "Tableros", exact: true }).click();
await page.waitForTimeout(150);
await page.getByRole("button", { name: "+ Nuevo tablero", exact: true }).click();
await page.waitForTimeout(150);
await page.getByPlaceholder("Ej: Tablero principal, Subpanel cocina").fill("TD-MULTI");
await page.getByRole("button", { name: "+ Crear tablero" }).click();
await page.waitForTimeout(200);

await page.getByRole("button", { name: "Circuitos y resultados", exact: true }).click();
await page.waitForTimeout(200);
await page.getByPlaceholder("Ej: Iluminación cocina").fill("Circuito multifilar");
await page.locator("label", { hasText: "Distancia (m)" }).locator("xpath=following-sibling::input[1]").fill("5");
await page.getByRole("button", { name: "+ Crear circuito" }).click();
await page.waitForTimeout(200);

// --- 2. Diagrama unifilar: nodo de tablero + nodo de circuito, conectados ---
await page.getByRole("button", { name: "Esquemas", exact: true }).click();
await page.waitForTimeout(150);
await page.getByRole("button", { name: "Diagrama unifilar", exact: true }).click();
await page.waitForTimeout(200);

const panelDiagrama = page.getByText("Diagrama unifilar", { exact: true }).nth(1).locator("xpath=../..");
const selectTipoNodo = panelDiagrama.locator("select").first();
const inputNombreNodo = panelDiagrama.getByPlaceholder("Nombre (ej. Q1, TD-01)");
const selectEntidadNodo = panelDiagrama.locator("select").filter({ hasText: "Vincular a (opcional)" });
const botonAgregarNodo = panelDiagrama.getByRole("button", { name: "+ Agregar", exact: true });

async function agregarNodoVinculado(tipo, nombre, entidadLabel) {
  await selectTipoNodo.selectOption(tipo);
  await page.waitForTimeout(80);
  await inputNombreNodo.fill(nombre);
  await selectEntidadNodo.selectOption({ label: entidadLabel });
  await botonAgregarNodo.click();
  await page.waitForTimeout(100);
}

await agregarNodoVinculado("tablero_electrico", "ND-TD", "TD-MULTI");
await agregarNodoVinculado("circuito", "ND-C1", "C1");

await panelDiagrama.getByRole("button", { name: "Conectar", exact: true }).click();
await page.waitForTimeout(100);
await panelDiagrama.locator("svg text", { hasText: "TD-MULTI" }).first().click();
await page.waitForTimeout(80);
await panelDiagrama.locator("svg text", { hasText: "C1" }).first().click();
await page.waitForTimeout(150);

// --- 3. "Diagrama multifilar": misma conexión, dibujada con conductores reales ---
await page.getByRole("button", { name: "Diagrama multifilar", exact: true }).click();
await page.waitForTimeout(300);

const panelMultifilar = page.getByText(/Mismo diagrama que "Diagrama unifilar"/).locator("xpath=..");
const textoResumen = await panelMultifilar.textContent();
console.log("Texto resumen diagrama multifilar:", textoResumen);
assert(/1 conexión con cableado resuelto/.test(textoResumen), `El resumen informa 1 conexión con cableado resuelto (real: "${textoResumen}")`);

// Circuito mono bajo NEC: 1 fase (Negro, #2b2b2b) + 1 neutro (Blanco,
// #f2f2ec, cargado por defecto en un circuito mono) — cada conductor
// se dibuja con un halo + la línea de color real encima.
const lineasFase = panelMultifilar.locator('line[stroke="#2b2b2b"]');
const lineasNeutro = panelMultifilar.locator('line[stroke="#f2f2ec"]');
assert((await lineasFase.count()) >= 1, `Se dibuja al menos 1 línea de fase (Negro) (real: ${await lineasFase.count()})`);
assert((await lineasNeutro.count()) >= 1, `Se dibuja al menos 1 línea de neutro (Blanco) — el circuito mono siempre lleva neutro (real: ${await lineasNeutro.count()})`);

console.log("\nErrores de página:", errores);
assert(errores.length === 0, "Sin errores de página durante todo el flujo");

await browser.close();
