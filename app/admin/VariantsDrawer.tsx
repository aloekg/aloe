"use client";

import { useEffect, useState } from "react";
import { Plus, X } from "lucide-react";
import Image from "next/image";
import Button from "@/components/Button";
import Currency from "@/components/Currency";
import {
  attributesOf,
  guessValue,
  MAX_VARIANT_ATTRIBUTES,
  MAX_VARIANT_VALUE,
  VARIANT_ATTRIBUTES,
  type VariantAttribute,
} from "@/lib/variants";
import { getVariantDraft, saveVariantGroup, type VariantDraft, type VariantDraftMember } from "./actions";
import { adminInputCls as inp } from "./admin-ui";
import AdminDrawer from "./AdminDrawer";

type Props = { ids: number[]; onClose: () => void; onSaved: () => void };

export default function VariantsDrawer({ ids, onClose, onSaved }: Props) {
  const [members, setMembers] = useState<VariantDraftMember[] | null>(null);
  const [suggestions, setSuggestions] = useState<VariantDraft["suggestions"]>({});
  const [attributes, setAttributes] = useState<VariantAttribute[]>([]);
  const [removed, setRemoved] = useState<number[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // The selection is fixed for as long as the drawer is open.
  const [requested] = useState(ids);

  useEffect(() => {
    let cancelled = false;
    getVariantDraft(requested).then((result) => {
      if (cancelled) return;
      if (!result.ok) return setError(result.error);
      setMembers(result.draft.members);
      setSuggestions(result.draft.suggestions);
      setAttributes(attributesOf(result.draft.members));
    });
    return () => {
      cancelled = true;
    };
  }, [requested]);

  function setValue(id: number, attribute: VariantAttribute, value: string) {
    setMembers((prev) => prev!.map((m) => (m.id === id ? { ...m, options: { ...m.options, [attribute]: value } } : m)));
  }

  /** Puts `next` in place of `prev` (or adds it), filling empty values from the names. */
  function chooseAttribute(next: VariantAttribute, prev?: VariantAttribute) {
    setAttributes((list) => (prev ? list.map((a) => (a === prev ? next : a)) : [...list, next]));
    setMembers((list) =>
      list!.map((m) => {
        const options = { ...m.options };
        const carried = prev ? options[prev] : undefined;
        if (prev) delete options[prev];
        options[next] = options[next] || carried || guessValue(next, m.name);
        return { ...m, options };
      }),
    );
  }

  function dropAttribute(attribute: VariantAttribute) {
    setAttributes((list) => list.filter((a) => a !== attribute));
    setMembers((list) =>
      list!.map((m) => {
        const options = { ...m.options };
        delete options[attribute];
        return { ...m, options };
      }),
    );
  }

  function dropMember(id: number) {
    setMembers((list) => list!.filter((m) => m.id !== id));
    setRemoved((list) => [...list, id]);
  }

  async function save() {
    if (!members) return;
    setSaving(true);
    setError("");
    const result = await saveVariantGroup(
      members.map((m) => ({ id: m.id, options: m.options })),
      removed,
    );
    setSaving(false);
    if (!result.ok) return setError(result.error);
    onSaved();
  }

  const free = VARIANT_ATTRIBUTES.filter((a) => !attributes.includes(a));
  const dissolving = members != null && members.length < 2;

  return (
    <AdminDrawer
      title="Варианты товара"
      onClose={onClose}
      saving={saving}
      onSave={save}
      saveDisabled={!members || (dissolving && removed.length === 0)}
      saveLabel={dissolving ? "Разъединить" : "Сохранить"}
      error={error}
      wide
    >
      {!members ? (
        !error && <p className="text-sm text-gray-500">Загрузка...</p>
      ) : (
        <>
          <div className="space-y-2">
            <p className="text-xs font-medium text-gray-600">Чем различаются</p>
            {attributes.map((attribute) => (
              <div key={attribute} className="flex items-center gap-2">
                <select
                  value={attribute}
                  onChange={(e) => chooseAttribute(e.target.value as VariantAttribute, attribute)}
                  aria-label="Характеристика"
                  className={inp}
                >
                  {[attribute, ...free].map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
                <Button
                  type="button"
                  onClick={() => dropAttribute(attribute)}
                  aria-label={`Убрать «${attribute}»`}
                  className="shrink-0 text-gray-500 hover:text-red-600"
                >
                  <X className="w-4 h-4" />
                </Button>
                <datalist id={`variant-${attribute}`}>
                  {[
                    ...new Set([
                      ...(suggestions[attribute] ?? []),
                      ...members.flatMap((m) => m.options[attribute] || []),
                    ]),
                  ].map((value) => (
                    <option key={value} value={value} />
                  ))}
                </datalist>
              </div>
            ))}
            {attributes.length < MAX_VARIANT_ATTRIBUTES && (
              <Button
                type="button"
                onClick={() => chooseAttribute(free[0])}
                className="inline-flex items-center gap-1 rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-50"
              >
                <Plus className="w-3.5 h-3.5" /> Добавить
              </Button>
            )}
          </div>

          <ul className="space-y-2">
            {members.map((m) => (
              <li key={m.id} className="rounded-lg border border-gray-200 p-2 space-y-2">
                <div className="flex items-center gap-2">
                  <span className="relative w-12 h-12 shrink-0 bg-gray-100 rounded overflow-hidden">
                    <Image src={m.image_url} alt="" fill sizes="48px" className="object-contain p-1" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm line-clamp-2">{m.name}</span>
                    <span className="block text-xs text-gray-500">
                      {m.price} <Currency />
                      {!m.published && " · скрыт"}
                    </span>
                  </span>
                  <Button
                    type="button"
                    onClick={() => dropMember(m.id)}
                    aria-label="Убрать из группы"
                    className="shrink-0 text-gray-500 hover:text-red-600"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
                {attributes.map((attribute) => (
                  <label key={attribute} className="flex items-center gap-2 text-xs text-gray-600">
                    <span className="w-20 shrink-0">{attribute}</span>
                    <input
                      value={m.options[attribute] ?? ""}
                      maxLength={MAX_VARIANT_VALUE}
                      list={`variant-${attribute}`}
                      onChange={(e) => setValue(m.id, attribute, e.target.value)}
                      className={inp}
                    />
                  </label>
                ))}
              </li>
            ))}
          </ul>
        </>
      )}
    </AdminDrawer>
  );
}
