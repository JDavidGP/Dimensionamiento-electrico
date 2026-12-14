// Interruptor conmutado + luminaria que controla — usuario, 2026-11-25:
// "generar el símbolo del interruptor conmutado junto el punto de luz
// que controla, para ubicar geográficamente los interruptores
// conmutado junto su punto de luz y poder vincular de manera mas
// versátil y sencilla". Nuevo vínculo MARCADOR-A-MARCADOR (distinto
// del vínculo marcador-a-entidad que ya existía): MarcadorEquipoPlano.
// controlaMarcadorIds. Varios interruptores pueden apuntar a la MISMA
// luminaria (3/4 vías) — no es un vínculo exclusivo. Si la luminaria
// vinculada se borra, la referencia queda "suave": no rompe nada, la
// tarjeta la muestra como "(luminaria eliminada)" en vez de fallar.
//
// Rediseño 2026-12-02 (usuario: "interruptor sencillo, doble,
// conmutado, conmutado transitorio (4 vías), y solo vincular por medio
// ID"; elegido vía AskUserQuestion: "Un marcador 'doble' con 2
// vínculos"): controlaMarcadorId (string|null) generalizado a
// controlaMarcadorIds (string[]) para TODOS los tipos de interruptor,
// no solo "conmutado" — permite que un mismo marcador (ej. "doble")
// controle 2 luminarias DISTINTAS, y la UI pasa de un <select> con
// vínculo único a una lista de vínculos (cada uno removible con ✕) +
// un <select> para agregar otro.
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

async function puntoPantallaDesdeImagen(puntoImagen) {
  const svg = page.locator("svg").last();
  const box = await svg.boundingBox();
  const transformAttr = await page.locator("svg > g").last().getAttribute("transform");
  const m = transformAttr.match(/translate\(([-\d.]+),([-\d.]+)\) scale\(([-\d.]+)\)/);
  const panX = parseFloat(m[1]), panY = parseFloat(m[2]), zoom = parseFloat(m[3]);
  return { x: box.x + puntoImagen.x * zoom + panX, y: box.y + puntoImagen.y * zoom + panY };
}

