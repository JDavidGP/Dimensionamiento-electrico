import { potenciaDesdeCorriente } from "./corriente.ts";
import type { Equipo, Circuito } from "./tipos.ts";

export interface CargaCombinada {
  potenciaTotal: number;
  reactivaTotal: number;
  cosPhiEfectivo: number;
}

// Resuelve la potencia real de un equipo dentro de un circuito. Si el
// equipo se ingresó como corriente, necesita el voltaje/fases del
// CIRCUITO al que pertenece (no los guarda el equipo — un circuito
// mixto es un solo voltaje físico, no tiene sentido que cada equipo
// tenga el suyo).
export function potenciaDeEquipo(equipo: Equipo, circuito: Circuito): number {
  const unitaria =
    equipo.modoEntrada === "corriente"
      ? potenciaDesdeCorriente(equipo.valor, circuito.voltaje, circuito.fases, equipo.cosPhi)
      : equipo.valor;
  return unitaria * (equipo.cantidad && equipo.cantidad > 0 ? equipo.cantidad : 1);
}

// Combina varios equipos (con distinto cos φ cada uno) en la potencia y
// el factor de potencia EFECTIVO del circuito completo — usando potencia
// activa (P) y reactiva (Q), no un promedio simple de cos φ, que sería
// físicamente incorrecto.
//
// P_total = Σ P_i
// Q_total = Σ P_i · tan(φ_i)
// cos φ_efectivo = P_total / √(P_total² + Q_total²)
export function combinarCargas(equipos: Equipo[], circuito: Circuito): CargaCombinada {
  let potenciaTotal = 0;
  let reactivaTotal = 0;

  for (const e of equipos) {
    const p = potenciaDeEquipo(e, circuito);
    const cosPhi = Math.min(Math.max(e.cosPhi ?? 1, 0.01), 1);
    const phi = Math.acos(cosPhi);
    potenciaTotal += p;
    reactivaTotal += p * Math.tan(phi);
  }

  const aparente = Math.sqrt(potenciaTotal ** 2 + reactivaTotal ** 2);
  const cosPhiEfectivo = aparente > 0 ? potenciaTotal / aparente : 1;

  return { potenciaTotal, reactivaTotal, cosPhiEfectivo };
}

// NEC 310.15(E)(1)(3) (texto confirmado por el usuario, edición 2026):
// "A 4-wire, 3-phase wye circuit where the major portion of the load
// consists of nonlinear loads" — el neutro cuenta como conductor
// portador de corriente. "Major portion" es más de la mitad de la
// carga por POTENCIA REAL, no "si hay algún equipo no lineal
// presente" — por eso se suma potenciaDeEquipo() de cada lado, igual
// criterio que combinarCargas(), en vez de contar equipos a secas.
// `cargaNoLineal` se marca a mano por equipo (FormularioEquipo.tsx) —
// nunca se infiere del nombre/tipo (ver discusión 2026-12-06: la
// detección automática queda para una versión futura, con
// confirmación del instalador).
export function mayoriaCargaNoLineal(equipos: Equipo[], circuito: Circuito): boolean {
  let total = 0;
  let noLineal = 0;
  for (const e of equipos) {
    const p = potenciaDeEquipo(e, circuito);
    total += p;
    if (e.cargaNoLineal) noLineal += p;
  }
  return total > 0 && noLineal > total / 2;
}
