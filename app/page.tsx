import Storefront from "@/app/storefront";
import { getProducts } from "@/src/lib/shop-data";

export default async function Home() {
  const products = await getProducts();

  return <Storefront products={products} />;
}
