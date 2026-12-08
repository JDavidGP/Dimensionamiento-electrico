// src/modules/tablero/tipos.ts
//
// Forma de Tablero que ESTE módulo normaliza/crea — el modelo canónico
// completo del proyecto sigue viviendo en hooks/useCircuitos.js (en JS
// hasta la etapa de componentes/hooks de la migración). Las funciones
// que solo LEEN/PASAN campos de Circuito (no los normalizan) usan
// genéricos en vez de una interfaz Circuito completa — preservan
// cualquier campo extra del objeto real sin tener que conocerlo acá
// (ver asignarCircuitoATablero/asignarLineasACircuito más abajo).

export interface Tablero {
  id?: string;
  nombre: string;
  etiqueta: string;
  funcion: string;
  tensionAlimentacion: number;
  fases: string;
  capacidadKW: number | "";
  tableroPadreId: string | null;
  longitudAlimentador: number;
  materialAlimentador: string;
  lineasAlimentador: string[];
  conmutacion: Record<string, unknown> | null;
  simultaneidadREBT: Record<string, unknown> | null;
  gradoElectrificacion: "basica" | "elevada" | null;
  notas: string;
  // ¿Lleva protector contra sobretensiones (DPS/SPD)? — usuario,
  // 2026-11-28, REBT ITC-BT-23. Puramente documental (como
  // conmutacion/simultaneidadREBT): no alimenta ningún cálculo, solo
  // decide si sincronizarCadenaProteccionREBT (hooks/useCircuitos.ts)
  // agrega el nodo de DPS al diagrama unifilar de este tablero. REBT no
  // lo exige en TODA instalación (depende del nivel de riesgo/densidad
  // de impactos de rayos de la zona, ITC-BT-23 §3) — por eso es un
  // dato que el instalador declara, no un default forzado.
  llevaDPS: boolean;
  // Clase (I/II/III) y corriente de descarga (kA) — usuario, 2026-12-06:
  // "¿Lleva DPS?" era un simple sí/no documental, sin los datos que de
  // verdad lo dimensionan (ITC-BT-23: Clase I para riesgo de rayo
  // directo/estructura con pararrayos, Clase II para el caso general en
  // el cuadro principal, Clase III para proteger equipos sensibles cerca
  // del punto de uso; la corriente de descarga nominal/máxima en kA es
  // el dato de la ficha técnica del DPS elegido). Solo tiene sentido
  // cuando llevaDPS=true — "" = no cargado todavía, no se fuerza un
  // valor. Sigue siendo documental (no alimenta ningún cálculo), mismo
  // criterio que llevaDPS.
  claseDPS: "I" | "II" | "III" | "";
  corrienteDescargaDPSKa: number | "";
  // Polos del IGA (interruptor general automático, el breaker de ESTE
  // tablero que protege su propio alimentador) — usuario, 2026-12-06:
  // el amperaje del IGA YA se calcula (ver calcularAlimentador.ts,
  // mostrado como "Breaker (IGA)" en Tableros/Informe técnico), pero
  // faltaba un dato propio para sus polos (2 para mono/bi, 3 o 4 para
  // trifásico según si también se corta el neutro) — documental, no
  // se infiere a la fuerza de `fases` porque el caso de 4 polos es una
  // decisión del instalador, no una regla mecánica.
  polosIGA: number | "";
  /**
   * Capacidad de interrupción (Icu, kA) del IGA de ESTE tablero —
   * usuario, 2026-12-08, hueco encontrado en la auditoría de
   * cortocircuito: la Icc ya se calculaba (TableroMediator.
   * cortocircuitoDesdeTablero) pero nunca se comparaba contra un dato
   * real del breaker — el aviso solo le pedía al instalador "verificar
   * a mano". "" = no cargado todavía, no se fuerza un valor (ficha
   * técnica del IGA elegido). Mismo criterio documental que
   * corrienteDescargaDPSKa — distinto de `Circuito.capacidadInterrupcionKA`
   * (el Icu de cada breaker de circuito es un dispositivo físico
   * DISTINTO del IGA, aunque ambos se comparan contra la MISMA Icc de
   * este tablero, ver BloqueCortocircuito en PanelTableros.tsx).
   */
  capacidadInterrupcionIGAKA: number | "";
}

export interface DatosTablero extends Partial<Omit<Tablero, "id">> {}

export interface ConTableroId {
  tableroId?: string | null;
}
