// Este adaptador recibe una petición de Next.js y la pasa al manejador de Better Auth.
// Esta función prepara los controladores web que Next.js puede llamar.
import { toNextJsHandler } from "better-auth/next-js";
// Importa la configuración de modelos, sesión y proveedores de server/auth/comensal.ts.
import { authComensal } from "../../../../../server/auth/comensal";

// [...all] recibe cualquier subruta de /api/auth/comensal, por ejemplo sign-in/email.
// Next.js llama a POST cuando llega el formulario. Better Auth decide qué
// operación corresponde y devuelve la respuesta HTTP, incluida la cookie al entrar.
// GET y POST son nombres que Next.js reconoce para atender esos dos tipos de petición.
// El regreso de Google llega por GET. Las solicitudes de inicio de sesión enviadas por auth-client llegan por POST.
// { GET, POST } toma dos funciones del resultado. POST recibe datos como las
// credenciales de acceso y GET sirve para operaciones de lectura o regresar de un enlace.
export const { GET, POST } = toNextJsHandler(authComensal);
