import MainContainer from "@/components/MainContainer";
import MobileHeader from "@/components/MobileHeader";
import { pageMetadata } from "@/lib/seo";
import ShoppingList from "./ShoppingList";

export const metadata = pageMetadata({
  title: "Корзина по списку покупок",
  description: "Напишите список покупок или пришлите его фото, и мы подберем товары в интернет-магазине Aloe.kg.",
  path: "/shopping-list",
});

export default function ShoppingListPage() {
  return (
    <>
      <MobileHeader title="Список покупок" withBackButton />
      <MainContainer className="max-w-xl">
        <h1 className="hidden md:block text-2xl font-bold mb-2">Корзина по списку покупок</h1>
        <p className="text-sm text-gray-500 mb-4">
          Напишите или вставьте список, можно фото, в том числе от руки. Подберем товары, а вы проверите их перед
          добавлением в корзину. Список разбирает сервис ИИ, поэтому не пишите в нем имя и телефон.
        </p>
        <ShoppingList />
      </MainContainer>
    </>
  );
}
