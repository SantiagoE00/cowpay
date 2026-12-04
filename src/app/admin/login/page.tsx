import { EntrarPage } from "../../../features/admin/pages/EntrarPage";

// `robots` pide a los buscadores que excluyan la pantalla de acceso de su índice.
export const metadata = {
  // `index` controla si se incluye la página en resultados. `follow` indica si el buscador sigue sus enlaces.
  robots: { index: false, follow: false },
};

// El inicio de sesión queda fuera de (panel) para que pueda abrirse sin una sesión previa.
export default function Page() {
  // `EntrarPage` reutiliza el formulario de credenciales y le indica que debe usar la API de Admin.
  return <EntrarPage />;
}