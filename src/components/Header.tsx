import { colores, fuentes } from "../styles/colores.ts";
import { SimboloDiagrama } from "./simbolosDiagrama.tsx";
import MenuOpciones, { type PropsCuenta } from "./MenuOpciones.tsx";

interface HeaderProps extends PropsCuenta {
  umbralDesbalanceFasesPct: number;
  setUmbralDesbalanceFasesPct: (valor: number | string) => void;
}

// Marca en el header (usuario, 2026-12-14: "quiero que se combine con
// el tema en uso... y que no se vea como recuadro pegado sino que se
// mezcle naturalmente con la UI") — antes era el ícono PNG de la app
// (icon-512.png: fondo navy fijo + 3 letras en naranja/amarillo/teal,
// SIEMPRE esos colores, sin importar el tema claro/musgo activo — por
// eso se veía como una pegatina ajena). Ahora son 3 símbolos REALES del
// propio catálogo de diagramas (SimboloDiagrama, los mismos .svg que ya
// usan Diagrama unifilar/Plano — nunca arte nuevo ni inventado), sin
// ningún fondo propio, coloreados con `colores.copper` — el MISMO
// acento que ya usan los botones primarios y la pestaña activa en
// ambos temas, así que cambia de tono junto con el resto de la UI al
// alternar tema. Los 3 símbolos elegidos son justo los 3 bloques del
// modelo de DEC: tablero, circuito (protección) y equipo (carga).
function Marca() {
  const tamano = 30;
  const paso = 32;
  return (
    <svg width={paso * 2 + tamano} height={tamano} viewBox={`0 0 ${paso * 2 + tamano} ${tamano}`} style={{ flexShrink: 0 }} aria-hidden="true">
      <SimboloDiagrama tipo="tablero_electrico" x={0} y={0} size={tamano} color={colores.copper} />
      <SimboloDiagrama tipo="interruptor_termomagnetico" x={paso} y={0} size={tamano} color={colores.copper} />
      <SimboloDiagrama tipo="motor" x={paso * 2} y={0} size={tamano} color={colores.copper} />
    </svg>
  );
}

// Compactado (usuario, 2026-12-14: "mucho espacio libre que no me
// gusta... quiero ver todo completo a pantalla sin tener que moverte
// abajo") — antes eran 3 líneas de texto (título + 2 párrafos
// descriptivos) en su propia franja con borde propio, separada de
// BarraProyecto por otro borde más. Ahora es UNA fila: la marca (antes
// solo texto "DEC", nunca había logo en pantalla) + título + la única
// línea que de verdad importa mantener (el aviso de "orientativo", por
// seguridad — el resto de la explicación ya vive en el menú "Ayuda").
// El menú ⋮ pasa de position:absolute a formar parte del mismo flex
// row, para no depender de un contenedor con altura fija.
export default function Header({ umbralDesbalanceFasesPct, setUmbralDesbalanceFasesPct, ...propsCuenta }: HeaderProps) {
  return (
    <div style={{ padding: "14px 24px 10px 24px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <Marca />
        <div style={{ flex: 1, minWidth: 0 }}>
          <h1
            style={{
              fontFamily: fuentes.condensada,
              fontWeight: 700,
              fontSize: 22,
              letterSpacing: "0.02em",
              margin: 0,
              color: colores.textMain,
            }}
          >
            DEC
          </h1>
          <p style={{ color: colores.warn, fontSize: 11.5, margin: "2px 0 0 0" }}>
            ⚠ Resultados orientativos — verificar antes de instalar.
          </p>
        </div>
        <MenuOpciones
          umbralDesbalanceFasesPct={umbralDesbalanceFasesPct}
          setUmbralDesbalanceFasesPct={setUmbralDesbalanceFasesPct}
          {...propsCuenta}
        />
      </div>
    </div>
  );
}
