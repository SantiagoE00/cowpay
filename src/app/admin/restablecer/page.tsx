import { RestablecerPage } from "../../../features/admin/pages/RecuperarPage";

// El token llega en la URL. no-referrer evita que esa URL se envíe al seguir un enlace.
export const metadata = {
  // Estas opciones piden a los buscadores excluir la pantalla de recuperación y sus enlaces.
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

// Next.js entrega `searchParams` como promesa. Se admite el tipo arreglo para detectar parámetros repetidos.
type PageProps = {
  // `string[]` significa varios textos. Puede aparecer si se repite un parámetro con el mismo nombre.
  searchParams: Promise<{ token?: string | string[]; error?: string | string[] }>;
};

export default async function Page({ searchParams }: PageProps) {
  // Solo se pasa al formulario un token único cuando el servidor de autenticación no indicó un error.
  // `await` espera a Next.js y `{ token, error }` extrae los dos valores de la dirección.
  const { token, error } = await searchParams;
  // Con `undefined`, `RestablecerPage` ofrece solicitar otro enlace y oculta el formulario de contraseña.
  // En `condición ? valor : otro`, se usa el primer valor si la condición se cumple. Aquí solo se entrega un token de texto cuando no hay error.
  return <RestablecerPage token={!error && typeof token === "string" ? token : undefined} />;
}
