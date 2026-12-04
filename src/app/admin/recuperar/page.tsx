import { RecuperarPage } from "../../../features/admin/pages/RecuperarPage";

// Next.js añade estas instrucciones a la página para pedir a los buscadores que no la incluyan ni sigan sus enlaces.
export const metadata = { robots: { index: false, follow: false } };

// La pantalla pública inicia la solicitud del enlace de recuperación para cuentas de administrador.
export default function Page() {
  // `RecuperarPage` envía el correo a Better Auth desde el navegador y prepara el retorno a /admin/restablecer.
  return <RecuperarPage />;
}
