// Color real (hex) por nombre de conductor — diagrama MULTIFILAR
// (BACKLOG.md item 20). El NOMBRE ("Negro", "Marrón (L1)", ...) es el
// dato verificado contra normativa (ver Normativa.coloresConductor en
// modules/normativa/{nec,iec/es}.ts); este mapa es SOLO para poder
// pintarlo en un canvas (Plano, Diagrama multifilar), nunca agrega ni
// cambia ningún dato normativo. Centralizado acá (no duplicado por
// archivo, a diferencia de BotonPill/TituloSeccion) porque sí importa
// que ambos canvas pinten el MISMO nombre con el MISMO hex — es una
// tabla de datos, no solo un widget visual repetido. Un nombre no
// mapeado (normativa futura con un color no listado acá) cae en
// `colorPorDefecto` que pasa quien llama (nunca se inventa un hex).
import type { ColorConductor } from "../../modules/normativa/tipos.ts";

const HEX_POR_NOMBRE_COLOR: Record<string, string> = {
  Negro: "#2b2b2b",
  "Negro (L2)": "#2b2b2b",
  Rojo: "#e2493d",
  Azul: "#2d7fd6",
  Blanco: "#f2f2ec",
  Verde: "#2e9e4f",
  "Verde con franja amarilla": "#2e9e4f",
  "Desnudo (sin aislamiento)": "#b5a642",
  "Marrón (L1)": "#6b4423",
  "Gris (L3)": "#8a8a8a",
};

export function hexDeColorConductor(c: ColorConductor, colorPorDefecto: string): string {
  return HEX_POR_NOMBRE_COLOR[c.color] ?? colorPorDefecto;
}
