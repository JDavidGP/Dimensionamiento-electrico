// src/modules/motor/deteccionCargaNoLineal.ts
//
// Detección automática de "carga no lineal" por palabras clave en el
// nombre/función del equipo — usuario, 2026-12-06 (BACKLOG item 9),
// al decidir cómo marcar la casilla manual para el cálculo del neutro
// en trifásico (NEC 310.15(E)(1)(3)): "en futuras versiones quiero
// que se haga de manera automática, y con la confirmación de los
// datos con el electricista o instalador encargado".
//
// Mismo patrón que elegirSimboloEquipo (modules/diagrama/
// seleccionSimbolo.ts): heurística PURA por palabras clave, singular
// Y plural explícitos (no "s?" opcional) — ese archivo documenta un
// bug real de \b roto por la "s" final del plural, mismo cuidado acá.
// Nunca determina con certeza, así que NUNCA fuerza el campo — solo
// SUGIERE: el llamador (FormularioEquipo.tsx) muestra la sugerencia y
// exige un clic explícito del instalador antes de marcar
// Equipo.cargaNoLineal (decisión del usuario, 2026-12-09,
// AskUserQuestion: "sugerencia sin marcar, un clic para confirmar").

function normalizar(texto: string): string {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, ""); // saca acentos, igual criterio que seleccionSimbolo.ts
}

interface EquipoParaSugerirCargaNoLineal {
  nombre?: string;
  funcion?: string;
}

export interface SugerenciaCargaNoLineal {
  sugiere: boolean;
  /** La palabra/frase clave que disparó la sugerencia — null si no sugiere. Para mostrarle al instalador POR QUÉ se sugiere, no una caja negra. */
  palabraClave: string | null;
}

// Ejemplos de carga no lineal citados por el propio usuario (LED,
// variador/VFD, electrónico, fuente conmutada) + "inversor" y "balasto
// electrónico" (ejemplos de libro de texto igual de estándar: ambos
// son fuentes conmutadas de hecho, driver de LED/balasto electrónico
// de fluorescente). Lista deliberadamente ACOTADA a lo explícito, no
// una lista exhaustiva de "todo lo que podría ser electrónico" — una
// sugerencia de más (ej. "cargador de celular") que el instalador
// tiene que rechazar seguido entrena a ignorar la sugerencia.
const PALABRAS_CLAVE_CARGA_NO_LINEAL = [
  "led",
  "leds",
  "variador",
  "variadores",
  "vfd",
  "vfds",
  "electronico",
  "electronicos",
  "electronica",
  "electronicas",
  "fuente conmutada",
  "fuentes conmutadas",
  "inversor",
  "inversores",
  "balasto electronico",
  "balastos electronicos",
];

export function sugerirCargaNoLineal(equipo: EquipoParaSugerirCargaNoLineal): SugerenciaCargaNoLineal {
  const texto = normalizar(`${equipo.nombre ?? ""} ${equipo.funcion ?? ""}`);
  for (const palabra of PALABRAS_CLAVE_CARGA_NO_LINEAL) {
    if (new RegExp(`\\b${palabra}\\b`).test(texto)) {
      return { sugiere: true, palabraClave: palabra };
    }
  }
  return { sugiere: false, palabraClave: null };
}
