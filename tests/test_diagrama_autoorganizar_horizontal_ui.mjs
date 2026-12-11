// Vista horizontal de "Autoorganizar" en el Diagrama unifilar —
// usuario, 2026-11-29: "cuando son muchos circuitos la vista vertical
// no contiene todo y tenés que alejar para ver todo, pensé que una
// vista en horizontal puede arreglar eso". La mecánica de layout en sí
// (intercambiar ejes) ya está probada en modules/diagrama/autoorganizar
// (test_autoorganizar.mjs) — esta prueba cubre el CABLEADO en la UI
// real: el selector existe, y elegir "Horizontal" + tocar
// "Autoorganizar" de verdad cambia las posiciones en pantalla (no solo
// en la función pura).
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

// --- 1. Tablero + 2 circuitos con equipo cada uno (misma rama, 2 hermanos) ---
await page.getByRole("button", { name: "Tableros", exact: true }).click();
await page.waitForTimeout(300);
await page.getByRole("button", { name: "+ Nuevo tablero" }).click();
await page.getByPlaceholder("Ej: Tablero principal, Subpanel cocina").fill("TD1");
await page.getByRole("button", { name: "+ Crear tablero" }).click();
await page.waitForTimeout(300);

await page.getByRole("button", { name: "Circuitos y resultados", exact: true }).click();
await page.waitForTimeout(300);
await page.getByPlaceholder("Ej: Iluminación cocina").fill("Circuito A");
await page.getByPlaceholder("Ej: TD1-C3", { exact: true }).fill("C1");
await page.locator("label:has-text('Distancia (m)')").locator("..").locator("input").fill("0");
await page.getByRole("button", { name: "+ Crear circuito" }).click();
await page.waitForTimeout(200);
await page.getByLabel("Tablero de Circuito A").selectOption({ label: "TD1" });

await page.getByPlaceholder("Ej: Iluminación cocina").fill("Circuito B");
await page.getByPlaceholder("Ej: TD1-C3", { exact: true }).fill("C2");
await page.locator("label:has-text('Distancia (m)')").locator("..").locator("input").fill("0");
await page.getByRole("button", { name: "+ Crear circuito" }).click();
await page.waitForTimeout(200);
await page.getByLabel("Tablero de Circuito B").selectOption({ label: "TD1" });

await page.getByText("¿Preferís pegar una lista? Importar equipos por texto").click();
await page.waitForTimeout(150);
await page.locator("textarea").fill("C1\n1 Luz A 60W\nC2\n1 Luz B 60W");
await page.getByRole("button", { name: "Previsualizar", exact: true }).click();
await page.waitForTimeout(200);
await page.getByRole("button", { name: /Importar \d+ equipos?/ }).click();
await page.waitForTimeout(300);

// --- 2. Diagrama unifilar: el selector de orientación existe, default "Vertical" ---
await page.getByRole("button", { name: "Esquemas", exact: true }).click();
await page.waitForTimeout(150);
await page.getByRole("button", { name: "Diagrama unifilar", exact: true }).click();
await page.waitForTimeout(300);

const selectorOrientacion = page.locator("select").filter({ has: page.locator('option:has-text("Vertical")') });
assert((await selectorOrientacion.count()) === 1, "Existe el selector de orientación de Autoorganizar");
assert((await selectorOrientacion.inputValue()) === "vertical", "Por defecto arranca en 'Vertical' (comportamiento de siempre)");

async function posicionesEquipos() {
  const grupos = await page.locator("svg > g").evaluateAll((els) =>
    els
      .map((g) => {
        const transform = g.getAttribute("transform") || "";
        const m = transform.match(/translate\(([-\d.]+),\s*([-\d.]+)\)/);
        const texto = g.querySelector("text")?.textContent || "";
        return m ? { x: parseFloat(m[1]), y: parseFloat(m[2]), texto } : null;
      })
      .filter(Boolean)
  );
  // El nodo de equipo ahora antepone su ID corto ("C1-E1 Luz A" — ver
  // DiagramaSvgContenido.tsx, usuario 2026-12-11), de ahí endsWith en
  // vez de comparar texto exacto.
  return grupos.filter((g) => g.texto.endsWith("Luz A") || g.texto.endsWith("Luz B"));
}

// --- 3. Vertical (default): los 2 equipos hermanos quedan en la MISMA fila (y igual), columnas distintas ---
await page.getByRole("button", { name: "⇅ Autoorganizar", exact: true }).click();
await page.waitForTimeout(200);
let pos = await posicionesEquipos();
assert(pos.length === 2, `Encuentra los 2 nodos de equipo en el lienzo (real: ${pos.length})`);
assert(pos[0].y === pos[1].y, "Vertical: 'Luz A' y 'Luz B' quedan en la MISMA fila (y igual)");
assert(pos[0].x !== pos[1].x, "Vertical: ...pero en columnas distintas (x distinto)");

// --- 4. Horizontal: ahora quedan en la MISMA columna, filas distintas ---
await selectorOrientacion.selectOption("horizontal");
await page.waitForTimeout(100);
await page.getByRole("button", { name: "⇅ Autoorganizar", exact: true }).click();
await page.waitForTimeout(200);
pos = await posicionesEquipos();
assert(pos[0].x === pos[1].x, "Horizontal: 'Luz A' y 'Luz B' ahora quedan en la MISMA columna (x igual)");
assert(pos[0].y !== pos[1].y, "Horizontal: ...pero en filas distintas (y distinto) — se apilan hacia abajo, no se ensanchan");

console.log("\nErrores de página:", errores);
assert(errores.length === 0, "Sin errores de página en todo el flujo");

await page.screenshot({ path: DIR + "tmp/diagrama_autoorganizar_horizontal.png", fullPage: true });
await browser.close();
