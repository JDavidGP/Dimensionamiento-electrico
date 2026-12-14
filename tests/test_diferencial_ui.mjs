// Diferencial (ID) — REBT ITC-BT-25, cita exacta: "garantizando un
// máximo de cinco circuitos por cada diferencial". Usuario, 2026-11-25:
// discutiendo la jerarquía REBT (ICP→IGA→Diferencial→PIA→consumidores)
// frente al modelo más plano de NEC, señaló que el Diferencial "agrupa
// x cantidad de PIA según normativa... así que supongo que si debería
// tener su propio marcador en el plano" — confirmado, y el límite de 5
// confirmado FIJO ("usa el 5 fijo por ahora"). REBT únicamente: NEC/CIEN
// no tienen este concepto de agrupación (GFCI/AFCI van por circuito).
//
// Cubre: creación (PanelDiferenciales, solo bajo IEC_ES), asignación de
// circuitos (select en TablaResultados), la advertencia de ITC-BT-25 al
// superar 5, y el nodo propio en el Diagrama unifilar (colocación
// manual + mover + la limpieza de referencias muertas al eliminar el
// diferencial real — mismo criterio ya verificado para Circuito en
// test_nodo_circuito_diagrama_ui.mjs). El marcador vivía en el Plano
// hasta el 2026-12-03 ("circuito pia diferencial pasan a diagrama
// unifilar ahí tiene más provecho esos símbolos") — mudado acá.
import { chromium } from "playwright";
import { fileURLToPath } from "url";
const DIR = fileURLToPath(new URL(".", import.meta.url));

const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 1400 } });
const errores = [];
page.on("pageerror", (e) => errores.push(String(e)));
await page.goto(process.env.BASE_URL || "http://localhost:4343", { waitUntil: "networkidle" });

function assert(cond, msg) {
  if (!cond) { console.error("FALLO:", msg); process.exitCode = 1; } else { console.log("OK:", msg); }
}

// --- 0. Normativa IEC_ES (REBT) — el Diferencial es exclusivo de esta normativa ---
await page.getByRole("button", { name: "Normativa", exact: true }).click();
await page.waitForTimeout(150);
await page.getByRole("button", { name: "NEC ▾" }).click();
await page.getByRole("button", { name: "IEC", exact: true }).click();
await page.getByRole("button", { name: "Validar", exact: true }).click();
await page.waitForTimeout(200);
const botonContinuar = page.getByRole("button", { name: "Continuar y recalcular", exact: true });
if (await botonContinuar.count()) {
  await botonContinuar.click();
  await page.waitForTimeout(200);
}

// --- 1. Tableros: PanelDiferenciales visible bajo IEC_ES, crear 1 ---
await page.getByRole("button", { name: "Tableros", exact: true }).click();
await page.waitForTimeout(300);
assert((await page.getByRole("button", { name: "Diferenciales (ID)" }).count()) === 1, "El panel de Diferenciales aparece bajo IEC_ES");

await page.getByRole("button", { name: "+ Nuevo diferencial" }).click();
await page.getByPlaceholder("Ej: ID planta baja").fill("ID-1");
await page.getByRole("button", { name: "+ Crear diferencial" }).click();
await page.waitForTimeout(200);
assert((await page.getByText("ID-1", { exact: true }).count()) >= 1, "Diferencial ID-1 creado");

// --- 2. Circuitos y resultados: crear 6 circuitos y asignarlos todos a ID-1 ---
await page.getByRole("button", { name: "Circuitos y resultados", exact: true }).click();
await page.waitForTimeout(300);

async function crearCircuito(nombre) {
  await page.getByPlaceholder("Ej: Iluminación cocina").fill(nombre);
  await page.locator("label:has-text('Distancia (m)')").locator("..").locator("input").fill("8");
  await page.getByRole("button", { name: "+ Crear circuito" }).click();
  await page.waitForTimeout(150);
}

for (let i = 1; i <= 6; i++) {
  await crearCircuito(`Circuito ${i}`);
}

async function asignarADiferencial(nombreCircuito, nombreDiferencial) {
  const fila = page.locator("div").filter({ hasText: nombreCircuito }).filter({ has: page.getByLabel(`Diferencial de ${nombreCircuito}`) }).first();
  const select = page.getByLabel(`Diferencial de ${nombreCircuito}`);
  await select.selectOption({ label: nombreDiferencial });
}