await page.getByRole("button", { name: "Esquemas", exact: true }).click();
await page.waitForTimeout(150);
await page.getByRole("button", { name: "Plano", exact: true }).click();
await page.waitForTimeout(300);
const panelPlano = page.getByText("Plano inteligente", { exact: true }).locator("xpath=../../..");
// Mismo criterio de alcance que test_equipo_ya_ingresado_plano_ui.mjs:
// TabsViewPager mantiene montado el Directorio (su propio resumen
// "Equipos en el plano") a la vez — acotar al contenedor inmediato
// siguiente al encabezado dentro de panelPlano.
const listaEquiposPlano = panelPlano.getByText(/^Equipos en el plano \(/).locator("xpath=following-sibling::div[1]");

await page.locator('input[type="file"][accept="image/*,application/pdf"]').setInputFiles(DIR + "fixtures/plano_test.png");
await page.waitForTimeout(400);
await page.getByRole("button", { name: "Calibrar", exact: true }).click();
await page.waitForTimeout(150);
let p = await puntoPantallaDesdeImagen({ x: 100, y: 100 });
await page.mouse.click(p.x, p.y);
await page.waitForTimeout(100);
p = await puntoPantallaDesdeImagen({ x: 500, y: 100 });
await page.mouse.click(p.x, p.y);
await page.waitForTimeout(150);
await page.getByPlaceholder("Ej: 5").fill("5");
await page.getByRole("button", { name: "Calibrar", exact: true }).last().click();
await page.waitForTimeout(200);

await page.getByRole("button", { name: "Colocar equipo", exact: true }).click();
await page.waitForTimeout(150);
// Alcance estable independiente de cuántas tarjetas de marcador ya
// existan en "Equipos en el plano" (cada una tiene SU PROPIO input
// "Nombre (opcional)" — ambigüedad detectada al correr este test:
// anclamos al <select> "¿Equipo ya ingresado?", que existe una sola
// vez en la barra de herramientas sea cual sea el estado del plano.
const toolbarEquipo = page.locator("select", { hasText: "¿Equipo ya ingresado?" }).locator("xpath=..");
const selectTipo = toolbarEquipo.locator("select").nth(1);
const inputNombreToolbar = toolbarEquipo.locator('input[placeholder="Nombre (opcional)"]');

// --- 0. Catálogo del rediseño: los 4 tipos de interruptor están
//     disponibles para colocar; los símbolos "luminaria_conmutada"/
//     "luminaria_cascada" (reemplazados por el vínculo por ID) ya no. ---
const opcionesTipo = await selectTipo.locator("option").allTextContents();
for (const tipo of ["Interruptor", "Interruptor doble", "Interruptor conmutado (3 vías)", "Interruptor conmutado transitorio (4 vías)"]) {
  assert(opcionesTipo.some((t) => t.includes(tipo)), `'${tipo}' está disponible en "Colocar equipo"`);
}
assert(!opcionesTipo.some((t) => t.toLowerCase().includes("conmutada") || t.toLowerCase().includes("cascada")), "Los símbolos viejos de luminaria conmutada/cascada ya NO se ofrecen (reemplazados por el vínculo por ID)");

// --- 1. Colocar dos "Luminaria" ---
await selectTipo.selectOption("luminaria");
await inputNombreToolbar.fill("Luz sala");
p = await puntoPantallaDesdeImagen({ x: 300, y: 100 });
await page.mouse.click(p.x, p.y);
await page.waitForTimeout(250);

await selectTipo.selectOption("luminaria");
await inputNombreToolbar.fill("Luz cocina");
p = await puntoPantallaDesdeImagen({ x: 300, y: 450 });
await page.mouse.click(p.x, p.y);
await page.waitForTimeout(250);

assert((await panelPlano.getByText("Equipos en el plano (2)").count()) === 1, "Se crearon los 2 marcadores de luminaria");

// --- 2. Colocar dos "Interruptor conmutado (3 vías)" (escalera: dos
//     interruptores controlando la MISMA luz) ---
await selectTipo.selectOption("interruptor_conmutado");
await inputNombreToolbar.fill("Interruptor 1 (abajo)");
p = await puntoPantallaDesdeImagen({ x: 150, y: 200 });
await page.mouse.click(p.x, p.y);
await page.waitForTimeout(250);

await selectTipo.selectOption("interruptor_conmutado");
await inputNombreToolbar.fill("Interruptor 2 (arriba)");
p = await puntoPantallaDesdeImagen({ x: 450, y: 200 });
await page.mouse.click(p.x, p.y);
await page.waitForTimeout(250);

// --- 3. Colocar un "Interruptor doble" (va a controlar las 2 luces DISTINTAS) ---
await selectTipo.selectOption("interruptor_doble");
await inputNombreToolbar.fill("Interruptor doble");
p = await puntoPantallaDesdeImagen({ x: 300, y: 550 });
await page.mouse.click(p.x, p.y);
await page.waitForTimeout(250);

assert((await panelPlano.getByText("Equipos en el plano (5)").count()) === 1, "5 marcadores en total: 2 luminarias + 2 interruptores conmutados + 1 doble");

// --- 4. Un marcador de luminaria NO ofrece ningún vínculo "Controla" —
//     pero las 3 tarjetas de interruptor SÍ, desde el momento en que se
//     colocan, antes de vincular nada todavía. ---
const tarjetaLuminariaSala = listaEquiposPlano.locator('input[value="Luz sala"]').locator("xpath=..");
assert((await tarjetaLuminariaSala.getByText("Controla", { exact: false }).count()) === 0, "La tarjeta de la luminaria NO ofrece ningún vínculo 'Controla' (no es un interruptor)");
assert((await listaEquiposPlano.getByText("Controla la luminaria: sin vincular", { exact: false }).count()) === 3, "Las 3 tarjetas de interruptor ofrecen el select de vínculo, todavía sin vincular (real: " + (await listaEquiposPlano.getByText("Controla la luminaria: sin vincular", { exact: false }).count()) + ")");

function tarjetaPorNombre(nombre) {
  return listaEquiposPlano.locator(`input[value="${nombre}"]`).locator("xpath=..");
}
async function vincularLuminaria(tarjeta, nombreLuminaria) {
  const select = tarjeta.locator("select").last();
  const label = await select.locator("option").filter({ hasText: nombreLuminaria }).textContent();
  await select.selectOption({ label });
  await page.waitForTimeout(150);
}
function filaControla(tarjeta, nombreLuminaria) {
  // Acotado a <span> a propósito: el <select> de "agregar vínculo"
  // también tiene <option>s con el mismo texto "Controla: <luminaria>"
  // para las luminarias TODAVÍA disponibles — sin esto, una luminaria
  // recién desvinculada (que vuelve a aparecer como opción) hace que
  // el "Controla: X" de su <option> se confunda con el vínculo activo.
  return tarjeta.locator("span").filter({ hasText: `Controla: ${nombreLuminaria}` });
}

// --- 5. Vincular AMBOS interruptores conmutados a "Luz sala" (3/4 vías: NO es un vínculo exclusivo) ---
const tarjetaInterruptor1 = tarjetaPorNombre("Interruptor 1 (abajo)");
const tarjetaInterruptor2 = tarjetaPorNombre("Interruptor 2 (arriba)");
await vincularLuminaria(tarjetaInterruptor1, "Luz sala");
await vincularLuminaria(tarjetaInterruptor2, "Luz sala");

assert((await filaControla(tarjetaInterruptor1, "Luz sala").count()) === 1, "Interruptor 1 quedó vinculado a 'Luz sala'");
assert((await filaControla(tarjetaInterruptor2, "Luz sala").count()) === 1, "Interruptor 2 TAMBIÉN quedó vinculado a la MISMA luz (escalera, 3 vías) — no es un vínculo exclusivo");

// --- 6. Vincular el "Interruptor doble" a las 2 luces DISTINTAS ---
const tarjetaDoble = tarjetaPorNombre("Interruptor doble");
await vincularLuminaria(tarjetaDoble, "Luz sala");
await vincularLuminaria(tarjetaDoble, "Luz cocina");

assert((await filaControla(tarjetaDoble, "Luz sala").count()) === 1, "El interruptor doble quedó vinculado a 'Luz sala'");
assert((await filaControla(tarjetaDoble, "Luz cocina").count()) === 1, "El interruptor doble TAMBIÉN quedó vinculado a 'Luz cocina' (2 vínculos, 2 luces distintas)");
// Ya vinculado a las 2 únicas luminarias que existen -> no queda ninguna
// disponible, el <select> para "agregar otro vínculo" desaparece.
assert((await tarjetaDoble.locator("select").count()) === 0, "Sin luminarias disponibles, el select de 'agregar vínculo' desaparece de la tarjeta del doble");

// --- 7. El conector punteado se dibuja en el lienzo: 1 línea por
//     vínculo interruptor→luminaria (4 vínculos en total ahora) ---
let lineasConector = await page.locator('svg line[stroke-dasharray]').count();
assert(lineasConector >= 4, `Se dibujan al menos 4 líneas punteadas de conector, una por vínculo (real: ${lineasConector})`);

// --- 8. Quitar un vínculo del doble con el botón ✕ — vuelve a aparecer
//     disponible para re-vincular, y la línea punteada correspondiente desaparece ---
await filaControla(tarjetaDoble, "Luz cocina").locator("xpath=..").getByRole("button", { name: "Quitar vínculo" }).click();
await page.waitForTimeout(150);
assert((await filaControla(tarjetaDoble, "Luz cocina").count()) === 0, "El vínculo a 'Luz cocina' se quitó del doble");
assert((await filaControla(tarjetaDoble, "Luz sala").count()) === 1, "El OTRO vínculo del doble ('Luz sala') no se vio afectado");
assert((await tarjetaDoble.locator("select").locator("option").filter({ hasText: "Luz cocina" }).count()) === 1, "'Luz cocina' vuelve a estar disponible para re-vincular en el select del doble");

lineasConector = await page.locator('svg line[stroke-dasharray]').count();
assert(lineasConector >= 3, `Tras quitar un vínculo quedan al menos 3 líneas punteadas (real: ${lineasConector})`);

// --- 9. Persistencia: guardar y reabrir conserva los vínculos restantes ---
await page.getByRole("button", { name: "Archivo ▾", exact: true }).click();
await page.waitForTimeout(100);
const [descarga] = await Promise.all([
  page.waitForEvent("download"),
  page.getByRole("button", { name: "↓ Guardar (.pdf)" }).click(),
]);
const rutaDescargada = DIR + "tmp/interruptor_conmutado.pdf";
await descarga.saveAs(rutaDescargada);
await page.waitForTimeout(200);

await page.reload({ waitUntil: "networkidle" });
await page.getByRole("button", { name: "Archivo ▾", exact: true }).click();
await page.locator("label", { hasText: "Abrir" }).locator('input[type="file"]').setInputFiles(rutaDescargada);
await page.waitForTimeout(400);
await page.getByRole("button", { name: "Esquemas", exact: true }).click();
await page.waitForTimeout(150);
await page.getByRole("button", { name: "Plano", exact: true }).click();
await page.waitForTimeout(300);

const panelPlanoTrasReabrir = page.getByText("Plano inteligente", { exact: true }).locator("xpath=../../..");
const listaEquiposPlanoTrasReabrir = panelPlanoTrasReabrir.getByText(/^Equipos en el plano \(/).locator("xpath=following-sibling::div[1]");
const tarjetaInterruptor1TrasReabrir = listaEquiposPlanoTrasReabrir.locator('input[value="Interruptor 1 (abajo)"]').locator("xpath=..");
const tarjetaDobleTrasReabrir = listaEquiposPlanoTrasReabrir.locator('input[value="Interruptor doble"]').locator("xpath=..");
assert((await filaControla(tarjetaInterruptor1TrasReabrir, "Luz sala").count()) === 1, "El vínculo interruptor→luminaria persiste tras guardar y reabrir el proyecto");
assert((await filaControla(tarjetaDobleTrasReabrir, "Luz sala").count()) === 1, "El vínculo restante del doble ('Luz sala') persiste tras reabrir");
assert((await filaControla(tarjetaDobleTrasReabrir, "Luz cocina").count()) === 0, "El vínculo quitado ('Luz cocina') NO reaparece tras reabrir");

// --- 10. Borrar la luminaria "Luz sala": las referencias quedan
//     "suaves" (no rompe nada, se muestran como eliminadas) ---
await panelPlanoTrasReabrir.getByRole("button", { name: "Borrar", exact: true }).click();
await page.waitForTimeout(150);
const pLuminariaSala = await puntoPantallaDesdeImagen({ x: 300, y: 100 });
await page.mouse.click(pLuminariaSala.x, pLuminariaSala.y);
await page.waitForTimeout(300);
assert((await panelPlanoTrasReabrir.getByText("Equipos en el plano (4)").count()) === 1, "La luminaria 'Luz sala' se eliminó (quedan 4: 1 luminaria + 2 interruptores conmutados + 1 doble)");
assert((await tarjetaInterruptor1TrasReabrir.getByText("(luminaria eliminada)", { exact: false }).count()) === 1, "Interruptor 1 muestra la referencia suave '(luminaria eliminada)' sin romper nada");
assert((await tarjetaDobleTrasReabrir.getByText("(luminaria eliminada)", { exact: false }).count()) === 1, "El doble también muestra '(luminaria eliminada)' para su vínculo restante");

console.log("\nErrores de página:", errores);
assert(errores.length === 0, "Sin errores de página en todo el flujo (incluidas las referencias suaves tras eliminar una luminaria vinculada)");

await browser.close();
