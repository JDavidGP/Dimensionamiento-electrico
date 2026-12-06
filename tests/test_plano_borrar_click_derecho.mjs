// Click derecho para borrar pared/conductor/nodo en CUALQUIER modo —
// usuario, 2026-11-29: "borrar pared de forma más fácil", y tras
// preguntarle cuál de 3 mejoras prefería, pidió una 4ta: "que [borrar]
// esté presente en todas las opciones de edición en vez de estar
// guardado en utilidades". Antes solo se podía borrar cambiando al modo
// "Borrar" (grupo "Utilidades"). Ahora un click derecho borra el
// nodo/pared/conductor más cercano SIN cambiar de modo — el modo
// "Borrar" de siempre sigue intacto (mismo comportamiento, ahora reusa
// la misma función interna). Deliberadamente NO cubre equipos (ya
// tienen su propio botón "×" en la lista "Equipos en el plano").
import { chromium } from "playwright";
import { fileURLToPath } from "url";
const DIR = fileURLToPath(new URL(".", import.meta.url));

const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 1200 } });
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
  await page.waitForTimeout(150);
}
async function clickDerecho(puntoImagen) {
  const p = await puntoPantallaDesdeImagen(puntoImagen);
  await page.mouse.click(p.x, p.y, { button: "right" });
  await page.waitForTimeout(150);
}

// Marco 10m x 8m (sin imagen) — PX_POR_METRO_RECTIFICADO=120.
await page.getByRole("button", { name: "Esquemas", exact: true }).click();
await page.waitForTimeout(150);
await page.getByRole("button", { name: "Plano", exact: true }).click();
await page.waitForTimeout(300);
await page.getByRole("button", { name: "+ Crear plano sin imagen", exact: true }).click();
await page.waitForTimeout(150);
await page.getByPlaceholder("Ej: 10").fill("10");
await page.getByPlaceholder("Ej: 8").fill("8");
await page.getByRole("button", { name: "+ Crear marco", exact: true }).click();
await page.waitForTimeout(300);

// --- 1. Trazar una pared (1,1) -> (3,1) ---
await page.getByRole("button", { name: "Trazar pared", exact: true }).click();
await page.waitForTimeout(150);
await click({ x: 1 * 120, y: 1 * 120 });
await click({ x: 3 * 120, y: 1 * 120 });
await page.getByRole("button", { name: "Trazar pared", exact: true }).click(); // corta el trazo sin cerrarlo
await page.waitForTimeout(150);
assert((await svg().locator("line").count()) === 1, "La pared quedó trazada (1 línea)");

// --- 2. Cambiar a OTRO modo (Trazar conductor) — el click derecho debe
//     funcionar ahí también, sin necesidad de entrar a "Borrar" ---
await page.getByRole("button", { name: "Trazar conductor", exact: true }).click();
await page.waitForTimeout(150);

// --- 3. Click derecho LEJOS de todo: avisa, no borra nada ---
await clickDerecho({ x: 8 * 120, y: 7 * 120 });
assert((await page.getByText(/Nada para borrar ahí cerca/).count()) >= 1, "Click derecho lejos de todo avisa en vez de borrar algo al azar");
assert((await svg().locator("line").count()) === 1, "...y la pared sigue ahí (no se borró nada)");

// --- 4. Click derecho sobre la mitad de la pared: la borra, SIN salir de "Trazar conductor" ---
await clickDerecho({ x: 2 * 120, y: 1 * 120 });
assert((await svg().locator("line").count()) === 0, "Click derecho sobre la pared la borra");
// El modo sigue siendo "conductor": un click IZQUIERDO ahora debería arrancar un trazo de conductor (no una pared ni un borrado).
await click({ x: 5 * 120, y: 5 * 120 });
await click({ x: 6 * 120, y: 5 * 120 });
await page.getByRole("button", { name: /Terminar ruta/ }).click();
await page.waitForTimeout(150);
await page.getByRole("button", { name: "Guardar", exact: true }).click();
await page.waitForTimeout(200);
assert((await svg().locator('line[stroke-dasharray]').count()) >= 1, "Seguía en modo 'Trazar conductor' tras el click derecho — se pudo trazar un conductor normal después, sin reseleccionar el modo");

// --- 5. El modo "Borrar" de siempre sigue funcionando igual (el click derecho solo se agregó, no reemplazó nada) ---
await page.getByRole("button", { name: "Trazar pared", exact: true }).click();
await page.waitForTimeout(150);
await click({ x: 1 * 120, y: 3 * 120 });
await click({ x: 3 * 120, y: 3 * 120 });
await page.getByRole("button", { name: "Trazar pared", exact: true }).click();
await page.waitForTimeout(150);
await page.getByRole("button", { name: "Borrar", exact: true }).click();
await page.waitForTimeout(150);
await click({ x: 2 * 120, y: 3 * 120 });
await page.waitForTimeout(150);
assert((await svg().locator("line:not([stroke-dasharray])").count()) === 0, "El modo 'Borrar' de toda la vida sigue borrando paredes igual que antes");

console.log("\nErrores de página:", errores);
assert(errores.length === 0, "Sin errores de página en todo el flujo");

await page.screenshot({ path: DIR + "tmp/plano_borrar_click_derecho.png", fullPage: true });
await browser.close();
