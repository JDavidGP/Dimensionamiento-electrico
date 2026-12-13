// BACKLOG.md item 18 ("mover un vértice individual de una ruta ya
// trazada") — modo "Mover vértice". Decisión del usuario confirmada
// vía AskUserQuestion (2026-12-13): si el nodo que se arrastra es
// COMPARTIDO con otra pared/ruta, se mueve TODO lo que lo comparte —
// no hace falta ninguna lógica especial para eso (moverNodos ya es
// genérico sobre cualquier grupo de nodos, y los segmentos guardan
// IDs de nodo, no coordenadas copiadas).
//
// Esta prueba traza DOS rutas de conductor que comparten un nodo en la
// esquina (A→B y B→C, ambas de 2.00m), arrastra ESE nodo compartido B,
// y confirma que la medida en vivo de AMBOS segmentos cambia a la vez
// (B→C pasa de 2.00m a 1.00m exacto; A→B deja de ser 2.00m) — si solo
// uno de los dos cambiara, la ruta "vecina" se habría quedado con un
// nodo duplicado en vez de compartirlo de verdad.
import { chromium } from "playwright";
import { fileURLToPath } from "url";
const DIR = fileURLToPath(new URL(".", import.meta.url));

const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 1000 } });
const errores = [];
page.on("pageerror", (e) => errores.push(String(e)));
await page.goto(process.env.BASE_URL || "http://localhost:4343", { waitUntil: "networkidle" });

function assert(cond, msg) {
  if (!cond) { console.error("FALLO:", msg); process.exitCode = 1; } else { console.log("OK:", msg); }
}

const svg = () => page.locator("svg").last();
async function puntoPantallaDesdeImagen(puntoImagen) {
  const box = await svg().boundingBox();
  const transformAttr = await page.locator("svg > g").last().getAttribute("transform");
  const m = transformAttr.match(/translate\(([-\d.]+),([-\d.]+)\) scale\(([-\d.]+)\)/);
  const panX = parseFloat(m[1]), panY = parseFloat(m[2]), zoom = parseFloat(m[3]);
  return { x: box.x + puntoImagen.x * zoom + panX, y: box.y + puntoImagen.y * zoom + panY };
}
async function click(puntoImagen) {
  const p = await puntoPantallaDesdeImagen(puntoImagen);
  await page.mouse.click(p.x, p.y);
  await page.waitForTimeout(100);
}

await page.getByRole("button", { name: "Esquemas", exact: true }).click();
await page.waitForTimeout(150);
await page.getByRole("button", { name: "Plano", exact: true }).click();
await page.waitForTimeout(300);

// Marco 10m x 8m (sin imagen) — PX_POR_METRO_RECTIFICADO=120, 1m = 120px de imagen.
await page.getByRole("button", { name: "+ Crear plano sin imagen", exact: true }).click();
await page.waitForTimeout(150);
await page.getByPlaceholder("Ej: 10").fill("10");
await page.getByPlaceholder("Ej: 8").fill("8");
await page.getByRole("button", { name: "+ Crear marco", exact: true }).click();
await page.waitForTimeout(300);

// A=(2,2) B=(2,4) C=(4,4), en metros — ruta 1: A→B. Ruta 2: B→C
// (arranca pegado al MISMO punto que termina la ruta 1, así que
// agregarNodoPlano reutiliza el nodo B existente en vez de crear uno
// nuevo encimado).
await page.getByRole("button", { name: "Trazar conductor", exact: true }).click();
await page.waitForTimeout(150);
await click({ x: 2 * 120, y: 2 * 120 });
await click({ x: 2 * 120, y: 4 * 120 });
await page.getByRole("button", { name: /Terminar ruta/ }).click();
await page.waitForTimeout(150);
await page.getByRole("button", { name: "Guardar", exact: true }).click();
await page.waitForTimeout(150);

await page.getByRole("button", { name: "Trazar conductor", exact: true }).click();
await page.waitForTimeout(150);
await click({ x: 2 * 120, y: 4 * 120 });
await click({ x: 4 * 120, y: 4 * 120 });
await page.getByRole("button", { name: /Terminar ruta/ }).click();
await page.waitForTimeout(150);
await page.getByRole("button", { name: "Guardar", exact: true }).click();
await page.waitForTimeout(150);

// Las medidas en metros se leen con tolerancia (±0.05m): el click de
// Playwright cae en coordenadas de PANTALLA que se convierten de ida
// y vuelta a espacio modelo (zoom real de la vista inicial, no
// necesariamente 1:1), así que el trazo manual no cae en el metro
// EXACTO aunque la intención sea 2.00m — lo que importa acá es que el
// NODO COMPARTIDO se mueva, no la precisión del trazo en sí.
async function longitudesVisibles() {
  const textos = await svg().locator("text").allTextContents();
  return textos
    .map((t) => t.match(/^(\d+\.\d\d)m$/))
    .filter((m) => m)
    .map((m) => parseFloat(m[1]))
    .sort((a, b) => a - b);
}
function cercaDe(valor, esperado, tolerancia = 0.05) {
  return Math.abs(valor - esperado) < tolerancia;
}

const antes = await longitudesVisibles();
assert(antes.length === 2, `Las 2 rutas recién trazadas dibujan su medida en vivo (encontradas: ${JSON.stringify(antes)})`);
assert(antes.every((l) => cercaDe(l, 2)), `A→B y B→C miden ~2.00m cada una (encontradas: ${JSON.stringify(antes)})`);

// --- Modo "Mover vértice": arrastrar el nodo compartido B, 1m hacia la derecha ---
await page.getByRole("button", { name: "Mover vértice", exact: true }).click();
await page.waitForTimeout(150);

const b = await puntoPantallaDesdeImagen({ x: 2 * 120, y: 4 * 120 });
const bDestino = await puntoPantallaDesdeImagen({ x: 3 * 120, y: 4 * 120 }); // B + 1m en x
await page.mouse.move(b.x, b.y);
await page.mouse.down();
await page.mouse.move(bDestino.x, bDestino.y, { steps: 8 });
await page.waitForTimeout(150);
await page.mouse.up();
await page.waitForTimeout(200);

// B' queda ~1m a la derecha de B: A→B' pasa a medir ~sqrt(1²+2²)=2.24m
// (ya no ~2.00m) y B'→C pasa a medir ~1.00m (antes ~2.00m) — AMBAS
// rutas cambian a la vez porque comparten el mismo nodo B.
const despues = await longitudesVisibles();
assert(despues.length === 2, `Las 2 rutas siguen dibujando su medida después del arrastre (encontradas: ${JSON.stringify(despues)})`);
assert(despues.every((l) => !cercaDe(l, 2)), `Ninguna ruta sigue midiendo ~2.00m — ambas cambiaron al mover el nodo compartido (encontradas: ${JSON.stringify(despues)})`);
assert(cercaDe(despues[0], 1), `B→C ahora mide ~1.00m (B se movió 1m hacia C) — encontrado ${despues[0]}`);
assert(cercaDe(despues[1], Math.sqrt(5)), `A→B también cambió a ~2.24m (se mueve TODO lo que comparte el nodo, no solo una ruta) — encontrado ${despues[1]}`);

console.log("\nErrores de página:", errores);
assert(errores.length === 0, "Sin errores de página en todo el flujo");

await page.screenshot({ path: DIR + "tmp/mover_vertice.png", fullPage: true });
await browser.close();
