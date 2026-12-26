import { requireAdmin } from "@/lib/auth";
import { getFaq } from "@/services/faq.service";
import AdminFaq from "../AdminFaq";

export default async function FaqPage() {
  const { db } = await requireAdmin();
  return <AdminFaq entries={await getFaq(db)} />;
}
