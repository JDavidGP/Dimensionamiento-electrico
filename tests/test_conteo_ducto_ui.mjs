// Conteo de conductores por ducto + varios vínculos por ruta —
// BACKLOG.md item 6 Parte A, usuario 2026-12-08: "el plano muestra
// solo el ducto/tubería por donde transitan los conductores, con la
// CANTIDAD que pasa por ahí". Antes de esto, 2 circuitos que comparten
// físicamente el mismo tramo se trazaban como 2 rutas superpuestas,
// cada una con su propio vínculo único, y no había forma de sumar
// cuántos pasan por ahí. Ahora UNA sola ruta puede tener VARIOS
// vínculos — esta prueba traza 1 ruta, la vincula a 2 circuitos, y
// confirma: (a) ambos aparecen como chips en el panel lateral, (b) el
// Plano dibuja "2×" sobre el ducto, (c) quitar un vínculo baja a "1×".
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

// --- 1. Dos circuitos cualquiera (no hace falta equipos para esta prueba) ---
await page.getByRole("button", { name: "Circuitos y resultados", exact: true }).click();
await page.waitForTimeout(300);
await page.getByPlaceholder("Ej: Iluminación cocina").fill("Circuito A ducto");
await page.locator("label", { hasText: "Distancia (m)" }).locator("xpath=following-sibling::input[1]").fill("5");
await page.getByRole("button", { name: "+ Crear circuito" }).click();
await page.waitForTimeout(200);
await page.getByPlaceholder("Ej: Iluminación cocina").fill("Circuito B ducto");
await page.locator("label", { hasText: "Distancia (m)" }).locator("xpath=following-sibling::input[1]").fill("5");
await page.getByRole("button", { name: "+ Crear circuito" }).click();
await page.waitForTimeout(200);

// --- 2. Plano: imagen + calibración + un tramo de conductor recto ---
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

await panelPlano.getByRole("button", { name: "Trazar conductor", exact: true }).click();
await page.waitForTimeout(100);
await click({ x: 100, y: 300 });
await click({ x: 350, y: 300 });
await panelPlano.getByRole("button", { name: /Terminar ruta/ }).click();
await page.waitForTimeout(150);
await page.getByRole("button", { name: "Guardar", exact: true }).click();
await page.waitForTimeout(250);

assert((await panelPlano.locator("svg text", { hasText: "×" }).count()) === 0, "Ruta recién trazada, sin ningún vínculo todavía: no se dibuja ningún conteo");

// --- 3. Vincular la ruta a los 2 circuitos (tramo compartido) ---
const bloqueRuta = panelPlano.locator('input[value="Ruta sin nombre"]').locator("xpath=../..");
const selectVincular = bloqueRuta.locator("select");
await selectVincular.selectOption({ label: "Circuito A ducto" });
await page.waitForTimeout(150);
assert((await bloqueRuta.getByText(/Circuito: Circuito A ducto/).count()) === 1, "Primer vínculo: aparece como chip");
assert((await panelPlano.locator("svg text", { hasText: "1×" }).count()) === 1, "Con 1 vínculo, el Plano dibuja '1×' sobre el ducto");
assert((await bloqueRuta.locator("select option", { hasText: "+ Vincular otro circuito/tablero" }).count()) === 1, "El placeholder del select cambia a '+ Vincular otro circuito/tablero' una vez que ya hay 1 vínculo (y todavía queda Circuito B como candidato)");

await selectVincular.selectOption({ label: "Circuito B ducto" });
await page.waitForTimeout(150);
assert((await bloqueRuta.getByText(/Circuito: Circuito A ducto/).count()) === 1, "El primer chip sigue ahí");
assert((await bloqueRuta.getByText(/Circuito: Circuito B ducto/).count()) === 1, "Segundo vínculo: SEGUNDO chip, no reemplaza al primero");
assert((await panelPlano.locator("svg text", { hasText: "2×" }).count()) === 1, "Con 2 vínculos en la MISMA ruta, el Plano dibuja '2×' (no 2 líneas separadas con '1×' cada una)");
// Ya no quedan otros circuitos/tableros candidatos (ambos ya están
// vinculados a ESTA ruta) -> el select "Vincular a" directamente no se
// dibuja, mismo criterio que test_ruta_huerfana_al_eliminar_ui.mjs.
assert((await selectVincular.count()) === 0, "Sin candidatos restantes, el select 'Vincular a' no se dibuja");

// --- 4. Quitar UN vínculo puntual -> el otro queda, el conteo baja a 1× ---
await bloqueRuta.getByRole("button", { name: /Quitar vínculo con Circuito A ducto/ }).click();
await page.waitForTimeout(150);
assert((await bloqueRuta.getByText(/Circuito: Circuito A ducto/).count()) === 0, "Tras quitar el vínculo de A, su chip desaparece");
assert((await bloqueRuta.getByText(/Circuito: Circuito B ducto/).count()) === 1, "El vínculo de B queda intacto (no se tocó)");
assert((await panelPlano.locator("svg text", { hasText: "2×" }).count()) === 0, "Ya no muestra '2×'");
assert((await panelPlano.locator("svg text", { hasText: "1×" }).count()) === 1, "Ahora muestra '1×' (solo queda B)");

console.log("\nErrores de página:", errores);
assert(errores.length === 0, "Sin errores de página en todo el flujo");

await browser.close();
