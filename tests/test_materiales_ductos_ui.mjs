// Materiales — tramos de tubo por ducto, en la UI real (usuario,
// 2026-12-10, "lista de materiales"). Traza un ducto, ingresa el
// tramo comercial a mano en el Plano ("Rutas de conductor") y verifica
// que el Informe técnico muestra los tramos a comprar — y que un
// ducto SIN ese dato aparece como "sin ingresar", nunca con un valor
// inventado.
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

// --- 1. Plano: imagen + calibración (400px = 5m) ---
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

// --- 2. Trazar un ducto de 10m exactos (100px calibrados a 0.0125 m/px -> 800px = 10m) ---
await panelPlano.getByRole("button", { name: "Trazar conductor", exact: true }).click();
await page.waitForTimeout(150);
await click({ x: 100, y: 300 });
await click({ x: 900, y: 300 });
await panelPlano.getByRole("button", { name: /Terminar ruta/ }).click();
await page.waitForTimeout(150);
await page.getByRole("dialog").locator("input").fill("Ducto con tramo");
await page.getByRole("button", { name: "Guardar", exact: true }).click();
await page.waitForTimeout(250);

assert((await panelPlano.getByText("Rutas de conductor (1)").count()) === 1, "Un ducto trazado");

// --- 3. Sin ingresar el tramo todavía: no muestra ningún cálculo de tramos ---
const bloqueDucto = panelPlano.locator('input[value="Ducto con tramo"]').locator("xpath=../..");
assert((await bloqueDucto.getByText(/Tramo comercial/).count()) >= 1, "El campo 'Tramo comercial' está visible en la tarjeta del ducto");
assert((await bloqueDucto.getByText(/→ \d+ tramo/).count()) === 0, "Sin ingresar el tramo todavía, no se calcula ningún número de tramos");

// --- 4. Ingresar 3.05m (tramo típico liviano/EMT) ---
await bloqueDucto.locator('input[type="number"]').fill("3.05");
await page.waitForTimeout(150);
assert((await bloqueDucto.getByText(/→ 4 tramos/).count()) === 1, "10m / 3.05m -> redondea hacia arriba a 4 tramos, visible junto al campo");

// --- 5. El Informe técnico lista el ducto, con su longitud, el tramo ingresado y los tramos a comprar ---
await page.getByRole("button", { name: "Informe técnico", exact: true }).click();
await page.waitForTimeout(300);
assert((await page.getByText("Materiales — tramos de tubo por ducto").count()) === 1, "Nueva sección en el Informe técnico");
assert((await page.getByText("Ducto con tramo").count()) >= 1, "El ducto aparece listado por su nombre");
assert((await page.getByText(/10\.00 m/).count()) >= 1, "Muestra la longitud total (10.00 m)");
assert((await page.getByText(/3\.05 m/).count()) >= 1, "Muestra el tramo comercial ingresado (3.05 m)");
assert((await page.getByText(/Total a comprar:.*4 tramos de 3\.05m/).count()) === 1, "Total agregado: 4 tramos de 3.05m");

// --- 6. Un SEGUNDO ducto sin tramo ingresado aparece como "sin ingresar", nunca con un número inventado ---
await page.getByRole("button", { name: "Esquemas", exact: true }).click();
await page.waitForTimeout(150);
await page.getByRole("button", { name: "Plano", exact: true }).click();
await page.waitForTimeout(300);
await panelPlano.getByRole("button", { name: "Trazar conductor", exact: true }).click();
await page.waitForTimeout(150);
await click({ x: 100, y: 500 });
await click({ x: 300, y: 500 });
await panelPlano.getByRole("button", { name: /Terminar ruta/ }).click();
await page.waitForTimeout(150);
await page.getByRole("dialog").locator("input").fill("Ducto sin tramo todavía");
await page.getByRole("button", { name: "Guardar", exact: true }).click();
await page.waitForTimeout(250);

await page.getByRole("button", { name: "Informe técnico", exact: true }).click();
await page.waitForTimeout(300);
assert((await page.getByText("Ducto sin tramo todavía").count()) >= 1, "El segundo ducto también aparece listado");
assert((await page.getByText("sin ingresar").count()) >= 1, "El ducto sin tramo comercial muestra 'sin ingresar', no un valor inventado");

console.log("\nErrores de página:", errores);
assert(errores.length === 0, "Sin errores de página en todo el flujo");

await browser.close();
