"use client";

import { useRef, useState } from "react";
import type { ProductDraft } from "@/lib/product-draft";
import type { ProductInput } from "./actions";
import { Field, adminInputCls as inp } from "./admin-ui";
import AdminDrawer from "./AdminDrawer";
import AiFillButton from "./AiFillButton";
import DescriptionImageButton from "./DescriptionImageButton";
import ImageDropzone from "./ImageDropzone";
import VariantOptionsFields from "./VariantOptionsFields";

const LABELS = [
  { value: "", label: "Нет" },
  { value: "new", label: "Новинка" },
  { value: "sale", label: "Акция" },
];

type Props = {
  editing: ProductInput;
  brands: { id: number; name: string }[];
  categories: { id: number; name: string; depth: number; selectable: boolean }[];
  saving: boolean;
  uploading: boolean;
  error: string;
  onClose: () => void;
  onChange: <K extends keyof ProductInput>(key: K, value: ProductInput[K]) => void;
  onFileSelect: (file: File) => void;
  onSave: () => void;
  /** Saves, then opens the variants drawer. Set for a product that already exists. */
  onVariants?: () => void;
  /** Set for a product that is in a variant group. */
  onLeaveVariants?: () => void;
};

export default function ProductEditDrawer({
  editing,
  brands,
  categories,
  saving,
  uploading,
  error,
  onClose,
  onChange,
  onFileSelect,
  onSave,
  onVariants,
  onLeaveVariants,
}: Props) {
  const descriptionRef = useRef<HTMLTextAreaElement>(null);
  // The characteristics keep their own rows, so a draft remounts them.
  const [drafted, setDrafted] = useState(0);

  // What the admin has typed stays; only the description is offered anew.
  function applyDraft(draft: ProductDraft) {
    if (draft.description && (!editing.description || confirm("Заменить описание новым?"))) {
      onChange("description", draft.description);
    }
    if (!editing.name && draft.name) onChange("name", draft.name);
    if (!editing.brand_id && draft.brand_id) onChange("brand_id", draft.brand_id);
    if (!editing.search_keywords && draft.search_keywords) onChange("search_keywords", draft.search_keywords);
    const category = categories.find((c) => c.selectable && c.id === draft.category_id);
    if (category && !categories.some((c) => c.selectable && c.id === editing.category_id)) {
      onChange("category_id", category.id);
      onChange("category", category.name);
    }
    if (!editing.variant_options && draft.variant_options) {
      onChange("variant_options", draft.variant_options);
      setDrafted((n) => n + 1);
    }
  }

  // The textarea is controlled: restore the caret after React renders, or it jumps to the end.
  function insertIntoDescription(snippet: string) {
    const el = descriptionRef.current;
    const current = editing.description ?? "";

    if (!el) {
      onChange("description", current ? `${current}\n\n${snippet}` : snippet);
      return;
    }

    const start = el.selectionStart ?? current.length;
    const end = el.selectionEnd ?? start;
    onChange("description", `${current.slice(0, start)}${snippet}${current.slice(end)}`);

    requestAnimationFrame(() => {
      el.focus();
      const caret = start + 2;
      el.setSelectionRange(caret, caret);
    });
  }

  return (
    <AdminDrawer
      title={editing.id ? "Редактировать товар" : "Добавить товар"}
      onClose={onClose}
      saving={saving}
      onSave={onSave}
      saveDisabled={uploading || !editing.name || !editing.price}
      error={error}
      wide
    >
      <ImageDropzone imageUrl={editing.image_url} uploading={uploading} onFileSelect={onFileSelect} />

      <AiFillButton name={editing.name} imageUrl={editing.image_url ?? ""} onDraft={applyDraft} />

      <Field label="Название *">
        {(id) => (
          <input
            id={id}
            value={editing.name}
            onChange={(e) => onChange("name", e.target.value)}
            className={inp}
            placeholder="Например: Масло оливковое Extra Virgin"
          />
        )}
      </Field>

      <VariantOptionsFields
        key={drafted}
        name={editing.name}
        initial={editing.variant_options}
        onChange={(options) => onChange("variant_options", options)}
      />

      {onVariants && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <button
            type="button"
            onClick={onVariants}
            disabled={saving || uploading}
            className="text-sm text-green-700 hover:underline cursor-pointer disabled:opacity-50"
          >
            {onLeaveVariants ? "Сохранить и настроить варианты →" : "Сохранить и добавить варианты →"}
          </button>
          {onLeaveVariants && (
            <button
              type="button"
              onClick={onLeaveVariants}
              disabled={saving}
              className="text-sm text-red-600 hover:underline cursor-pointer disabled:opacity-50"
            >
              Убрать из вариантов
            </button>
          )}
        </div>
      )}

      <Field label="Производитель">
        {(id) => (
          <select
            id={id}
            value={editing.brand_id ?? ""}
            onChange={(e) => onChange("brand_id", e.target.value ? Number(e.target.value) : null)}
            className={inp}
          >
            <option value="">Не указан</option>
            {brands.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        )}
      </Field>

      <div className="grid grid-cols-2 gap-4">
        <Field label="Категория *">
          {(id) => (
            <select
              id={id}
              value={categories.some((c) => c.selectable && c.id === editing.category_id) ? editing.category_id : ""}
              onChange={(e) => {
                const cat = categories.find((c) => c.selectable && String(c.id) === e.target.value);
                if (cat) {
                  onChange("category_id", cat.id);
                  onChange("category", cat.name);
                }
              }}
              className={inp}
            >
              <option value="" disabled>
                Выберите
              </option>
              {categories.map((c) => (
                <option key={c.id} value={c.id} disabled={!c.selectable}>
                  {"--".repeat(c.depth) + c.name}
                </option>
              ))}
            </select>
          )}
        </Field>

        <Field label="Метка">
          {(id) => (
            <select
              id={id}
              value={editing.label ?? ""}
              onChange={(e) => onChange("label", (e.target.value as ProductInput["label"]) || null)}
              className={inp}
            >
              {LABELS.map((l) => (
                <option key={l.value} value={l.value}>
                  {l.label}
                </option>
              ))}
            </select>
          )}
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Field label="Цена *">
          {(id) => (
            <input
              id={id}
              type="number"
              value={editing.price || ""}
              onChange={(e) => onChange("price", Number(e.target.value))}
              className={inp}
              placeholder="0"
              min={0}
            />
          )}
        </Field>
        <Field label="Старая цена">
          {(id) => (
            <input
              id={id}
              type="number"
              value={editing.old_price ?? ""}
              onChange={(e) => onChange("old_price", e.target.value ? Number(e.target.value) : null)}
              className={inp}
              placeholder="0"
              min={0}
            />
          )}
        </Field>
      </div>

      <Field label="Описание (Markdown)" action={<DescriptionImageButton onInsert={insertIntoDescription} />}>
        {(id) => (
          <textarea
            id={id}
            ref={descriptionRef}
            value={editing.description ?? ""}
            onChange={(e) => onChange("description", e.target.value || null)}
            className={`${inp} min-h-35 resize-y font-mono text-xs`}
            placeholder={"## Заголовок\n\nОписание товара..."}
          />
        )}
      </Field>

      <Field label="Ключевые слова для поиска">
        {(id) => (
          <textarea
            id={id}
            value={editing.search_keywords ?? ""}
            maxLength={1000}
            onChange={(e) => onChange("search_keywords", e.target.value || null)}
            className={`${inp} min-h-20 resize-y text-xs`}
            placeholder="Через запятую, как товар называют покупатели: фейри, от жира"
          />
        )}
      </Field>

      <Field label="SEO текст (keywords / title / description)">
        {(id) => (
          <textarea
            id={id}
            value={editing.seo_text ?? ""}
            onChange={(e) => onChange("seo_text", e.target.value || null)}
            className={`${inp} min-h-24 resize-y text-xs`}
            placeholder="Текст для мета-тегов keywords, title и description"
          />
        )}
      </Field>

      <label className="flex items-center gap-2 cursor-pointer select-none">
        <input
          type="checkbox"
          checked={editing.published ?? true}
          onChange={(e) => onChange("published", e.target.checked)}
          className="w-4 h-4 accent-green-600"
        />
        <span className="text-sm font-medium text-gray-700">Опубликован</span>
      </label>
    </AdminDrawer>
  );
}
