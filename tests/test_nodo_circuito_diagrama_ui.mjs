// Nodo de "Circuito (PIA)" en el Diagrama unifilar — usuario, 2026-11-25:
// "la representación de los circuitos en sí... que realmente quiero
// mover en el plano". Mudado de Plano a Diagrama unifilar (usuario,
// 2026-12-03: "circuito pia diferencial pasan a diagrama unifilar ahí
// tiene más provecho esos símbolos" — reemplaza al viejo
// test_marcador_circuito_plano_ui.mjs, que probaba exactamente esto
// pero colocado en el Plano). Prueba colocarlo a mano (vía "+ Agregar"
// + "Vincular a", el mismo mecanismo genérico que ya usan tablero/
// transformador/fuenteEnergia) y la limpieza de referencias muertas al
// eliminar el circuito real (bug preexistente arreglado de paso:
// eliminarCircuito liberaba los nodos de sus EQUIPOS, pero nunca el
// nodo del propio circuito).
import { chromium } from "playwright";
import { fileURLToPath } from "url";
const DIR = fileURLToPath(new URL(".", import.meta.url));

const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const page = await browser.newPage();
const errores = [];
page.on("pageerror", (e) => errores.push(String(e)));
await page.goto(process.env.BASE_URL || "http://localhost:4343", { waitUntil: "networkidle" });

function assert(cond, msg) {
  if (!cond) { console.error("FALLO:", msg); process.exitCode = 1; } else { console.log("OK:", msg); }
}

// --- 0. Un circuito real para vincular (sin tablero — mismo criterio
//     que el test que reemplaza, para que no le autosugiera una
//     etiqueta jerárquica y el nombre vivo a comprobar sea simple). ---
await page.getByRole("button", { name: "Circuitos y resultados", exact: true }).click();
await page.waitForTimeout(300);
await page.getByPlaceholder("Ej: Iluminación cocina").fill("Circuito nodo diagrama");
await page.locator("label", { hasText: "Distancia (m)" }).locator("xpath=following-sibling::input[1]").fill("8");
await page.getByRole("button", { name: "+ Crear circuito" }).click();
await page.waitForTimeout(200);

// --- 1. Esquemas → Diagrama unifilar ---
await page.getByRole("button", { name: "Esquemas", exact: true }).click();
await page.waitForTimeout(150);
await page.getByRole("button", { name: "Diagrama unifilar", exact: true }).click();
await page.waitForTimeout(200);
const panelDiagrama = page.locator("div", { hasText: "Diagrama unifilar" }).filter({ has: page.locator("select") }).first();
const selectTipo = panelDiagrama.locator("select").filter({ has: page.locator('option:has-text("Acometida")') });
const inputNombre = panelDiagrama.getByPlaceholder("Nombre (ej. Q1, TD-01)");
const botonAgregar = panelDiagrama.getByRole("button", { name: "+ Agregar", exact: true });
// El editor del Diagrama embebe el MISMO <ContenidoSvgDiagrama> que el
// Informe técnico (memoria técnica en PDF) — TabsViewPager monta las 2
// pestañas a la vez, y "panelDiagrama" (div ancestro con el texto
// "Diagrama unifilar") termina siendo lo bastante amplio como para
// envolver también ese <svg> de solo lectura. Se distingue por su
// atributo `height="420"` (fijo, ver DiagramaUnifilar.tsx) — el svg
// del informe usa `viewBox` sin `height` fijo.
const svgEditor = page.locator('svg[height="420"]');

