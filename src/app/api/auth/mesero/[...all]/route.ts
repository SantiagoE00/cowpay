// Esta función prepara los controladores web que Next.js puede llamar.
import { toNextJsHandler } from "better-auth/next-js";
import { authMesero } from "../../../../../server/auth/mesero";

// Esta ruta recibe las llamadas de Better Auth bajo /api/auth/mesero y las pasa al servidor de autenticacion.
// El segmento [...all] entrega a Better Auth las subrutas de acceso y sesión de mesero.
// Por ejemplo, POST /api/auth/mesero/sign-in/email recibe los datos del login.
// toNextJsHandler conecta esa petición con la configuración de Better Auth de este cargo.
// { GET, POST } toma dos funciones del resultado. POST recibe datos como las
// credenciales de acceso y GET sirve para operaciones de lectura o regresar de un enlace.
export const { GET, POST } = toNextJsHandler(authMesero);
