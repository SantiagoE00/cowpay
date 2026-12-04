// El ID identifica nuestro cliente OAuth. El secreto permite al servidor autenticarse ante Google.
// select_account le pide a Google que muestre la lista de cuentas para elegir.
// El servidor lee su configuración. ?.trim() quita espacios si la variable existe.
const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
// El secreto acompaña al ID en la comunicación del servidor con Google.
const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();

// La pantalla recibe solo si Google está habilitado. El secreto se queda en el servidor.
export const proveedorGoogleComensal = clientId && clientSecret
  // Con las dos credenciales, select_account propone elegir una cuenta y false evita pedir que se incluyan permisos otorgados antes.
  ? { clientId, clientSecret, prompt: "select_account" as const, includeGrantedScopes: false }
  // Si falta una parte, comensal.ts arranca sin Google y /login recibe que el botón no está disponible.
  : undefined;
