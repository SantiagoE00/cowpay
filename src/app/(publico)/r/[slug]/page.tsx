// Ruta de la ficha pública. Pasa a la pantalla el slug, el identificador legible del restaurante en la URL.
import { RestaurantePage } from "../../../../features/publico/pages/RestaurantePage";

// [slug] es una parte variable de la dirección. En /r/arepique, su valor sería arepique.
type PageProps = {
  params: Promise<{ slug: string }>;
};

export default async function Page({ params }: PageProps) {
  // Next.js resuelve [slug] desde la URL. RestaurantePage usa ese valor para mostrar qué ficha se abrió.
  const { slug } = await params;
  // Pasa ese texto a la vista pública. La página actual no hace una consulta a la base de datos.
  return <RestaurantePage slug={slug} />;
}
