// src/modules/etiquetado/index.ts
//
// "Sistema de etiquetado" — pedido explícito del usuario (2026-11-20):
// un código corto y visible (ej. "TD1", "TD1-C3", "TD1-C3-E1") más una
// descripción de "qué hace" cada objeto (tablero/circuito/equipo), y un
// punto único donde consultarlos todos juntos (ver PanelDirectorio.jsx).
//
// `etiqueta` y `funcion` NO son el id interno (`generarId()`, UUID,
// usado por todo el resto de la app para referencias/FKs) — son datos
// de presentación que el usuario ve y escribe, tal como un electricista
// rotularía un breaker o una caja en el terreno. El id interno sigue
// siendo la única fuente de verdad para relaciones; la etiqueta es
// puramente descriptiva, puede repetirse o quedar vacía sin romper nada.
//
// Autogenerado CON JERARQUÍA, pedido explícito del usuario — pero
// siempre como SUGERENCIA editable, nunca forzada: se calcula una vez,
// al abrir el formulario de un objeto NUEVO (ver useCircuitos.js), y
// después es un campo de texto común — el usuario la puede borrar o
// reescribir con su propia convención sin que nada se la vuelva a pisar.
//
// Módulo puro — cero React, cero UI. Se usa a través de
// EtiquetadoMediator (core/mediators/EtiquetadoMediator.ts).

interface ConEtiqueta {
  etiqueta?: string;
}

/**
 * Sugiere la próxima etiqueta de TABLERO libre, tipo "TD1", "TD2"... —
 * cuenta cuántos tableros YA tienen una etiqueta con ese prefijo y
 * ofrece la primera que no esté tomada (nunca reutiliza una etiqueta
 * existente, aunque el tablero que la tenía se haya borrado y "liberado"
 * el número — más simple y menos sorpresivo que reciclar huecos).
 */
export function sugerirEtiquetaTablero(tableros: ConEtiqueta[] = [], prefijo: string = "TD"): string {
  return siguienteLibre(prefijo, tableros.map((t) => t.etiqueta));
}

/**
 * Sugiere la próxima etiqueta de CIRCUITO libre dentro de un tablero,
 * tipo "TD1-C3" — se basa en la etiqueta del tablero (o, si el tablero
 * todavía no tiene una, en "C{n}" a secas, sin prefijo de tablero).
 */
export function sugerirEtiquetaCircuito(tableroEtiqueta: string | null | undefined, circuitosDelTablero: ConEtiqueta[] = []): string {
  const prefijo = tableroEtiqueta ? `${tableroEtiqueta}-C` : "C";
  return siguienteLibre(prefijo, circuitosDelTablero.map((c) => c.etiqueta));
}

/**
 * Sugiere la próxima etiqueta de EQUIPO libre dentro de un circuito,
 * tipo "TD1-C3-E1" — mismo criterio, basada en la etiqueta del circuito.
 */
export function sugerirEtiquetaEquipo(circuitoEtiqueta: string | null | undefined, equiposDelCircuito: ConEtiqueta[] = []): string {
  const prefijo = circuitoEtiqueta ? `${circuitoEtiqueta}-E` : "E";
  return siguienteLibre(prefijo, equiposDelCircuito.map((e) => e.etiqueta));
}

/** Primer "prefijo{n}" (n arrancando en 1) que no esté ya en `existentes`. */
function siguienteLibre(prefijo: string, existentes: (string | null | undefined)[] = []): string {
  const usadas = new Set(existentes.filter(Boolean));
  let n = 1;
  while (usadas.has(`${prefijo}${n}`)) n++;
  return `${prefijo}${n}`;
}

interface ConId {
  id?: string;
}
interface ConCircuitoId extends ConId {
  circuitoId?: string | null;
}
interface ConIdYEtiqueta extends ConId {
  etiqueta?: string;
}

/**
 * ID corto de un EQUIPO ya creado, tipo "C1-E1" — usuario, 2026-12-06
 * (BACKLOG item 7, Parte A): "en vez de elegirlo de una lista larga",
 * un selector rápido en el Plano (y cualquier otro picker de equipo
 * que reuse esta misma etiqueta) muestra este ID como prefijo.
 *
 * A diferencia de `sugerirEtiquetaEquipo`/`Equipo.etiqueta` (una
 * SUGERENCIA fija que se calcula UNA VEZ al crear el equipo y después
 * es editable/puede quedar vieja si el circuito se renombra después),
 * este ID SIEMPRE se recalcula al vuelo a partir de 2 datos que
 * siempre están al día: la etiqueta ACTUAL del circuito + la posición
 * de este equipo dentro del array de equipos de ESE circuito (orden de
 * creación — E1 es el primero que se agregó, nunca se guarda como
 * campo nuevo). null si el circuito no existe o no tiene etiqueta (no
 * se inventa un prefijo "C?" para un circuito sin etiquetar).
 */
export function idCortoEquipo(equipo: ConCircuitoId, circuitos: ConIdYEtiqueta[] = [], equipos: ConCircuitoId[] = []): string | null {
  const circuito = circuitos.find((c) => c.id === equipo.circuitoId);
  if (!circuito?.etiqueta) return null;
  const equiposDelCircuito = equipos.filter((e) => e.circuitoId === equipo.circuitoId);
  const indice = equiposDelCircuito.findIndex((e) => e.id === equipo.id) + 1;
  if (indice <= 0) return null;
  return `${circuito.etiqueta}-E${indice}`;
}
