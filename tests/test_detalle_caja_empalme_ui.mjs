// Detalle por ducto al abrir una caja de empalme — BACKLOG.md item 6,
// Parte B simplificada (usuario, 2026-12-08: "procedamos con el
// primero" — un resumen de SOLO LECTURA agrupado por ducto; la
// conexión interna editable queda para una versión futura, "como
// tutorial de conexión"). A diferencia de "Pasan por acá" (lista plana
// y deduplicada, ya existente), esto agrupa CADA ducto que converge en
// la caja por separado, incluyendo uno ya trazado pero todavía sin
// ningún vínculo.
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

// --- 1. Dos circuitos (no hace falta equipos para esta prueba) ---
await page.getByRole("button", { name: "Circuitos y resultados", exact: true }).click();
await page.waitForTimeout(300);
await page.getByPlaceholder("Ej: Iluminación cocina").fill("Circuito A detalle");
await page.locator("label", { hasText: "Distancia (m)" }).locator("xpath=following-sibling::input[1]").fill("5");
await page.getByRole("button", { name: "+ Crear circuito" }).click();
await page.waitForTimeout(200);
await page.getByPlaceholder("Ej: Iluminación cocina").fill("Circuito B detalle");
await page.locator("label", { hasText: "Distancia (m)" }).locator("xpath=following-sibling::input[1]").fill("5");
await page.getByRole("button", { name: "+ Crear circuito" }).click();
await page.waitForTimeout(200);

// --- 2. Plano: imagen + calibración ---
await page.getByRole("button", { name: "Esquemas", exact: true }).click();
await page.waitForTimeout(150);
await page.getByRole("button", { name: "Plano", exact: true }).click();
await page.waitForTimeout(300);
await page.locator('input[type="file"][accept="image/*,application/pdf"]').setInputFiles(DIR + "fixtures/plano_test.png");
await page.waitForTimeout(400);

const panelPlano = page.locator('div[style*="grid-template-columns: 1fr 280px"]').first();
const svgPlano = panelPlano.locator("svg").last();
const REGEX_PAN_ZOOM = /translate\(([-\d.]+),([-\d.]+)\) scale\(([-\d.]+)\)/;
async function grupoPanZoomPlano() {
  const grupos = await panelPlano.locator("svg > g").all();
  for (const g of grupos) {
    const t = await g.getAttribute("transform");
    if (t && REGEX_PAN_ZOOM.test(t)) return g;
  }
  throw new Error("No se encontró el grupo de pan/zoom del Plano.");
}
async function puntoPantallaDesdeImagen(puntoImagen) {
  const grupo = await grupoPanZoomPlano();
  const box = await svgPlano.boundingBox();
  const t = await grupo.getAttribute("transform");
  const m = t.match(REGEX_PAN_ZOOM);
  const panX = parseFloat(m[1]), panY = parseFloat(m[2]), zoom = parseFloat(m[3]);
  return { x: box.x + puntoImagen.x * zoom + panX, y: box.y + puntoImagen.y * zoom + panY };
}
async function click(puntoImagen) {
  const p = await puntoPantallaDesdeImagen(puntoImagen);
  await page.mouse.click(p.x, p.y);
  await page.waitForTimeout(100);
}

await panelPlano.getByRole("button", { name: "Calibrar", exact: true }).click();
await page.waitForTimeout(150);
await click({ x: 100, y: 100 });
await click({ x: 500, y: 100 });
await panelPlano.getByPlaceholder("Ej: 5").fill("5");
await panelPlano.getByRole("button", { name: "Calibrar", exact: true }).last().click();
await page.waitForTimeout(200);

// --- 3. Red en "Y": J es el nodo donde va la caja de empalme; 3 tramos
//     manuales distintos convergen ahí (entrada compartida + 2 salidas) ---
await panelPlano.getByRole("button", { name: "Trazar conductor", exact: true }).click();
await page.waitForTimeout(150);