for (let i = 1; i <= 6; i++) {
  await asignarADiferencial(`Circuito ${i}`, "ID-1");
  await page.waitForTimeout(80);
}

// --- 3. La advertencia de ITC-BT-25 aparece con 6 (> 5) ---
await page.getByRole("button", { name: "Tableros", exact: true }).click();
await page.waitForTimeout(250);
// Acotado al SeccionFormulario que envuelve PanelDiferenciales
// (App.tsx) — "Diferenciales (ID)" ahora es el título de ese
// desplegable, no un <div> propio dentro del panel.
const panelDiferenciales = page.getByRole("button", { name: "Diferenciales (ID)" }).locator("xpath=..");
await panelDiferenciales.getByText("ID-1", { exact: true }).click();
await page.waitForTimeout(150);
assert(
  (await page.getByText(/Agrupa 6 circuitos.*máximo de 5/).count()) >= 1,
  "Con 6 circuitos asignados, avisa que ITC-BT-25 permite máximo 5 por diferencial"
);

// --- 3b. Desasignar uno (vuelve a 5): la advertencia desaparece ---
await page.getByRole("button", { name: "Circuitos y resultados", exact: true }).click();
await page.waitForTimeout(250);
await page.getByLabel("Diferencial de Circuito 6").selectOption({ label: "— sin diferencial —" });
await page.waitForTimeout(150);

// --- 3c. ITC-BT-25 §2.1 (usuario, 2026-11-26, "citar normativas para
//     las distancias de instalación"): a diferencia del límite de 5 (un
//     exceso puntual), REBT exige diferencial en TODOS los circuitos
//     sin excepción — "Circuito 6" recién desasignado debe avisarlo, los
//     5 que SIGUEN con ID-1 asignado no. Cada tarjeta se acota desde el
//     botón "Editar circuito X" (único por nombre) hasta su tarjeta
//     completa (2 niveles arriba: botón -> fila de encabezado -> tarjeta
//     con el detalle), para no mezclarla con las de otros circuitos.
const tarjetaCircuito6 = page.getByRole("button", { name: "Editar circuito Circuito 6" }).locator("xpath=../..");
assert((await tarjetaCircuito6.getByText(/ITC-BT-25 §2.1/).count()) === 1, "'Circuito 6', recién sin diferencial, avisa ITC-BT-25 §2.1 (todo circuito debe tener uno)");

// "Circuito 1" no se auto-expande solo (solo el último creado lo hace)
// — hay que abrirlo a mano para poder revisar su propio detalle.
const filaCircuito1 = page.getByRole("button", { name: "Editar circuito Circuito 1" }).locator("xpath=..");
await filaCircuito1.click({ position: { x: 10, y: 10 } }); // esquina izquierda de la fila — lejos de los botones ✎/× de la derecha
await page.waitForTimeout(150);
const tarjetaCircuito1 = page.getByRole("button", { name: "Editar circuito Circuito 1" }).locator("xpath=../..");
assert((await tarjetaCircuito1.getByText(/ITC-BT-25 §2.1/).count()) === 0, "'Circuito 1', que SIGUE con ID-1 asignado, no muestra el aviso");

await page.getByRole("button", { name: "Tableros", exact: true }).click();
await page.waitForTimeout(250);
assert((await page.getByText(/Agrupa 6 circuitos/).count()) === 0, "Al volver a 5 circuitos, la advertencia de ITC-BT-25 (límite de 5) desaparece");

// --- 4. Nodo propio en el Diagrama unifilar: colocar a mano, vincular, mover ---
await page.getByRole("button", { name: "Esquemas", exact: true }).click();
await page.waitForTimeout(150);
await page.getByRole("button", { name: "Diagrama unifilar", exact: true }).click();
await page.waitForTimeout(200);
const panelDiagrama = page.locator("div", { hasText: "Diagrama unifilar" }).filter({ has: page.locator("select") }).first();
// El editor embebe el MISMO <ContenidoSvgDiagrama> que el Informe
// técnico (memoria en PDF) — TabsViewPager monta ambas pestañas a la
// vez. Se distingue el svg del editor por su atributo `height="420"`
// (fijo, ver DiagramaUnifilar.tsx); el del informe usa `viewBox` sin
// `height` fijo — mismo criterio que test_nodo_circuito_diagrama_ui.mjs.
const svgEditor = page.locator('svg[height="420"]');
const selectTipoDiagrama = panelDiagrama.locator("select").filter({ has: page.locator('option:has-text("Acometida")') });
const inputNombreDiagrama = panelDiagrama.getByPlaceholder("Nombre (ej. Q1, TD-01)");
const botonAgregarDiagrama = panelDiagrama.getByRole("button", { name: "+ Agregar", exact: true });