// --- 2. Tipo "Circuito (Breaker)" → "Vincular a" el circuito real ---
// El nombre mostrado para este tipo depende de la familia de la
// normativa activa (usuario, 2026-12-06: "PIA" es terminología IEC/
// europea, confunde con NEC) — "NEC" es la normativa por defecto de la
// app (Config.normativaPorDefecto), sin tocar nada acá, por eso se
// selecciona por "Circuito (Breaker)" y no por "Circuito (PIA)" (ese
// label solo aplica con familia IEC, ver nombreComponentePorNormativa
// en bibliotecaComponentes.ts). Se identifica el candidato de
// "Vincular a" por EXCLUSIÓN de la opción placeholder en vez de por su
// texto literal: un circuito recién creado recibe una etiqueta
// autosugerida (ej. "C1", ver sistema de etiquetado) que prevalece
// sobre su nombre en etiquetaEntidad() — no vale la pena fijar ese
// texto autogenerado a mano en la prueba.
await selectTipo.selectOption({ label: "Circuito (Breaker)" });
await inputNombre.fill("Nodo-PIA1");
const selectVinculo = panelDiagrama.locator("select").filter({ has: page.locator('option:has-text("— Vincular a (opcional) —")') });
const opcionesVinculo = (await selectVinculo.locator("option").allTextContents()).filter((t) => t !== "— Vincular a (opcional) —");
assert(opcionesVinculo.length === 1, `El circuito real aparece como único candidato para 'Vincular a' al elegir el tipo 'Circuito (PIA)' (real: ${opcionesVinculo.join(", ")})`);
const etiquetaCircuito = opcionesVinculo[0];
await selectVinculo.selectOption({ label: etiquetaCircuito });
await botonAgregar.click();
await page.waitForTimeout(150);

// El nodo debe mostrar el NOMBRE VIVO de la entidad, no "Nodo-PIA1"
let svgTextos = await svgEditor.locator("text").allTextContents();
assert(svgTextos.includes(etiquetaCircuito), `El nodo muestra el nombre vivo del circuito real ("${etiquetaCircuito}"), no el nombre propio del nodo`);
assert(!svgTextos.includes("Nodo-PIA1"), "El nombre propio del nodo (fallback) NO se muestra mientras está vinculado");

// --- 3. Modo "Mover": se puede arrastrar como cualquier otro nodo ---
await panelDiagrama.getByRole("button", { name: "Mover", exact: true }).click();
const nodo = svgEditor.locator("g").filter({ has: page.locator("text", { hasText: etiquetaCircuito }) }).first();
const cajaAntes = await nodo.boundingBox();
await page.mouse.move(cajaAntes.x + 20, cajaAntes.y + 20);
await page.mouse.down();
await page.mouse.move(cajaAntes.x + 120, cajaAntes.y + 90, { steps: 5 });
await page.mouse.up();
await page.waitForTimeout(200);
const cajaDespues = await nodo.boundingBox();
assert(cajaAntes.x !== cajaDespues.x || cajaAntes.y !== cajaDespues.y, "El nodo del circuito se puede mover como cualquier otro");

// --- 4. Eliminar el circuito REAL: el nodo queda DESVINCULADO, no
//     borrado ni apuntando a un id muerto (bug preexistente arreglado
//     de paso en eliminarCircuito, useCircuitos.ts). ---
await page.getByRole("button", { name: "Circuitos y resultados", exact: true }).click();
await page.waitForTimeout(300);
await page.getByRole("button", { name: "Eliminar circuito Circuito nodo diagrama" }).click();
await page.waitForTimeout(200);

await page.getByRole("button", { name: "Esquemas", exact: true }).click();
await page.waitForTimeout(150);
await page.getByRole("button", { name: "Diagrama unifilar", exact: true }).click();
await page.waitForTimeout(200);
svgTextos = await svgEditor.locator("text").allTextContents();
assert(svgTextos.includes("Nodo-PIA1"), "Tras borrar el circuito real, el nodo NO desaparece y vuelve a mostrar su propio nombre (Nodo-PIA1)");
assert(!svgTextos.includes(etiquetaCircuito), `La etiqueta del circuito borrado ("${etiquetaCircuito}") ya no se muestra (no quedó una referencia fantasma)`);

console.log("\nErrores de página:", errores);
assert(errores.length === 0, "Sin errores de página en todo el flujo");

await page.screenshot({ path: DIR + "tmp/nodo_circuito_diagrama.png", fullPage: true });
await browser.close();
