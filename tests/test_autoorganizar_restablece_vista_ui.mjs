// "Autoorganizar" no hacía NADA visible al cambiar de orientación
// (usuario, 2026-12-06, probando en su PC: "cuando quiero cambiar de
// horizontal a vertical y toco autoorganizar no sucede nada... a pesar
// que todo ya está vinculado y ordenado"). No era un bug de cálculo —
// autoorganizarDiagrama() SÍ recalculaba las posiciones correctamente
// (ver test_diagrama_autoorganizar_horizontal_ui.mjs) — el problema era
// que nunca tocaba zoom/pan: si el usuario ya estaba acercado/desplazado
// mirando el layout anterior, el nuevo (en otro lugar del espacio
// modelo) quedaba fuera de vista, así que parecía que no pasaba nada.
// El botón "Autoorganizar" ahora también restablece zoom/pan (lo mismo
// que ya hacía el botón "Restablecer" de al lado) para que el
// resultado se vea de inmediato.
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

// Mismo truco de ubicación que test_diagrama_zoom_autoorganizar.mjs: el
// botón "Autoorganizar" es único de este panel, su 2do ancestro <div>
// es el panel completo.
const panelDiagrama = page.getByRole("button", { name: "⇅ Autoorganizar" }).locator("xpath=ancestor::div[2]");
const svgDiagrama = panelDiagrama.locator("svg").last();
const grupoVista = svgDiagrama.locator("g").first();

async function leerTransformVista() {
  const t = await grupoVista.getAttribute("transform");
  const m = t.match(/translate\(([-\d.]+),([-\d.]+)\) scale\(([-\d.]+)\)/);
  return { panX: parseFloat(m[1]), panY: parseFloat(m[2]), zoom: parseFloat(m[3]) };
}

async function agregarNodo(tipo, nombre) {
  await panelDiagrama.locator("select").first().selectOption({ label: tipo });
  await page.getByPlaceholder("Nombre (ej. Q1, TD-01)").fill(nombre);
  await page.getByRole("button", { name: "+ Agregar", exact: true }).click();
  await page.waitForTimeout(150);
}
await agregarNodo("Acometida", "RED");
await agregarNodo("Tablero eléctrico", "TD1");

// --- 1. Acercar y desplazar la vista a mano (como un usuario que ya
//     venía mirando el diagrama de cerca) ---
const botonMas = panelDiagrama.getByRole("button", { name: "+", exact: true });
await botonMas.click();
await botonMas.click();
await page.waitForTimeout(100);
const box = await svgDiagrama.boundingBox();
await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
await page.mouse.down();
await page.mouse.move(box.x + box.width / 2 + 150, box.y + box.height / 2 + 150, { steps: 5 });
await page.mouse.up();
await page.waitForTimeout(100);
const antes = await leerTransformVista();
assert(antes.zoom !== 1 || antes.panX !== 0 || antes.panY !== 0, `La vista quedó acercada/desplazada antes de Autoorganizar (real: ${JSON.stringify(antes)})`);

// --- 2. "Autoorganizar" (cualquier orientación) restablece zoom/pan solo ---
await panelDiagrama.getByRole("button", { name: "⇅ Autoorganizar" }).click();
await page.waitForTimeout(200);
const despues = await leerTransformVista();
assert(despues.zoom === 1 && despues.panX === 0 && despues.panY === 0, `"Autoorganizar" restablece zoom/pan — el resultado se ve de inmediato sin un 2do click en "Restablecer" (real: ${JSON.stringify(despues)})`);

// --- 3. Repetir el mismo acercamiento/desplazamiento y cambiar de
//     orientación (el caso puntual que reportó el usuario) — también
//     restablece la vista. ---
await botonMas.click();
await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
await page.mouse.down();
await page.mouse.move(box.x + box.width / 2 - 100, box.y + box.height / 2 - 100, { steps: 5 });
await page.mouse.up();
await page.waitForTimeout(100);
const orientSel = panelDiagrama.locator("select").filter({ has: page.locator('option:has-text("Horizontal")') });
await orientSel.selectOption({ label: "↔ Horizontal" });
await panelDiagrama.getByRole("button", { name: "⇅ Autoorganizar" }).click();
await page.waitForTimeout(200);
const trasCambiarOrientacion = await leerTransformVista();
assert(
  trasCambiarOrientacion.zoom === 1 && trasCambiarOrientacion.panX === 0 && trasCambiarOrientacion.panY === 0,
  `Cambiar a Horizontal y tocar "Autoorganizar" también restablece la vista (real: ${JSON.stringify(trasCambiarOrientacion)})`
);

console.log("\nErrores de página:", errores);
assert(errores.length === 0, "Sin errores de página durante todo el flujo");

await browser.close();
