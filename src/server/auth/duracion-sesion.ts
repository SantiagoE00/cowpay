// Better Auth recibe expiresIn en segundos. Las fechas de JavaScript usan milisegundos.
// Multiplica dos horas por 60 minutos y por 60 segundos.
const dosHoras = 2 * 60 * 60;

// La actividad del usuario no extiende las dos horas de la sesión.
export const duracionSesionCowPay = {
  // Esta opción fija la duración de la sesión en segundos.
  expiresIn: dosHoras,
  // Evita que cada visita al panel mueva la fecha de vencimiento.
  disableSessionRefresh: true,
} as const;

// Better Auth usa un día si la cookie es de sesión. El límite del servidor aplica en los dos modos.
export async function limitarVencimientoSesion(sesion: { createdAt: Date; expiresAt: Date }) {
  // Math.min conserva la fecha más cercana entre el vencimiento calculado y creación + dos horas.
  return {
    // Better Auth lee data para sustituir el vencimiento antes de guardar la sesión.
    data: {
      // getTime convierte las fechas a números para compararlas. Multiplicar por 1000 convierte segundos a milisegundos.
      expiresAt: new Date(Math.min(sesion.expiresAt.getTime(), sesion.createdAt.getTime() + dosHoras * 1000)),
    },
  };
}

export const vencimientoAlCrearSesion = {
  // before indica que la función se ejecuta antes de crear la fila de sesión.
  create: { before: limitarVencimientoSesion },
};
