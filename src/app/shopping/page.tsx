import { getShoppingItems, getShoppingPurchases } from "@/lib/queries";
import ShoppingDashboard from "@/components/ShoppingDashboard";
import PageHeader from "@/components/PageHeader";

export const dynamic = "force-dynamic";

export default function ShoppingPage() {
  const items = getShoppingItems();
  const purchases = getShoppingPurchases();

  return (
    <div className="max-w-3xl">
      <PageHeader
        eyebrow="09 · Покупки"
        title="Ежемесячные покупки"
        subtitle="Продукты и хозтовары, которые нужны каждый месяц. Отметки сбрасываются с началом нового месяца."
      />
      <ShoppingDashboard initialItems={items} initialPurchases={purchases} />
    </div>
  );
}
