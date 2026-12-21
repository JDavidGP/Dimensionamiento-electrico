// Lista de circuitos con scroll propio en celular — usuario, 2026-12-03:
// "la lista donde se encuentra los circuitos que tal hacerlo como una
// lista que se desplaza... en vez de cargar toda la lista". Aclarado
// en la conversación: cada circuito YA es un acordeón colapsado (ver
// TablaResultados.tsx) — el problema real es que la PÁGINA entera
// crece sin límite con muchos circuitos, no que haga falta paginar/
// cargar de a poco (típico de 10-30 circuitos, sin problema de
// rendimiento real). Solución elegida: la lista misma recibe su propia
// "cajita" con scroll interno (`.circuitos-lista-scroll`, max-height:
// 60vh bajo 680px) — nada cambia en desktop.
import { chromium } from "playwright";
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 } }); // tamaño de teléfono, a propósito
const errores = [];
page.on("pageerror", (e) => errores.push(String(e)));
await page.goto(process.env.BASE_URL || "http://localhost:4343", { waitUntil: "networkidle" });

function assert(cond, msg) {
  if (!cond) { console.error("FALLO:", msg); process.exitCode = 1; } else { console.log("OK:", msg); }
}

// --- 0. Suficientes circuitos como para desbordar la cajita de verdad ---
await page.getByRole("button", { name: "Circuitos y resultados", exact: true }).click();
await page.waitForTimeout(200);
// Celular: "Nombre del circuito" y "Distancia (m)" viven en pasos
// distintos del formulario (ver FormularioCircuito.tsx, BurbujasPaso) —
// el paso activo NO se resetea solo al crear un circuito, así que cada
// vuelta toca ambas burbujas sin asumir en cuál quedó la anterior.
// .first() en ambas burbujas: "Datos del circuito" y "Datos del
// equipo" muestran las MISMAS etiquetas de paso (Identificación/
// Características eléctricas) y el de Circuito es el primero en el DOM.
for (let i = 1; i <= 20; i++) {
  await page.getByRole("button", { name: /1\. Identificación/ }).first().click();
  await page.getByPlaceholder("Ej: Iluminación cocina").fill(`Circuito ${i}`);
  await page.getByRole("button", { name: /2\. Características/ }).first().click();
  await page.locator("label", { hasText: "Distancia (m)" }).locator("xpath=following-sibling::input[1]").fill("8");
  await page.getByRole("button", { name: "+ Crear circuito" }).click();
  await page.waitForTimeout(80);
}

// --- 1. Bajo 680px: la cajita es genuinamente scrolleable (overflow real, no solo en teoría) ---
const infoLista = await page.evaluate(() => {
  const el = document.querySelector(".circuitos-lista-scroll");
  const cs = getComputedStyle(el);
  return { overflowY: cs.overflowY, scrollable: el.scrollHeight > el.clientHeight };
});
assert(infoLista.overflowY === "auto", "La lista de circuitos tiene overflow-y:auto en celular");
assert(infoLista.scrollable, "Con 20 circuitos, la lista es más alta que su cajita — overflow real, no solo recortado en teoría");

// `isVisible()` de Playwright no distingue "clippeado por el scroll de
// un ancestro" de "realmente en pantalla" (solo mira tamaño/CSS, no la
// posición de scroll) — por eso la comprobación real es geométrica:
// antes de scrollear, el último circuito queda por DEBAJO del borde
// inferior de la cajita; después de scrollear hasta el final, queda
// DENTRO de ese borde.
// Acotado a la propia cajita a propósito: "Circuito 20" también puede
// aparecer como <option> de algún <select> en otro panel (ej. "¿Qué
// circuito?" de "Generar circuito" en el Plano, montado en paralelo
// por TabsViewPager) — sin acotar, ".first()" podría agarrar esa otra
// coincidencia en vez de la fila real dentro de la lista.
function filaCircuito20() {
  return page.locator(".circuitos-lista-scroll").getByText("Circuito 20", { exact: false }).first();
}
async function dentroDeLaCajita() {
  const cajaFila = await filaCircuito20().boundingBox();
  const cajaLista = await page.locator(".circuitos-lista-scroll").boundingBox();
  return cajaFila.y < cajaLista.y + cajaLista.height;
}
assert(!(await dentroDeLaCajita()), "Antes de scrollear, 'Circuito 20' (el último) queda por debajo del borde visible de la cajita");
await page.evaluate(() => {
  const el = document.querySelector(".circuitos-lista-scroll");
  el.scrollTop = el.scrollHeight;
});
await page.waitForTimeout(100);
assert(await dentroDeLaCajita(), "Tras scrollear la cajita hasta el final, 'Circuito 20' queda dentro del borde visible");

// --- 2. Cada circuito sigue siendo un acordeón colapsado normal dentro
//     de la cajita — este cambio no tocó esa parte. "Circuito 20" (el
//     último creado) ya viene auto-expandido de por sí (mismo criterio
//     que el resto de la app: solo el último creado se auto-expande),
//     así que para probar el click de abrir/cerrar se usa otro, uno
//     que arranca colapsado. ---
const filaCircuito10 = page.locator(".circuitos-lista-scroll").getByText("Circuito 10", { exact: false }).first();
// Un solo circuito activo a la vez (acordeón de selección única) —
// "Circuito 20" ya viene expandido de por sí ("en: Circuito 20" en el
// formulario de Agregar equipo). Clickear "Circuito 10" debe activarlo
// a ÉL (cambia el "en: ...") y cerrar el anterior.
assert((await page.getByText("en: Circuito 20", { exact: true }).count()) === 1, "Antes de clickear, el formulario de Agregar equipo muestra 'en: Circuito 20' (el auto-expandido)");
await filaCircuito10.click();
await page.waitForTimeout(150);
assert((await page.getByText("en: Circuito 10", { exact: true }).count()) === 1, "Al tocar 'Circuito 10' dentro de la cajita, se expande normal (el formulario pasa a 'en: Circuito 10')");
assert((await page.getByText("en: Circuito 20", { exact: true }).count()) === 0, "'Circuito 20' se colapsó al activarse 'Circuito 10' (un solo circuito activo a la vez)");

// --- 3. Desktop (ancho normal): sin el límite de altura — no hace
//     falta, sobra espacio vertical (misma media query que .circuitos-grid). ---
await page.setViewportSize({ width: 1280, height: 900 });
await page.waitForTimeout(150);
const infoListaDesktop = await page.evaluate(() => {
  const el = document.querySelector(".circuitos-lista-scroll");
  const cs = getComputedStyle(el);
  return { overflowY: cs.overflowY, scrollable: el.scrollHeight > el.clientHeight };
});
assert(infoListaDesktop.overflowY !== "auto", "En desktop, la lista NO tiene el límite de altura (la media query es solo bajo 680px)");
assert(!infoListaDesktop.scrollable, "En desktop, la lista completa entra sin necesitar scroll propio");

console.log("\nErrores de página:", errores);
assert(errores.length === 0, "Sin errores de página durante todo el flujo");

await browser.close();
