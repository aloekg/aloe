import { Heart } from "lucide-react";
import Link from "next/link";
import Container from "../Container";
import DeliveryModal from "../DeliveryModal";
import { HeaderSnow } from "../Holiday";
import AuthButton from "./AuthButton";
import CartIcon from "./CartIcon";
import HeaderSearchInput from "./HeaderSearchInput";
import Logo from "./Logo";

// logoOnly renders the logo alone: `hidden` would still mount the search, cart and AuthButton.
// It also scrolls away: on the phone's home page the search below it is what stays pinned.
export default function Header({ className, logoOnly = false }: { className?: string; logoOnly?: boolean }) {
  return (
    <header
      className={`${className ?? "hidden md:block"} ${
        // The phone variant matches MobileHeader, the header every other page shows there: 72px, gradient.
        logoOnly
          ? "relative h-18 rounded-2xl bg-linear-to-t from-white to-green-100"
          : "h-16 bg-green-50 sticky top-0 z-50"
      }`}
    >
      <HeaderSnow />
      <Container className="h-full flex items-center gap-2 md:gap-4">
        <Logo className="md:w-40 lg:w-56" withIcon />

        {!logoOnly && (
          <>
            <HeaderSearchInput className="hidden md:flex" />

            <div className="hidden md:flex items-center gap-2 text-gray-600">
              <DeliveryModal />
              <Link
                href="/favorites"
                prefetch={false}
                className="p-2 text-gray-500 hover:text-red-500 transition-colors"
                title="Избранное"
              >
                <Heart className="size-5" />
              </Link>
              <CartIcon />
              <AuthButton />
            </div>
          </>
        )}
      </Container>
    </header>
  );
}
