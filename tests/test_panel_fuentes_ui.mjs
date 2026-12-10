import { chromium } from "playwright";
import { fileURLToPath } from "url";
const DIR = fileURLToPath(new URL(".", import.meta.url));

const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 1200 } });
const errores = [];
page.on("pageerror", (e) => errores.push(String(e)));
await page.goto((process.env.BASE_URL || "http://localhost:4343"), { waitUntil: "networkidle" });

function assert(cond, msg) {
  if (!cond) {
    console.error("FALLO:", msg);
    process.exitCode = 1;
  } else {
    console.log("OK:", msg);
  }
}

await page.getByRole("button", { name: "Tableros", exact: true }).click();
await page.waitForTimeout(350);

// --- Rediseño (2026-11-20): el cuadro de ARRIBA siempre está visible
// (no hay botón "+ Nueva fuente" que lo abra/cierre) y solo declara
// Nombre/Tipo. El cuadro de ABAJO es la lista — tocar una fuente la
// expande para configurar sus características (ya no hay botón ✎
// separado: expandir ES editar).
//
// "Rol" sacado del cuadro de ARRIBA (usuario, 2026-12-06: "no tiene
// sentido que se repita... entraría en conflicto" — declarar Principal
// arriba y poder elegir Secundaria/Aux para esa misma fuente en la
// edición) — vive ÚNICO en "Configurar características" (el cuadro de
// abajo), que de todos modos se auto-abre apenas se crea la fuente.
//
// Orden de creación (2026-12-10, BACKLOG item 8): "Red local" ya NO se
// ofrece como primera fuente — es la MISMA data que el tablero ya pide
// por su opción implícita cuando es la única fuente, pura redundancia.
// Aparece recién cuando YA hay otra fuente (Batería/Generador)
// declarada, para el caso real donde sirve (conmutación, declarar su
// rol junto a las demás) — por eso se crea el Generador PRIMERO.

// El cuadro de "Declarar fuente de energía" (ARRIBA) es el <form> que
// envuelve el input de nombre — se usa para acotar sus pills de Tipo,
// que son DISTINTOS de los que vuelven a aparecer dentro de cada
// tarjeta expandida más abajo (esos últimos siempre muestran los 3,
// sin restricción — son de una fuente YA creada, no de "crear una
// nueva").
const formCrearFuente = page.locator("form").filter({ has: page.getByPlaceholder("Ej: Red eléctrica local, Generador diesel 10kW") });

// --- 1. Declarar la primera fuente: Generador (Red local todavía no se ofrece, es la única posible) ---
assert((await formCrearFuente.getByRole("button", { name: "Red local", exact: true }).count()) === 0, "Sin ninguna otra fuente todavía, 'Red local' NO se ofrece en 'Declarar fuente de energía'");
await page.getByPlaceholder("Ej: Red eléctrica local, Generador diesel 10kW").fill("Generador PANEL-TEST");
await formCrearFuente.getByRole("button", { name: "Generador", exact: true }).click();
await page.getByRole("button", { name: "+ Crear fuente" }).click();
await page.waitForTimeout(200);

assert(await page.getByText("Generador PANEL-TEST").first().isVisible(), "La fuente creada aparece en la lista");
assert(await page.getByText("Sin representar en el diagrama unifilar").first().isVisible(), "Fuente recién creada (sin nodo) muestra la advertencia (tarjeta auto-expandida)");

// La tarjeta ya quedó auto-expandida (setActivaId en alCrear) — el rol
// se elige ACÁ, en "Configurar características", y hace falta
// "Guardar cambios" para que de verdad quede asignado.
await page.getByRole("button", { name: "Principal", exact: true }).first().click();
await page.getByRole("button", { name: "Guardar cambios" }).click();
await page.waitForTimeout(200);
assert(await page.getByText("Generador · Principal").isVisible(), "La tarjeta colapsada muestra tipo y rol tras guardarlo en 'Configurar características'");

// --- 2. Ahora que hay otra fuente, "Red local" sí se ofrece — declararla con el MISMO rol: debe quitárselo a la primera ---
assert((await formCrearFuente.getByRole("button", { name: "Red local", exact: true }).count()) === 1, "Con otra fuente ya declarada, 'Red local' pasa a ofrecerse");
await page.getByPlaceholder("Ej: Red eléctrica local, Generador diesel 10kW").fill("Red local PANEL-TEST");
await formCrearFuente.getByRole("button", { name: "Red local", exact: true }).click();
await page.getByRole("button", { name: "+ Crear fuente" }).click();
await page.waitForTimeout(200);

