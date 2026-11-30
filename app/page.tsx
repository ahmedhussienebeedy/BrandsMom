
import { Suspense } from "react";
import Storefront from "@/app/storefront";
import { getProducts } from "@/src/lib/shop-data";

async function ProductsContent() {
  const products = await getProducts();
  return <Storefront products={products} />;
}

export default function Home() {
  return (
    <Suspense fallback={<div>Loading products...</div>}>
      <ProductsContent />
    </Suspense>
  );
}
