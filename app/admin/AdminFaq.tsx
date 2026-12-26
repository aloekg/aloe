"use client";

import { useState } from "react";
import { PencilIcon, PlusIcon, Trash2Icon } from "lucide-react";
import Button from "@/components/Button";
import { FAQ_LIMITS, type FaqInput } from "@/lib/assistant";
import { deleteFaq, saveFaq } from "./actions";
import { Field, adminInputCls as inp } from "./admin-ui";
import AdminDrawer from "./AdminDrawer";

type Entry = Required<FaqInput>;

export default function AdminFaq({ entries: initial }: { entries: Entry[] }) {
  const [entries, setEntries] = useState(initial);
  const [editing, setEditing] = useState<FaqInput | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  function open(entry: FaqInput) {
    setEditing(entry);
    setError("");
  }

  function set<K extends keyof FaqInput>(key: K, value: FaqInput[K]) {
    setEditing((prev) => (prev ? { ...prev, [key]: value } : prev));
  }

  async function save() {
    if (!editing) return;
    setSaving(true);
    setError("");
    const result = await saveFaq(editing);
    setSaving(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    const saved = { ...editing, id: result.id, question: editing.question.trim(), answer: editing.answer.trim() };
    setEntries((prev) => (editing.id ? prev.map((e) => (e.id === editing.id ? saved : e)) : [...prev, saved]));
    setEditing(null);
  }

  async function handleDelete(id: number) {
    if (!confirm("Удалить вопрос?")) return;
    const result = await deleteFaq(id);
    if (!result.ok) {
      alert(result.error);
      return;
    }
    setEntries((prev) => prev.filter((e) => e.id !== id));
  }

  return (
    <>
      <div className="mb-5 flex items-center justify-between gap-3">
        <p className="text-sm text-gray-500">
          Помощник на сайте отвечает покупателям по этим ответам. Без ответа: {entries.filter((e) => !e.answer).length}{" "}
          из {entries.length}
        </p>
        <Button
          variant="primary"
          onClick={() => open({ question: "", answer: "", active: true })}
          className="flex shrink-0 items-center gap-1.5"
        >
          <PlusIcon className="size-4" />
          Добавить
        </Button>
      </div>

      <ul className="space-y-2">
        {entries.map((entry) => (
          <li key={entry.id} className="flex items-start gap-2 rounded-lg border border-gray-200 px-3 py-2">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">
                {entry.question}
                {!entry.active && <span className="ml-2 text-xs font-normal text-gray-500">выключен</span>}
              </p>
              {entry.answer ? (
                <p className="text-sm whitespace-pre-wrap text-gray-600">{entry.answer}</p>
              ) : (
                <p className="text-sm text-amber-700">Нет ответа, помощник этот вопрос не использует</p>
              )}
            </div>
            <Button variant="icon" size="sm" onClick={() => open(entry)} aria-label="Редактировать">
              <PencilIcon className="size-4" />
            </Button>
            <Button
              variant="icon"
              iconColor="danger"
              size="sm"
              onClick={() => handleDelete(entry.id)}
              aria-label="Удалить"
            >
              <Trash2Icon className="size-4" />
            </Button>
          </li>
        ))}
      </ul>

      {editing && (
        <AdminDrawer
          title={editing.id ? "Редактировать вопрос" : "Новый вопрос"}
          onClose={() => setEditing(null)}
          saving={saving}
          onSave={save}
          error={error}
        >
          <Field label="Вопрос покупателя *">
            {(id) => (
              <input
                id={id}
                value={editing.question}
                maxLength={FAQ_LIMITS.question}
                onChange={(e) => set("question", e.target.value)}
                className={inp}
                placeholder="Есть ли самовывоз?"
              />
            )}
          </Field>
          <Field label="Ответ">
            {(id) => (
              <textarea
                id={id}
                value={editing.answer}
                maxLength={FAQ_LIMITS.answer}
                onChange={(e) => set("answer", e.target.value)}
                rows={6}
                className={inp}
              />
            )}
          </Field>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={editing.active} onChange={(e) => set("active", e.target.checked)} />
            Помощник использует этот ответ
          </label>
        </AdminDrawer>
      )}
    </>
  );
}
