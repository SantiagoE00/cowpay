import { RestablecerPage } from "../../../features/superadmin/pages/RestablecerPage";

// no-referrer evita enviar la URL con el token como referencia al seguir un enlace.
export const metadata = {
  // Los valores de `robots` piden a los buscadores excluir esta pantalla y no seguir sus enlaces.
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

// Como `searchParams` también puede traer arreglos, el tipo contempla parámetros repetidos en la URL.
type PageProps = {
  // Los campos con `?` pueden faltar. Un parámetro repetido puede llegar como `string[]`, una lista de textos.
  searchParams: Promise<{
    token?: string | string[];
    error?: string | string[];
  }>;
};

export default async function Page({ searchParams }: PageProps) {
  // La pantalla recibe un único token si Better Auth volvió sin un error en la URL.
  // `await` espera que Next.js lea la URL y luego se sacan únicamente `token` y `error`.
  const { token, error } = await searchParams;

  // Se pasa `undefined` cuando falta un token utilizable, para que la vista muestre la opción de pedir otro enlace.
  // `&&` exige que no haya error y que el token sea un texto. Si alguna condición falla, `? :` elige `undefined`.
  return <RestablecerPage token={!error && typeof token === "string" ? token : undefined} />;
}
