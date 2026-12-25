import ProductModal from "@/components/ProductModal";

// The shell lives here, not in page/loading/error: wrapping those would remount it and replay the open animation.
// Above [id] for the same reason: picking another variant changes the id inside the same sheet.
export default function ProductModalLayout({ children }: { children: React.ReactNode }) {
  return <ProductModal>{children}</ProductModal>;
}
