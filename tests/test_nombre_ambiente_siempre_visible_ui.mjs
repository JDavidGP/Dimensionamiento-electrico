// Nombre del ambiente SIEMPRE visible (usuario, 2026-12-05, mirando
// referencias reales de planos eléctricos: "en TODAS las referencias
// el nombre del ambiente se ve siempre"). Reemplaza el comportamiento
// anterior ("al tocarlo", 2026-11-27): antes el nombre vivía oculto por
// defecto en modo "Mover vista", revelado bajo demanda (click/hover) —
// ahora se ve siempre, en CUALQUIER modo, sin tocar nada. El
// área/perímetro (2 números, más pesado visual, con su propio
// ocultamiento por "amontonamiento" ya resuelto antes) NO cambia: sigue
// oculto por defecto en modo "Mover vista"/"Mover ambiente", revelado
// solo al tocar/arrastrar ese ambiente en particular (ver
// test_amontonamiento_mover_ambiente_ui.mjs). Lo único que seguía
// marcando "este es el que estoy mirando" es el estilo del nombre
// (negrita + color de acento) cuando el ambiente está resaltado/
// arrastrándose, que este archivo también verifica.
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

const panelPlano = page.locator('div[style*="grid-template-columns: 1fr 280px"]').first();
const svg = panelPlano.locator("svg").last();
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
  const box = await svg.boundingBox();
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

await page.getByRole("button", { name: "Esquemas", exact: true }).click();
await page.waitForTimeout(150);
await page.getByRole("button", { name: "Plano", exact: true }).click();
await page.waitForTimeout(300);
await page.locator('input[type="file"][accept="image/*,application/pdf"]').setInputFiles(DIR + "fixtures/plano_test.png");
await page.waitForTimeout(400);

await panelPlano.getByRole("button", { name: "Calibrar", exact: true }).click();
await page.waitForTimeout(150);
await click({ x: 100, y: 100 });
await click({ x: 500, y: 100 });
await panelPlano.getByPlaceholder("Ej: 5").fill("5"); // 400px = 5m -> 0.0125 m/px
await panelPlano.getByRole("button", { name: "Calibrar", exact: true }).last().click();
await page.waitForTimeout(200);

// --- 1. Generar 2 ambientes separados, cada uno con su propio nombre ---
await panelPlano.getByRole("button", { name: "Generar ambiente", exact: true }).click();
await page.waitForTimeout(100);
await panelPlano.getByPlaceholder("Nombre (ej. Habitación #1)").fill("Dormitorio");
await panelPlano.getByPlaceholder("Ancho (m)").fill("4");
await panelPlano.getByPlaceholder("Largo (m)").fill("3");
await click({ x: 150, y: 150 });
await page.waitForTimeout(200);

await panelPlano.getByPlaceholder("Nombre (ej. Habitación #1)").fill("Cocina");
await panelPlano.getByPlaceholder("Ancho (m)").fill("4");
await panelPlano.getByPlaceholder("Largo (m)").fill("3");
await click({ x: 450, y: 450 });
await page.waitForTimeout(200);

// --- 2. "Mover vista" (el modo por default) — AMBOS nombres ya se ven, sin tocar nada ---
await panelPlano.getByRole("button", { name: "Mover vista", exact: true }).click();
await page.waitForTimeout(100);
const textoDormitorio = svg.getByText("Dormitorio", { exact: true });
const textoCocina = svg.getByText("Cocina", { exact: true });
assert((await textoDormitorio.count()) === 1, "El nombre de 'Dormitorio' ya se ve sin tocar nada");
assert((await textoCocina.count()) === 1, "El nombre de 'Cocina' también, al mismo tiempo");
assert((await svg.getByText(/perímetro/).count()) === 0, "El área/perímetro sigue oculto por defecto (eso no cambió)");

// Ninguno de los 2 está resaltado todavía: peso normal, color de texto normal.
assert((await textoDormitorio.getAttribute("font-weight")) !== "bold", "Sin tocar nada, 'Dormitorio' no está en negrita (no resaltado)");

// --- 3. Tocar 'Dormitorio': se pone en negrita/acento y revela SU área/perímetro ---
await click({ x: 150, y: 150 });
assert((await textoDormitorio.count()) === 1, "'Dormitorio' se sigue viendo después de tocarlo");
assert((await textoDormitorio.getAttribute("font-weight")) === "bold", "Tocar 'Dormitorio' lo pone en negrita (resaltado)");
assert((await textoCocina.getAttribute("font-weight")) !== "bold", "...pero 'Cocina' sigue con peso normal (no se resaltan los 2 a la vez)");
assert((await svg.getByText("12.00m² · 14.00m perímetro").count()) === 1, "Tocar 'Dormitorio' revela SU área/perímetro");

// --- 4. Tocar el MISMO ambiente de nuevo quita el resaltado (toggle) — el nombre sigue visible ---
await click({ x: 150, y: 150 });
assert((await textoDormitorio.count()) === 1, "'Dormitorio' se sigue viendo tras el 2do toque (el nombre nunca se oculta)");
assert((await textoDormitorio.getAttribute("font-weight")) !== "bold", "...pero ya no está en negrita (se quitó el resaltado)");
assert((await svg.getByText(/perímetro/).count()) === 0, "...y su área/perímetro se ocultó de nuevo");

// --- 5. Tocar OTRO ambiente cambia cuál está resaltado ---
await click({ x: 150, y: 150 }); // resalta Dormitorio de nuevo
await click({ x: 450, y: 450 }); // toca Cocina
assert((await textoCocina.getAttribute("font-weight")) === "bold", "Tocar 'Cocina' la pone en negrita");
assert((await textoDormitorio.getAttribute("font-weight")) !== "bold", "...y 'Dormitorio' deja de estarlo (uno resaltado a la vez)");
assert((await textoDormitorio.count()) === 1 && (await textoCocina.count()) === 1, "Ambos nombres se siguen viendo, resaltado o no");

// --- 6. Tocar fuera de cualquier ambiente quita el resaltado — los nombres NUNCA se ocultan ---
await click({ x: 700, y: 50 });
assert((await textoDormitorio.count()) === 1 && (await textoCocina.count()) === 1, "Tocar fuera de cualquier ambiente no oculta ningún nombre");
assert((await textoDormitorio.getAttribute("font-weight")) !== "bold" && (await textoCocina.getAttribute("font-weight")) !== "bold", "...y ninguno queda resaltado");
assert((await svg.getByText(/perímetro/).count()) === 0, "...ni ninguna área/perímetro visible");

console.log("\nErrores de página:", errores);
assert(errores.length === 0, "Sin errores de página durante todo el flujo");

await browser.close();