// Misma lógica que antes (rolTomadoPor), ahora en "Configurar
// características" en vez del cuadro de creación — el aviso se ve ANTES
// de guardar, es sobre el estado del formulario en vivo, no sobre lo ya guardado.
const avisoReasignacion = page.getByText('Le quitará el rol "Principal" a "Generador PANEL-TEST"');
await page.getByRole("button", { name: "Principal", exact: true }).first().click();
assert(await avisoReasignacion.isVisible(), "Al elegir un rol ya tomado, avisa que se lo quitará a la otra fuente");

// --- 3. Mismo formulario todavía abierto — completar el resto de
//     características antes de guardar todo junto ---
await page.getByPlaceholder("Ej: 10").fill("15");
await page.getByPlaceholder("Ej: 15").fill("22");
// El pill usa text-transform:capitalize solo visual — el texto real es
// "aluminio" en minúscula. .first(): TabsViewPager monta TODAS las
// pestañas siempre (ver nota de sesión) — puede haber otro selector de
// material "aluminio" en una pestaña inactiva (ej. FormularioCircuito);
// el de acá (Fuentes de energía, pestaña Tableros) es el primero en el DOM.
await page.getByRole("button", { name: "aluminio", exact: true }).first().click();
await page.locator('input[type="time"]').first().fill("18:00");
await page.locator('input[type="time"]').nth(1).fill("22:00");
await page.getByRole("button", { name: "Guardar cambios" }).click();
await page.waitForTimeout(200);

assert(await page.getByText("Red local · Principal · 15 kW").isVisible(), "La tarjeta colapsada refleja el rol Y la entrada de energía prevista, ambos guardados juntos");
assert((await page.getByText("Generador · Principal").count()) === 0, "La fuente anterior ya NO tiene el rol Principal (rol único por instalación)");
assert(await page.getByText("Generador PANEL-TEST").first().isVisible(), "La fuente anterior sigue existiendo, solo perdió el rol");

// Colapsar "Red local PANEL-TEST" (queda expandida tras guardar) — el
// conteo de más abajo necesita su estado COLAPSADO, igual que en el
// escenario original (ahí la que quedaba sin vincular era la primera
// creada, ya colapsada en ese punto del flujo).
await page.getByText("Red local PANEL-TEST", { exact: true }).click();
await page.waitForTimeout(150);

// --- 4. Vincularla desde el diagrama y confirmar que la advertencia desaparece ---
// Diagrama unifilar y Plano viven agrupados bajo "Esquemas" (ver SubTabs.jsx).
await page.getByRole("button", { name: "Esquemas", exact: true }).click();
await page.waitForTimeout(150);
await page.getByRole("button", { name: "Diagrama unifilar", exact: true }).click();
await page.waitForTimeout(350);
const selectTipo = page.locator("select").filter({ has: page.locator('option:has-text("Acometida")') });
await selectTipo.selectOption({ label: "Generador" });
const selectVinculo = page.locator("select").filter({ has: page.locator('option:has-text("— Vincular a (opcional) —")') });
assert((await selectVinculo.locator('option:has-text("Generador PANEL-TEST")').count()) === 1, "La fuente editada aparece como candidata para vincular");
await selectVinculo.selectOption({ label: "Generador PANEL-TEST" });
await page.getByRole("button", { name: "+ Agregar", exact: true }).click();
await page.waitForTimeout(200);

await page.getByRole("button", { name: "Tableros", exact: true }).click();
await page.waitForTimeout(350);
// "Red local PANEL-TEST" sigue sin vincular a un nodo — sigue mostrando
// su propia advertencia (1); lo que cambia es que ya no hay 2 (la del
// Generador, ya vinculado, desaparece).
assert(
  (await page.getByText("Sin representar en el diagrama unifilar").count()) === 1,
  "Tras vincularla, la advertencia del Generador desaparece del panel de fuentes (queda solo 1: la de Red local, todavía sin vincular)"
);

// --- 5. Eliminar ambas ---
await page.getByRole("button", { name: "Eliminar fuente Generador PANEL-TEST" }).click();
await page.waitForTimeout(150);
await page.getByRole("button", { name: "Eliminar fuente Red local PANEL-TEST" }).click();
await page.waitForTimeout(200);
assert((await page.getByText("Generador PANEL-TEST").count()) === 0, "La primera fuente eliminada ya no aparece en la lista");
assert((await page.getByText("Red local PANEL-TEST").count()) === 0, "La segunda fuente eliminada ya no aparece en la lista");

console.log("\nErrores de página:", errores);
assert(errores.length === 0, "Sin errores de página durante todo el flujo");

await page.screenshot({ path: DIR + "tmp/panel_fuentes.png", fullPage: true });
await browser.close();
