import { createHash, randomBytes, randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import type { CargoPersonal } from "../../features/personal/cargos";
import type { Prisma } from "../../generated/prisma/client";
import { prisma } from "../db/prisma";

// Estos son los datos de cuenta que comparten las tablas de mesero, cocina y caja.
type Cuenta = {
  id: string; name: string; email: string; activo: boolean; restauranteId: string;
  telefono: string | null; image: string | null; emailVerified: boolean; createdAt: Date;
};
// Para ubicar una cuenta hacen falta el cargo, su ID y el restaurante de la sesión.
type Identidad = Pick<Cuenta, "restauranteId"> & { cargo: CargoPersonal; id: string };
// Pick toma solo los campos permitidos. Partial deja que cada consulta use únicamente los que necesita.
type Filtro = Partial<Pick<Cuenta, "id" | "email" | "activo" | "restauranteId">>;
// El administrador puede cambiar nombre, correo y foto. El signo ? permite omitir la foto.
type DatosEditables = Pick<Cuenta, "name" | "email"> & { image?: string | null };
// Estos dos campos identifican la credencial de contraseña dentro de Better Auth.
type Credencial = { accountId: string; providerId: string };
// En un select, cada true le pide a Prisma que devuelva ese campo.
const camposCuenta = {
  id: true, name: true, email: true, activo: true, restauranteId: true,
  telefono: true, image: true, emailVerified: true, createdAt: true,
} as const;
// El listado del panel usa menos datos que las operaciones que editan una cuenta.
const camposLista = { id: true, name: true, email: true, activo: true, image: true } as const;

// Cada tabla debe ofrecer estas mismas funciones para que el resto del archivo pueda trabajar con cualquier cargo.
type CuentasDelCargo = {
  // Busca una sola coincidencia y devuelve null si no encuentra ninguna.
  findFirst(args: { where: Filtro; select: typeof camposCuenta }): Promise<Cuenta | null>;
  // Devuelve una lista con los campos mínimos del panel.
  findMany(args: { where: Filtro; select: typeof camposLista }): Promise<Pick<Cuenta, keyof typeof camposLista>[]>;
  // Actualiza las filas que cumplen el filtro. count dice cuántas encontró.
  updateMany(args: { where: Filtro; data: { activo?: boolean; updatedAt: Date } }): Promise<{ count: number }>;
  // Actualiza una cuenta y puede modificar sus sesiones y credenciales junto con ella.
  update(args: {
    where: { id: string; restauranteId: string; accounts?: { some: Credencial } };
    data: Partial<DatosEditables> & {
      emailVerified?: boolean;
      sessions?: { deleteMany: Record<string, never> };
      accounts?: { deleteMany: Record<string, never> } |
        { updateMany: { where: Credencial; data: { password: string; updatedAt: Date } } };
      updatedAt: Date;
    };
    select: { email: true };
  }): Promise<{ email: string }>;
  // Permite crear la cuenta y su credencial juntas con los datos de entrada.
  create(args: {
    data: Cuenta & { updatedAt: Date; accounts: { create: Credencial & { id: string; password: string; createdAt: Date; updatedAt: Date } } };
    select: { id: true };
  }): Promise<{ id: string }>;
  // Borra las filas que cumplen el filtro y devuelve cuántas borró.
  deleteMany(args: { where: Filtro }): Promise<{ count: number }>;
};

// Cada cargo vive en una tabla. Los tipos de arriba describen las operaciones comunes.
function cuentasDelCargo(db: Prisma.TransactionClient, cargo: CargoPersonal): CuentasDelCargo {
  // El código del cargo determina qué tabla se va a consultar.
  switch (cargo) {
    // MESERO usa el modelo mesero de Prisma.
    case "MESERO": return db.mesero;
    // COCINA usa el modelo cocina de Prisma.
    case "COCINA": return db.cocina;
    // CAJA usa el modelo cajero, aunque la sección se llame caja.
    case "CAJA": return db.cajero;
  }
}

export async function listarPersonal(restauranteId: string) {
  // as const conserva estos tres textos como valores precisos del tipo de cargo.
  const cargos = ["MESERO", "COCINA", "CAJA"] as const;
  // Consulta los tres modelos en paralelo, agrega el cargo y luego une las listas.
  const cuentas = await Promise.all(cargos.map(async (cargo) => {
    // Cada consulta busca únicamente las cuentas del restaurante indicado.
    const filas = await cuentasDelCargo(prisma, cargo).findMany({
      // where limita las filas. select limita los datos que vuelven para cada fila.
      where: { restauranteId }, select: camposLista,
    });
    // ...cuenta copia los campos de cada fila y cargo indica de qué tabla salió.
    return filas.map((cuenta) => ({ ...cuenta, cargo }));
  }));
  // flat une las tres listas. localeCompare ordena los nombres según las reglas del español.
  return cuentas.flat().sort((a, b) => a.name.localeCompare(b.name, "es"));
}

export function solicitudesDePersonal(restauranteId: string) {
  // Lee las solicitudes que verá el administrador de este restaurante.
  return prisma.solicitudClavePersonal.findMany({
    // El filtro evita mezclar solicitudes de restaurantes distintos.
    where: { restauranteId },
    // desc coloca las solicitudes más recientes al principio.
    orderBy: { solicitadaEn: "desc" },
    // Devuelve los datos de la lista sin incluir el valor usado para comprobar el enlace.
    select: { cargo: true, cuentaId: true, solicitadaEn: true, venceEn: true },
  });
}

export async function cuentaPersonalActiva(cargo: CargoPersonal, id: string) {
  // Convierte una cuenta encontrada en true y una respuesta vacía en false. Better Auth lo consulta al crear la sesión.
  return Boolean(await cuentasDelCargo(prisma, cargo).findFirst({
    // El id identifica la cuenta y activo exige que se le permita ingresar.
    where: { id, activo: true }, select: camposCuenta,
  }));
}

export async function administrarCuentaPersonal({ cargo, id, restauranteId }: Identidad, operacion: "activar" | "inactivar" | "eliminar") {
  // La transacción agrupa estas operaciones. Si una falla, se deshacen las anteriores.
  return prisma.$transaction(async (tx) => {
    // Todas las consultas de este bloque usan tx para participar en la misma transacción.
    const cuentas = cuentasDelCargo(tx, cargo);
    // Se exige el identificador de la cuenta y el del restaurante que la administra.
    const where = { id, restauranteId };
    // Marca la modificación con la hora actual del servidor.
    const updatedAt = new Date();
    // Actualiza la cuenta del restaurante antes de tocar sesiones y solicitudes en la misma transacción.
    // activo queda en true solo al activar. La fecha se guarda con el cambio.
    const cambio = await cuentas.updateMany({ where, data: { activo: operacion === "activar", updatedAt } });
    // Si ninguna cuenta coincidió, no hay sesiones ni solicitudes que modificar.
    if (!cambio.count) return false;
    // Activar solo requiere el cambio de estado, así que el trabajo termina aquí.
    if (operacion === "activar") return true;

    // Al desactivar se cierran sesiones. Eliminar quita además las credenciales.
    // Actualiza las relaciones de la misma cuenta que pasó la comprobación.
    await cuentas.update({
      // Reutiliza el filtro de cuenta y restaurante y pide solo el correo como respuesta.
      where, select: { email: true },
      data: {
        // El filtro vacío se aplica a las sesiones vinculadas a esta cuenta y las borra todas.
        updatedAt, sessions: { deleteMany: {} },
        // Los puntos suspensivos añaden la limpieza de credenciales solo al eliminar la cuenta.
        ...(operacion === "eliminar" && { accounts: { deleteMany: {} } }),
      },
    });
    // Quita las solicitudes pendientes de la cuenta desactivada o eliminada.
    await tx.solicitudClavePersonal.deleteMany({ where: { cargo, cuentaId: id, restauranteId } });
    // Una vez limpiadas las relaciones, elimina la cuenta si esa fue la operación.
    if (operacion === "eliminar") await cuentas.deleteMany({ where });
    // Confirma al código que llamó a la función que el cambio terminó.
    return true;
  });
}

function credencialesDelCargo(db: Prisma.TransactionClient, cargo: CargoPersonal): {
  findFirst(args: { where: Credencial & { userId: string }; select: { password: true } }): Promise<{ password: string | null } | null>;
} {
  // El objeto relaciona los cargos con sus tablas de credenciales. [cargo] elige una.
  return ({ MESERO: db.credencialMesero, COCINA: db.credencialCocina, CAJA: db.credencialCajero })[cargo];
}

export async function editarCuentaPersonal(
  { cargo, id, restauranteId }: Identidad,
  destino: CargoPersonal,
  datos: DatosEditables,
  clave?: string,
) {
  // La contraseña se guarda como un hash, un valor que sirve para comprobarla al volver a entrar.
  // Si llega una clave nueva, hashPassword genera el valor que se guardará para verificarla.
  const password = clave ? await hashPassword(clave) : undefined;

  // La cuenta, la credencial y las sesiones se editan juntas.
  return prisma.$transaction(async (tx) => {
    // Selecciona la tabla donde está guardada la cuenta antes de editarla.
    const cuentas = cuentasDelCargo(tx, cargo);
    // Limita la edición a la cuenta de este restaurante.
    const where = { id, restauranteId };
    // Reutiliza esta fecha al actualizar la cuenta y la credencial.
    const updatedAt = new Date();
    // La primera escritura reserva la fila para esta transacción. count en cero indica que la cuenta no estaba.
    if (!(await cuentas.updateMany({ where, data: { updatedAt } })).count) return null;
    // Lee los datos originales que se necesitan para comparar o mover la cuenta.
    const anterior = await cuentas.findFirst({ where, select: camposCuenta });
    // Detiene la edición si la cuenta ya no está disponible.
    if (!anterior) return null;
    // Estos valores identifican la entrada de contraseña de ese usuario.
    const credencial = { accountId: id, providerId: "credential" };
    // Compara el cargo de la tabla actual con el seleccionado en el formulario.
    const cambiaCargo = cargo !== destino;
    // Comprueba si el formulario trae un correo diferente al guardado.
    const cambiaCorreo = anterior.email !== datos.email;
    // Cambiar correo, cargo o clave obliga al usuario a volver a iniciar sesión.
    // Cualquiera de estos tres cambios cierra las sesiones abiertas.
    const revocar = cambiaCargo || cambiaCorreo || Boolean(password);

    // Cambiar de cargo mueve la cuenta y su credencial entre tablas en la misma transacción.
    // Si cambia el cargo, la cuenta tendrá que quedar en otra tabla.
    if (cambiaCargo) {
      // Usa la clave nueva si se proporcionó. ?? busca el valor anterior cuando no hay una nueva.
      const hash = password ?? (await credencialesDelCargo(tx, cargo).findFirst({
        // Añade el id del usuario al filtro y pide únicamente el valor guardado de la contraseña.
        where: { ...credencial, userId: id }, select: { password: true },
      }))?.password;
      // Aborta el traslado para evitar crear una cuenta que no pueda entrar.
      if (!hash) throw new Error("Cuenta de personal sin credencial");
      // Crea la cuenta en la tabla del nuevo cargo antes de quitar la anterior.
      await cuentasDelCargo(tx, destino).create({
        data: {
          // Los datos de edición sustituyen a los anteriores. La foto se mantiene si no llegó otra.
          ...anterior, ...datos, image: datos.image === undefined ? anterior.image : datos.image,
          // Marca la nueva fila con la fecha de esta edición.
          updatedAt,
          // La verificación sigue vigente solo cuando se conserva el mismo correo.
          emailVerified: !cambiaCorreo && anterior.emailVerified,
          accounts: {
            // Crea una fila de credencial con un identificador nuevo y el valor de la clave elegido.
            create: { ...credencial, id: randomUUID(), password: hash, createdAt: updatedAt, updatedAt },
          },
        },
        // De la cuenta creada solo vuelve su identificador.
        select: { id: true },
      });
      // Quita las sesiones y credenciales guardadas en el cargo anterior.
      await cuentas.update({
        // Los objetos vacíos borran todas las sesiones y credenciales relacionadas con esa cuenta.
        where, data: { updatedAt, sessions: { deleteMany: {} }, accounts: { deleteMany: {} } },
        select: { email: true },
      });
      // Retira la cuenta anterior una vez que existe en la tabla de destino.
      await cuentas.deleteMany({ where });
    } else {
      // Si el cargo sigue igual, edita directamente en la tabla actual.
      await cuentas.update({
        // Si cambia la clave, exige que exista una credencial de contraseña vinculada.
        where: { ...where, ...(password && { accounts: { some: credencial } }) },
        data: {
          // Guarda los campos recibidos y la fecha de modificación.
          ...datos, updatedAt,
          // Añade emailVerified: false solo si el correo cambió.
          ...(cambiaCorreo && { emailVerified: false }),
          // Borra las sesiones si cambió un dato que obliga a ingresar de nuevo.
          ...(revocar && { sessions: { deleteMany: {} } }),
          // Con una clave nueva, actualiza únicamente la credencial que identifica el filtro.
          ...(password && { accounts: { updateMany: { where: credencial, data: { password, updatedAt } } } }),
        },
        select: { email: true },
      });
    }

    // Quita las solicitudes que quedaron obsoletas por el cambio de cargo, correo o clave.
    if (revocar) await tx.solicitudClavePersonal.deleteMany({ where: { cargo, cuentaId: id, restauranteId } });
    // Devuelve el correo anterior y dos indicadores para que el código que pidió el cambio sepa qué pasó.
    return { email: anterior.email, claveCambiada: Boolean(password), sesionesCerradas: revocar };
  });
}

export async function solicitarClavePersonal(cargo: CargoPersonal, email: string) {
  // Agrupa la comprobación de la cuenta y el guardado de la solicitud.
  await prisma.$transaction(async (tx) => {
    // Busca la cuenta en la tabla del cargo que envió el formulario.
    const cuentas = cuentasDelCargo(tx, cargo);
    // La solicitud solo se guarda si el correo corresponde a una cuenta activa.
    const cuenta = await cuentas.findFirst({ where: { email, activo: true }, select: camposCuenta });
    // Termina sin guardar si no hay una cuenta activa con ese correo.
    if (!cuenta) return;

    // Toma los identificadores de la base para asociar la solicitud a su cuenta y restaurante.
    const { id, restauranteId } = cuenta;
    // Comprueba de nuevo que la cuenta siga activa al escribir y evita guardar una solicitud si cambió en ese momento.
    if (!(await cuentas.updateMany({ where: { id, restauranteId, activo: true }, data: { updatedAt: new Date() } })).count) return;

    // La clave compuesta cargo + cuentaId permite una solicitud pendiente por cuenta.
    await tx.solicitudClavePersonal.createMany({
      // Guarda los tres valores que permiten al administrador identificar esta solicitud.
      data: { cargo, cuentaId: id, restauranteId },
      // Si ya existe una solicitud pendiente para la combinación única, Prisma omite la repetición.
      skipDuplicates: true,
    });
  });
}

// Solo el correo lleva el token original. La base busca y compara su hash.
// SHA-256 convierte el código del enlace a un valor que se puede guardar y comparar.
const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");
// Esta expresión admite exactamente 43 caracteres de los que usa base64url.
const formatoToken = /^[A-Za-z0-9_-]{43}$/;

export async function prepararEnlacePersonal({ cargo, id, restauranteId }: Identidad) {
  // Crea 32 bytes aleatorios y los convierte a texto que se puede incluir en una URL.
  const token = randomBytes(32).toString("base64url");
  // La base guarda el valor calculado. El código original se usa en el enlace.
  const tokenHash = hashToken(token);
  // Guarda la hora del servidor como punto de partida.
  const ahora = new Date();
  // Cada minuto tiene 60 000 milisegundos. La suma da una fecha 30 minutos después.
  const venceEn = new Date(ahora.getTime() + 30 * 60_000);

  // Mantiene juntas la comprobación de la cuenta y la asignación del enlace.
  return prisma.$transaction(async (tx) => {
    // Se limita a la cuenta activa del restaurante que aprueba la solicitud.
    const where = { id, restauranteId, activo: true };
    // Usa la tabla del cargo de la cuenta que solicitó el enlace.
    const cuentas = cuentasDelCargo(tx, cargo);
    // Actualizar la fila primero evita que dos aprobaciones cambien la misma cuenta simultáneamente.
    const bloqueo = await cuentas.updateMany({ where, data: { updatedAt: ahora } });
    // Si la cuenta activa no existe, no se genera ningún enlace.
    if (!bloqueo.count) return null;
    // Se genera un enlace solo cuando no hay otro pendiente de vencer.
    // Actualiza una solicitud pendiente sin crear otra.
    const asignacion = await tx.solicitudClavePersonal.updateMany({
      // OR permite dos casos: un enlace que nunca se creó o uno cuyo vencimiento ya pasó.
      where: { cargo, cuentaId: id, restauranteId, OR: [{ venceEn: null }, { venceEn: { lte: ahora } }] },
      // Guarda el valor para comprobar el enlace y la hora hasta la que se acepta.
      data: { tokenHash, venceEn },
    });
    // Si no hay solicitud elegible, la función devuelve null.
    if (!asignacion.count) return null;
    // Lee el correo de destino de la cuenta que pasó la comprobación.
    const cuenta = await cuentas.findFirst({ where, select: camposCuenta });
    // Devuelve el código original junto al correo para que lo use el envío.
    return cuenta ? { email: cuenta.email, token } : null;
  });
}

export function retirarEnlacePersonal({ cargo, id, restauranteId }: Identidad, token: string) {
  // Si falla el envío, libera únicamente el enlace de ese intento para que el Admin pueda reintentar.
  return prisma.solicitudClavePersonal.updateMany({
    // Comprueba también que el valor corresponda al enlace cuyo envío falló.
    where: { cargo, cuentaId: id, restauranteId, tokenHash: hashToken(token) },
    // Deja la solicitud pendiente y borra solo los datos del enlace.
    data: { tokenHash: null, venceEn: null },
  });
}

export function cancelarSolicitudPersonal({ cargo, id, restauranteId }: Identidad) {
  // Borra la solicitud del cargo, la cuenta y el restaurante indicados.
  return prisma.solicitudClavePersonal.deleteMany({ where: { cargo, cuentaId: id, restauranteId } });
}

// El mismo objeto de error permite reconocer un enlace vencido o usado sin confundirlo con una falla de base de datos.
const enlaceInvalido = new Error("Enlace de personal inválido o vencido");

async function guardarClavePersonal({ cargo, id, restauranteId }: Identidad, clave: string, tokenHash?: string) {
  // Calcula el valor que se almacenará antes de abrir la transacción.
  const password = await hashPassword(clave);

  // El uso del enlace, el cambio de contraseña y el cierre de sesiones se guardan juntos.
  return prisma.$transaction(async (tx) => {
    // Abre la tabla de la cuenta que va a recibir la contraseña nueva.
    const cuentas = cuentasDelCargo(tx, cargo);
    // Cuando el cambio usa un enlace, exige además que la cuenta siga activa.
    const where = { id, restauranteId, ...(tokenHash && { activo: true }) };
    // Esta fecha sirve para comprobar el vencimiento y registrar el cambio.
    const updatedAt = new Date();
    // La escritura inicial detiene el proceso si la cuenta ya no cumple el filtro.
    if (!(await cuentas.updateMany({ where, data: { updatedAt } })).count) return null;

    // Consumir el enlace dentro de la misma transacción en la que cambia la clave.
    // Borrar la solicitud es lo que impide usar el enlace una segunda vez.
    const solicitud = await tx.solicitudClavePersonal.deleteMany({
      where: {
        cargo, cuentaId: id, restauranteId,
        // Si hay código, solo borra el enlace correspondiente cuando su vencimiento todavía es futuro.
        ...(tokenHash && { tokenHash, venceEn: { gt: updatedAt } }),
      },
    });
    // Si el enlace caducó o ya se usó, lanzar el error deshace la transacción.
    // Si se esperaba un enlace válido y no se encontró, el error cancela todos los cambios del bloque.
    if (tokenHash && !solicitud.count) throw enlaceInvalido;

    // Selecciona la credencial de contraseña de la cuenta que se está recuperando.
    const credencial = { accountId: id, providerId: "credential" };
    // Devuelve el correo de la cuenta una vez que la contraseña y las sesiones se actualizaron.
    return cuentas.update({
      // some exige que al menos una credencial de la cuenta cumpla esas condiciones.
      where: { id, restauranteId, accounts: { some: credencial } },
      data: {
        updatedAt,
        // Guarda el valor de la contraseña nueva en la credencial que coincide.
        accounts: { updateMany: { where: credencial, data: { password, updatedAt } } },
        // Cierra las sesiones existentes para que el personal vuelva a ingresar con la contraseña nueva.
        sessions: { deleteMany: {} },
      },
      // El correo será el destino del aviso que confirma el cambio.
      select: { email: true },
    });
  });
}

export async function restablecerClavePersonal(token: string, clave: string) {
  // Rechaza los enlaces cuyo código no tiene el formato esperado antes de consultar la base.
  if (!formatoToken.test(token)) return null;
  // Calcula el mismo valor que se guardó al crear el enlace.
  const tokenHash = hashToken(token);
  // Busca por hash y verifica la hora de vencimiento antes de cambiar la clave.
  // Busca la solicitud por el valor único del código.
  const solicitud = await prisma.solicitudClavePersonal.findUnique({ where: { tokenHash } });
  // El acceso opcional ?. también cubre el caso donde la solicitud no existe.
  if (!solicitud?.venceEn || solicitud.venceEn <= new Date()) return null;
  // Usa los datos guardados para saber en qué tabla y restaurante se cambia la clave.
  const { cargo, cuentaId: id, restauranteId } = solicitud;

  try {
    // Vuelve a comprobar y consumir el enlace dentro de la transacción que cambia la contraseña.
    const cuenta = await guardarClavePersonal({ cargo, id, restauranteId }, clave, tokenHash);
    // Añade el cargo al correo devuelto cuando el cambio tuvo éxito.
    return cuenta && { ...cuenta, cargo };
  } catch (error) {
    // Trata como enlace inválido un código que venció o se usó durante la operación.
    if (error === enlaceInvalido) return null;
    // Deja que la acción que llamó a esta función gestione cualquier otro error.
    throw error;
  }
}
