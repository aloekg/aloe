import ProductCardSkeleton from "./ProductCardSkeleton";
import ProductGrid from "./ProductGrid";

export default function ProductGridSkeleton({ count = 12, paged }: { count?: number; paged?: boolean }) {
  return (
    <ProductGrid paged={paged}>
      {Array.from({ length: count }, (_, i) => (
        <ProductCardSkeleton key={i} />
      ))}
    </ProductGrid>
  );
}
