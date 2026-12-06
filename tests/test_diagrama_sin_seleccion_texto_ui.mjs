// Texto seleccionado accidentalmente al arrastrar en el Diagrama
// unifilar (usuario, 2026-12-06, probando en su PC: "MEDIDOR"/"GND"
// quedaron resaltados en azul en una captura, típico de selección de
// texto del navegador en vez de arrastrar el nodo). Causa confirmada:
// el <svg> del Plano (PlanoCanvas.jsx) ya tenía `userSelect: "none"`
// justo para esto, pero el <svg> del Diagrama unifilar nunca lo tuvo
// — un arrastre que cruza por encima de la etiqueta de un nodo
// disparaba la selección de texto nativa del navegador en vez de
// (solo) mover el nodo. Verificado ANTES de este fix: el mismo gesto
// seleccionaba texto de verdad ("MEDI"); con el fix, la selección
// queda vacía.
import { chromium } from "playwright";

const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 1100 } });
const errores = [];
page.on("pageerror", (e) => errores.push(String(e)));
await page.goto(process.env.BASE_URL || "http://localhost:4343", { waitUntil: "networkidle" });

function assert(cond, msg) {
  if (!cond) { console.error("FALLO:", msg); process.exitCode = 1; } else { console.log("OK:", msg); }
}

await page.getByRole("button", { name: "Esquemas", exact: true }).click();
await page.waitForTimeout(150);
await page.getByRole("button", { name: "Diagrama unifilar", exact: true }).click();
await page.waitForTimeout(300);

const panelDiagrama = page.getByRole("button", { name: "⇅ Autoorganizar" }).locator("xpath=ancestor::div[2]");

async function agregarNodo(tipo, nombre) {
  await panelDiagrama.locator("select").first().selectOption({ label: tipo });
  await page.getByPlaceholder("Nombre (ej. Q1, TD-01)").fill(nombre);
  await page.getByRole("button", { name: "+ Agregar", exact: true }).click();
  await page.waitForTimeout(150);
}
await agregarNodo("Acometida", "MEDIDOR");
await agregarNodo("Tablero eléctrico", "GND");

async function seleccionDeTexto() {
  return page.evaluate(() => window.getSelection().toString());
}

// --- 1. Arrastrar en modo "Mover" (lienzo completo), cruzando por
//     encima de la etiqueta de un nodo — no debe seleccionar texto ---
await page.getByRole("button", { name: "Mover", exact: true }).click();
await page.waitForTimeout(100);
const textoMedidor = panelDiagrama.locator("svg text", { hasText: "MEDIDOR" }).first();
const box = await textoMedidor.boundingBox();
await page.mouse.move(box.x, box.y);
await page.mouse.down();
await page.mouse.move(box.x + 300, box.y + 10, { steps: 10 });
await page.mouse.up();
await page.waitForTimeout(100);
assert((await seleccionDeTexto()) === "", "Arrastrar la vista cruzando por encima de la etiqueta 'MEDIDOR' no selecciona texto");

// --- 2. Arrastrar un nodo directamente agarrándolo por su propio texto ---
const textoGnd = panelDiagrama.locator("svg text", { hasText: "GND" }).first();
const boxGnd = await textoGnd.boundingBox();
await page.mouse.move(boxGnd.x, boxGnd.y);
await page.mouse.down();
await page.mouse.move(boxGnd.x + 80, boxGnd.y + 60, { steps: 8 });
await page.mouse.up();
await page.waitForTimeout(100);
assert((await seleccionDeTexto()) === "", "Arrastrar un nodo agarrándolo por su propia etiqueta tampoco selecciona texto");

console.log("\nErrores de página:", errores);
assert(errores.length === 0, "Sin errores de página durante todo el flujo");

await browser.close();
