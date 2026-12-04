// Página pública abierta desde el enlace de recuperación. Entrega a la pantalla el token de la URL si la solicitud llega sin error.
import { RestablecerPage } from "../../../features/comensal/pages/RestablecerPage";

// Evita que el enlace se indexe o que la URL con el token viaje como referencia al abrir otro sitio.
export const metadata = {
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

// Next.js puede entregar una cadena, varias si se repite el nombre, o ningún valor en la dirección.
type PageProps = {
  searchParams: Promise<{ token?: string | string[]; error?: string | string[] }>;
};

export default async function Page({ searchParams }: PageProps) {
  // await espera los datos de la dirección, por ejemplo el token del enlace enviado por correo.
  const parametros = await searchParams;
  // Si el retorno trae un error o repite token en la URL, RestablecerPage recibe undefined y ofrece pedir otro enlace.
  const token = !parametros.error && typeof parametros.token === "string"
    ? parametros.token
    : undefined;

  // La pantalla decide si muestra el formulario o el aviso. Better Auth comprueba el token cuando se envía la nueva contraseña.
  return <RestablecerPage token={token} />;
}