async function trazarTramo(puntoA, puntoB, nombre) {
  for (const punto of [puntoA, puntoB]) await click(punto);
  await panelPlano.getByRole("button", { name: /Terminar ruta/ }).click();
  await page.waitForTimeout(150);
  await page.getByRole("dialog").locator("input").fill(nombre);
  await page.getByRole("button", { name: "Guardar", exact: true }).click();
  await page.waitForTimeout(250);
}

const J = { x: 200, y: 300 };
await trazarTramo({ x: 100, y: 300 }, J, "Tramo entrada compartida");
await trazarTramo(J, { x: 300, y: 300 }, "Tramo hacia A");
await trazarTramo(J, { x: 200, y: 400 }, "Tramo sin vincular");
assert((await panelPlano.getByText("Rutas de conductor (3)").count()) === 1, "3 tramos manuales trazados, convergiendo en J");

// --- 4. Caja de empalme EXACTAMENTE sobre J ---
await panelPlano.getByRole("button", { name: "Colocar equipo", exact: true }).click();
await page.waitForTimeout(100);
const selectTipoEquipo = panelPlano.locator("select").filter({ has: page.locator('option:has-text("Caja de empalme")') });
await selectTipoEquipo.selectOption({ label: "Caja de empalme" });
await panelPlano.getByPlaceholder("Nombre (opcional)").first().fill("Caja detalle");
await click(J);
await page.waitForTimeout(200);

// Sin ningún vínculo todavía: no hay nada que mostrar en "Ver detalle por ducto" (los 3 tramos existen, pero detallePorCajaEmpalme solo
// expone el botón una vez que al menos 1 tramo pasa por el nodo — los 3 pasan, así que el botón SÍ debería aparecer ya, listando los 3).
assert((await page.getByText(/Ver detalle por ducto \(3\)/).count()) === 1, "El botón de detalle aparece con los 3 ductos que convergen en J, incluso sin ningún vínculo todavía");

// --- 5. Vincular: entrada compartida -> A y B; "hacia A" -> solo A; "sin vincular" se deja tal cual ---
async function bloqueDeRuta(nombre) {
  return panelPlano.locator(`input[value="${nombre}"]`).locator("xpath=../..");
}
await (await bloqueDeRuta("Tramo entrada compartida")).locator("select").selectOption({ label: "Circuito A detalle" });
await page.waitForTimeout(150);
await (await bloqueDeRuta("Tramo entrada compartida")).locator("select").selectOption({ label: "Circuito B detalle" });
await page.waitForTimeout(150);
await (await bloqueDeRuta("Tramo hacia A")).locator("select").selectOption({ label: "Circuito A detalle" });
await page.waitForTimeout(150);

// --- 6. Abrir el detalle de la caja y verificar la agrupación POR DUCTO ---
await page.getByText(/Ver detalle por ducto/).click();
await page.waitForTimeout(150);

const bloqueCaja = page.locator('input[value="Caja detalle"]').locator("xpath=../..").locator("xpath=..");
assert((await bloqueCaja.getByText("Tramo entrada compartida").count()) === 1, "Aparece el tramo de entrada compartida como su propio bloque");
assert((await bloqueCaja.getByText(/Circuito: Circuito A detalle · Circuito: Circuito B detalle/).count()) === 1, "El tramo de entrada muestra AMBOS circuitos juntos (comparten ese ducto)");
assert((await bloqueCaja.getByText("Tramo hacia A").count()) === 1, "Aparece el tramo 'hacia A' como bloque separado");
assert((await bloqueCaja.getByText(/^Circuito: Circuito A detalle$/).count()) === 1, "El tramo 'hacia A' muestra SOLO ese circuito (no el B, que no pasa por ahí)");
assert((await bloqueCaja.getByText("Tramo sin vincular").count()) === 1, "Aparece también el tramo todavía sin vincular");
assert((await bloqueCaja.getByText(/Ducto trazado, todavía sin ningún circuito\/tablero vinculado/).count()) === 1, "El tramo sin vincular se marca explícitamente como tal, no se omite en silencio");

console.log("\nErrores de página:", errores);
assert(errores.length === 0, "Sin errores de página en todo el flujo");

await browser.close();
