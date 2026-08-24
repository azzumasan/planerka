"use client";

import { useMemo, useState, useTransition } from "react";
import { Check, Loader2, Plus, ShoppingCart, Star, Trash2 } from "lucide-react";
import {
  createShoppingItemAction,
  updateShoppingItemAction,
  archiveShoppingItemAction,
  toggleShoppingPurchaseAction,
} from "@/lib/shoppingActions";
import { SHOPPING_CATEGORIES, type ShoppingItem, type ShoppingPurchase } from "@/lib/types";

function currentMonth(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function formatTenge(n: number): string {
  return Math.round(n).toLocaleString("ru-RU") + " ₸";
}

export default function ShoppingDashboard({
  initialItems,
  initialPurchases,
}: {
  initialItems: ShoppingItem[];
  initialPurchases: ShoppingPurchase[];
}) {
  const [items, setItems] = useState(initialItems);
  const [purchases, setPurchases] = useState(initialPurchases);
  const month = useMemo(() => currentMonth(), []);

  const boughtIds = useMemo(
    () => new Set(purchases.filter((p) => p.month === month).map((p) => p.item_id)),
    [purchases, month]
  );

  const mandatoryItems = items.filter((i) => i.mandatory);
  const mandatoryTotal = mandatoryItems.reduce((sum, i) => sum + (i.price ?? 0), 0);
  const boughtTotal = items.filter((i) => boughtIds.has(i.id)).reduce((sum, i) => sum + (i.price ?? 0), 0);
  const remainingTotal = mandatoryItems
    .filter((i) => !boughtIds.has(i.id))
    .reduce((sum, i) => sum + (i.price ?? 0), 0);
  const missingPrices = items.filter((i) => i.price == null).length;

  function handleToggle(itemId: number) {
    toggleShoppingPurchaseAction(itemId, month).then((p) => {
      setPurchases((prev) => {
        const without = prev.filter((x) => !(x.item_id === itemId && x.month === month));
        return p ? [...without, p] : without;
      });
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        <StatTile label="Обязательный список" value={formatTenge(mandatoryTotal)} color="var(--violet)" />
        <StatTile label="Куплено в этом месяце" value={formatTenge(boughtTotal)} color="var(--cyan)" />
        <StatTile label="Осталось купить" value={formatTenge(remainingTotal)} color="var(--amber)" />
      </div>

      {missingPrices > 0 && (
        <p className="text-xs text-text-faint">
          У {missingPrices} {missingPrices === 1 ? "позиции" : "позиций"} не указана цена — сумма считается без них.
        </p>
      )}

      <AddItemForm onAdded={(item) => setItems((prev) => [...prev, item])} />

      {SHOPPING_CATEGORIES.map((category) => {
        const categoryItems = items.filter((i) => i.category === category);
        if (categoryItems.length === 0) return null;
        return (
          <div key={category} className="card p-5">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2">
                <ShoppingCart className="h-4 w-4 text-violet" />
                <h2 className="font-display text-sm font-semibold text-text">{category}</h2>
              </div>
              <span className="text-xs font-mono text-text-faint">
                {categoryItems.filter((i) => boughtIds.has(i.id)).length} из {categoryItems.length}
              </span>
            </div>
            <div className="flex flex-col gap-1">
              {categoryItems.map((item) => (
                <ItemRow
                  key={item.id}
                  item={item}
                  bought={boughtIds.has(item.id)}
                  onToggle={() => handleToggle(item.id)}
                  onUpdated={(updated) => setItems((prev) => prev.map((i) => (i.id === updated.id ? updated : i)))}
                  onDeleted={() => setItems((prev) => prev.filter((i) => i.id !== item.id))}
                />
              ))}
            </div>
          </div>
        );
      })}

      {items.length === 0 && (
        <div className="card p-8 text-center">
          <p className="text-sm text-text-faint">
            Список пуст. Добавь товары, которые покупаешь каждый месяц — и сразу увидишь, во сколько обходится
            обязательный набор.
          </p>
        </div>
      )}
    </div>
  );
}

function StatTile({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="card p-4 flex flex-col gap-1.5">
      <span className="text-xs text-text-muted">{label}</span>
      <span className="font-display text-xl font-semibold font-mono" style={{ color }}>
        {value}
      </span>
    </div>
  );
}

function ItemRow({
  item,
  bought,
  onToggle,
  onUpdated,
  onDeleted,
}: {
  item: ShoppingItem;
  bought: boolean;
  onToggle: () => void;
  onUpdated: (item: ShoppingItem) => void;
  onDeleted: () => void;
}) {
  const [priceInput, setPriceInput] = useState(item.price?.toString() ?? "");
  const [pending, startTransition] = useTransition();

  function savePrice() {
    const value = priceInput.trim() === "" ? null : parseFloat(priceInput);
    if (value === item.price) return;
    startTransition(async () => {
      const updated = await updateShoppingItemAction(item.id, { price: value });
      onUpdated(updated);
    });
  }

  function toggleMandatory() {
    startTransition(async () => {
      const updated = await updateShoppingItemAction(item.id, { mandatory: !item.mandatory });
      onUpdated(updated);
    });
  }

  function handleDelete() {
    startTransition(async () => {
      await archiveShoppingItemAction(item.id);
      onDeleted();
    });
  }

  return (
    <div className="flex items-center gap-2.5 py-2 border-b border-border-soft last:border-0">
      <button
        type="button"
        onClick={onToggle}
        className="flex h-5 w-5 shrink-0 items-center justify-center rounded border-2 transition-colors"
        style={{
          borderColor: bought ? "var(--cyan)" : "var(--border)",
          background: bought ? "linear-gradient(135deg, var(--violet), var(--cyan))" : "transparent",
        }}
        aria-label={bought ? "Снять отметку" : "Отметить купленным"}
      >
        {bought && <Check className="h-3 w-3 text-bg" strokeWidth={3} />}
      </button>

      <button
        type="button"
        onClick={toggleMandatory}
        disabled={pending}
        className="shrink-0"
        aria-label={item.mandatory ? "Сделать необязательным" : "Сделать обязательным"}
        title={item.mandatory ? "Обязательный" : "Необязательный"}
      >
        <Star
          className="h-3.5 w-3.5"
          style={{ color: item.mandatory ? "var(--amber)" : "var(--text-faint)" }}
          fill={item.mandatory ? "var(--amber)" : "none"}
        />
      </button>

      <span className={`text-sm flex-1 min-w-0 truncate ${bought ? "text-text-faint line-through" : "text-text"}`}>
        {item.name}
      </span>

      <input
        type="number"
        value={priceInput}
        onChange={(e) => setPriceInput(e.target.value)}
        onBlur={savePrice}
        onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
        placeholder="цена"
        className="w-24 rounded-lg border border-border bg-bg-elevated-2 px-2 py-1 text-xs text-text text-right outline-none focus:border-violet shrink-0"
      />
      <span className="text-xs text-text-faint shrink-0">₸</span>

      <button
        type="button"
        onClick={handleDelete}
        disabled={pending}
        className="text-text-faint hover:text-rose p-1 shrink-0"
        aria-label="Удалить товар"
      >
        {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
      </button>
    </div>
  );
}

function AddItemForm({ onAdded }: { onAdded: (item: ShoppingItem) => void }) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState<string>(SHOPPING_CATEGORIES[0]);
  const [price, setPrice] = useState("");
  const [mandatory, setMandatory] = useState(true);
  const [pending, startTransition] = useTransition();

  function handleAdd() {
    const trimmed = name.trim();
    if (!trimmed) return;
    startTransition(async () => {
      const item = await createShoppingItemAction({
        name: trimmed,
        category,
        mandatory,
        price: price.trim() === "" ? null : parseFloat(price),
      });
      onAdded(item);
      setName("");
      setPrice("");
    });
  }

  return (
    <div className="card p-5">
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleAdd()}
          placeholder="Название товара"
          className="flex-1 min-w-[160px] rounded-lg border border-border bg-bg-elevated-2 px-3 py-2 text-sm text-text outline-none focus:border-violet"
        />
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="rounded-lg border border-border bg-bg-elevated-2 px-2.5 py-2 text-sm text-text outline-none focus:border-violet"
        >
          {SHOPPING_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <input
          type="number"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          placeholder="цена"
          className="w-24 rounded-lg border border-border bg-bg-elevated-2 px-2.5 py-2 text-sm text-text outline-none focus:border-violet"
        />
        <button
          type="button"
          onClick={() => setMandatory((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-medium transition-colors"
          style={{ color: mandatory ? "var(--amber)" : "var(--text-muted)" }}
        >
          <Star className="h-3.5 w-3.5" fill={mandatory ? "var(--amber)" : "none"} />
          {mandatory ? "Обязательный" : "Необязательный"}
        </button>
        <button
          type="button"
          onClick={handleAdd}
          disabled={pending || !name.trim()}
          className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-violet to-cyan px-4 py-2 text-xs font-semibold text-bg disabled:opacity-50"
        >
          {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
          Добавить
        </button>
      </div>
    </div>
  );
}
