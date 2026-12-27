import Image from "next/image";
import { notFound } from "next/navigation";
import {
  AddToCart,
  Currency,
  FavoriteButton,
  OldPrice,
  ProductDescription,
  ProductReviews,
  ProductSpecs,
  RatingSummary,
  VariantPicker,
} from "@/components";
import { getCachedProduct, getCachedProductReviews, getCachedProductVariants } from "@/lib/cached-queries";
import { LABEL_MAP } from "@/lib/constants";
import { REVIEWS_PREVIEW } from "@/lib/reviews";
import { cartName } from "@/lib/variants";
import type { ProductRow } from "@/types";
import { withBrandName } from "@/types";

export default async function ProductModalPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const rawProduct = await getCachedProduct(Number(id));

  if (!rawProduct) notFound();

  const brandInfo = (rawProduct as unknown as { brands?: { name: string; slug: string } | null }).brands;
  const product = withBrandName([rawProduct as unknown as ProductRow])[0];
  // Only a rated product has reviews to show: skipping the rest spares a Data Cache entry each.
  const reviews = product.rating_count > 0 ? await getCachedProductReviews(product.id) : [];

  const variants = product.variant_group ? await getCachedProductVariants(product.variant_group) : [];

  const label = product.label ? LABEL_MAP[product.label as keyof typeof LABEL_MAP] : null;
  const discount =
    product.old_price && product.old_price > product.price
      ? Math.round(((product.old_price - product.price) / product.old_price) * 100)
      : null;
  const productHref = `/product/${product.id}`;
  const cartImage = product.thumbnail_url || product.image_url;

  return (
    <>
      <div className="grow content-start grid sm:grid-cols-2 gap-6 px-4 pb-4 md:px-6 md:pb-6">
        <div className="relative md:sticky md:top-0 aspect-square bg-gray-50 rounded-xl overflow-hidden">
          <Image
            src={product.image_url}
            alt={product.name}
            fill
            className="object-contain"
            sizes="(max-width: 640px) 100vw, 50vw"
          />
          {label && (
            <div className="absolute top-3 left-3">
              <span className={`${label.cls} text-xs font-semibold px-2 py-1 rounded`}>{label.text}</span>
            </div>
          )}
          {discount && (
            <div className="absolute top-3 right-12">
              <span className="bg-red-700 text-white text-xs font-semibold px-2 py-1 rounded">−{discount}%</span>
            </div>
          )}
          <FavoriteButton productId={product.id} />
        </div>

        {/* `min-w-0`: a scrolling variant row must not widen the column past the screen. */}
        <div className="flex min-w-0 flex-col">
          <a href={productHref} className="text-lg font-semibold mb-2 hover:underline w-fit">
            {product.name}
          </a>

          {brandInfo && <p className="text-sm text-gray-500 mb-2">Производитель: {brandInfo.name}</p>}

          {/* Not "reviews": the quick view can open over a product page, which already has that id. */}
          <RatingSummary
            ratingSum={product.rating_sum}
            ratingCount={product.rating_count}
            targetId="quick-view-reviews"
            className="mb-4"
          />

          <VariantPicker variants={variants} currentId={product.id} inSheet />

          <div className="hidden md:flex items-baseline gap-3 mb-6">
            <span className="text-2xl font-bold">
              {product.price} <Currency />
            </span>
            {product.old_price && <OldPrice value={product.old_price} className="text-lg text-gray-500" />}
          </div>

          <div className="mb-6 hidden sm:block">
            <AddToCart
              product={{
                id: product.id,
                name: cartName(product.name, product.variant_options),
                price: product.price,
                image_url: cartImage,
              }}
              size="lg"
            />
          </div>

          <ProductSpecs options={product.variant_options} variants={variants} currentId={product.id} />

          {product.description && <ProductDescription text={product.description} />}

          {/* scroll-mt clears the sheet's close row, which overlays the content. */}
          <ProductReviews
            reviews={reviews}
            ratingSum={product.rating_sum}
            ratingCount={product.rating_count}
            id="quick-view-reviews"
            className="mt-6 scroll-mt-14"
            limit={REVIEWS_PREVIEW}
            allHref={`/product/${product.id}/reviews`}
            hardNavigation
          />

          <a href={productHref} className="text-sm text-green-700 hover:underline mt-auto pt-4 w-fit">
            Открыть страницу товара →
          </a>
        </div>
      </div>

      {/* The sheet pads its bottom, and the text scrolled through that gap: the bar paints it. */}
      <div className="sm:hidden sticky bottom-0 z-10 bg-white border-t border-gray-200 px-4 py-3 shadow-[0_-4px_12px_rgba(0,0,0,0.08)] after:absolute after:inset-x-0 after:top-full after:h-[calc(env(safe-area-inset-bottom)+0.5rem)] after:bg-white">
        <div className="flex items-center justify-between gap-3">
          <div className="grow flex flex-col leading-tight shrink-0">
            <span className="text-lg font-bold whitespace-nowrap">
              {product.price} <Currency />
            </span>
            {product.old_price && (
              <OldPrice value={product.old_price} className="text-xs text-gray-500 whitespace-nowrap" />
            )}
          </div>
          <div className="grow">
            <AddToCart
              product={{
                id: product.id,
                name: cartName(product.name, product.variant_options),
                price: product.price,
                image_url: cartImage,
              }}
              size="lg"
            />
          </div>
        </div>
      </div>
    </>
  );
}
