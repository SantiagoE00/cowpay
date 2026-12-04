// Esta función prepara los controladores web que Next.js puede llamar.
import { toNextJsHandler } from "better-auth/next-js";
import { authSuperAdmin } from "../../../../../server/auth/superadmin";

// El segmento [...all] entrega a Better Auth las subrutas de acceso y sesión de superadmin.
// Por ejemplo, POST /api/auth/superadmin/sign-in/email recibe los datos del login.
// toNextJsHandler conecta esa petición con la configuración de Better Auth de este cargo.
// { GET, POST } toma dos funciones del resultado. POST recibe datos como las
// credenciales de acceso y GET sirve para operaciones de lectura o regresar de un enlace.
export const { GET, POST } = toNextJsHandler(authSuperAdmin);
// GET -> Inicio session <- Permite conocer eso.