await selectTipoDiagrama.selectOption({ label: "Diferencial (ID)" });
await inputNombreDiagrama.fill("Nodo-ID1");
const selectVinculoDiagrama = panelDiagrama.locator("select").filter({ has: page.locator('option:has-text("— Vincular a (opcional) —")') });
assert((await selectVinculoDiagrama.locator("option").filter({ hasText: "ID-1" }).count()) === 1, "El diferencial real aparece como candidato para 'Vincular a' al elegir el tipo 'Diferencial (ID)'");
await selectVinculoDiagrama.selectOption({ label: "ID-1" });
await botonAgregarDiagrama.click();
await page.waitForTimeout(150);

let svgTextosDiferencial = await svgEditor.locator("text").allTextContents();
assert(svgTextosDiferencial.includes("ID-1"), 'El nodo muestra el nombre vivo del diferencial real ("ID-1"), no el nombre propio del nodo');
assert(!svgTextosDiferencial.includes("Nodo-ID1"), "El nombre propio del nodo (fallback) NO se muestra mientras está vinculado");

// Mover — se puede mover como cualquier otro nodo
await panelDiagrama.getByRole("button", { name: "Mover", exact: true }).click();
const nodoDiferencial = svgEditor.locator("g").filter({ has: page.locator("text", { hasText: "ID-1" }) }).first();
const cajaAntesDiferencial = await nodoDiferencial.boundingBox();
await page.mouse.move(cajaAntesDiferencial.x + 20, cajaAntesDiferencial.y + 20);
await page.mouse.down();
await page.mouse.move(cajaAntesDiferencial.x + 120, cajaAntesDiferencial.y + 90, { steps: 5 });
await page.mouse.up();
await page.waitForTimeout(200);
const cajaDespuesDiferencial = await nodoDiferencial.boundingBox();
assert(cajaAntesDiferencial.x !== cajaDespuesDiferencial.x || cajaAntesDiferencial.y !== cajaDespuesDiferencial.y, "El nodo del diferencial se puede mover como cualquier otro");

// --- 5. Eliminar el diferencial REAL: el nodo queda DESVINCULADO, no destruido (mismo criterio que Circuito/Tablero/...) ---
await page.getByRole("button", { name: "Tableros", exact: true }).click();
await page.waitForTimeout(250);
await page.getByRole("button", { name: "Eliminar diferencial ID-1" }).click();
await page.waitForTimeout(200);

await page.getByRole("button", { name: "Esquemas", exact: true }).click();
await page.waitForTimeout(150);
await page.getByRole("button", { name: "Diagrama unifilar", exact: true }).click();
await page.waitForTimeout(200);
svgTextosDiferencial = await svgEditor.locator("text").allTextContents();
assert(svgTextosDiferencial.includes("Nodo-ID1"), "Tras borrar el diferencial real, el nodo NO desaparece y vuelve a mostrar su propio nombre (Nodo-ID1)");
assert(!svgTextosDiferencial.includes("ID-1"), "El nombre del diferencial borrado ya no se muestra (no quedó una referencia fantasma)");

// Y los 5 circuitos que agrupaba quedaron sin asignar (no se borraron)
await page.getByRole("button", { name: "Circuitos y resultados", exact: true }).click();
await page.waitForTimeout(250);
assert((await page.getByLabel("Diferencial de Circuito 1").locator("option:checked").textContent()).includes("sin diferencial"), "Al eliminar el diferencial, los circuitos que agrupaba quedan sin asignar (no se borran)");

console.log("\nErrores de página:", errores);
assert(errores.length === 0, "Sin errores de página en todo el flujo");

await page.screenshot({ path: DIR + "tmp/diferencial.png", fullPage: true });
await browser.close();
