// `import type` trae una descripción que TypeScript usa al revisar el archivo y se elimina antes de ejecutar la página.
import type { ReactNode } from "react";
import { AdminShell } from "../../../features/admin/components/AdminShell";
import { requerirSesionAdmin } from "../../../server/auth/admin";

// `index: false` y `follow: false` piden a los buscadores que no incluyan este panel ni sigan sus enlaces.
export const metadata = { robots: { index: false, follow: false } };

// El grupo (panel) aplica la sesión y la estructura común solo a las pantallas privadas.
// `async` permite esperar la comprobación de acceso antes de devolver la página del panel.
export default async function Layout({ children }: { children: ReactNode }) {
  // `requerirSesionAdmin` valida la sesión en el servidor antes de que el panel renderice los componentes.
  // Si no hay acceso, `requerirSesionAdmin` redirige. Si lo hay, el layout continúa con el contenido.
  await requerirSesionAdmin();
  // `children` es la ruta actual. `AdminShell` la coloca debajo de la barra de identidad y junto al menú.
  return <AdminShell>{children}</AdminShell>;
}
