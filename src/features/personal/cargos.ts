// Nombres y rutas de los cargos que usan el flujo de recuperación del personal.
export const cargosPersonal = {
  // MESERO se guarda como clave y /mesero se usa para formar sus enlaces.
  MESERO: { nombre: "Mesero", ruta: "/mesero" },
  // COCINA apunta a las pantallas del personal de cocina.
  COCINA: { nombre: "Cocina", ruta: "/cocina" },
  // CAJA se guarda con ese nombre aunque en pantalla diga Cajero.
  CAJA: { nombre: "Cajero", ruta: "/caja" },
// as const conserva esos valores exactos para que TypeScript pueda usarlos como opciones.
} as const;

// El tipo se deriva del catálogo para mantener los valores válidos en un solo sitio.
// keyof toma los nombres del objeto. Aquí quedan MESERO, COCINA y CAJA.
export type CargoPersonal = keyof typeof cargosPersonal;

// Acepta únicamente claves propias del catálogo al validar un cargo recibido.
export function esCargoPersonal(valor: unknown): valor is CargoPersonal {
  // && significa «y». Primero exige texto y después comprueba que sea una clave del objeto.
  return typeof valor === "string" && Object.hasOwn(cargosPersonal, valor);
}
