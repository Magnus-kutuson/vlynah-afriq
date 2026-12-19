"use client";

import { useActionState, useState, useTransition } from "react";
import { deleteDeliveryMethod, saveDeliveryMethod, type AdminResult } from "@/app/actions/admin";
import { formatAmount } from "@/lib/money";
import { AdminField, AdminInput, amountToInput, ResultMessage, SaveButton } from "@/components/admin-ui";

type Option = { id: string; name: string; note: string; fee: number; isActive: boolean };

export function DeliveryOptions({ options }: { options: Option[] }) {
  const [adding, setAdding] = useState(false);

  return (
    <section aria-labelledby="delivery-heading" className="flex flex-col gap-5 border border-line bg-panel p-6">
      <div className="flex flex-col gap-1">
        <h2 id="delivery-heading" className="text-xl font-semibold">
          Delivery options
        </h2>
        <p className="text-sm text-muted">Shoppers pick one at checkout. Turned-off options are hidden from them.</p>
      </div>

      {options.length === 0 && !adding && <p className="text-[#e8a598]">No delivery options yet. Add at least one so shoppers can order.</p>}

      <ul className="flex flex-col gap-3">
        {options.map((o) => (
          <li key={o.id}>
            <OptionRow option={o} />
          </li>
        ))}
      </ul>

      {adding ? (
        <OptionEditor option={null} onDone={() => setAdding(false)} />
      ) : (
        <button
          type="button"
          onClick={() => setAdding(true)}
          className="h-12 w-fit cursor-pointer border border-gold px-6 font-semibold text-gold hover:bg-gold hover:text-background"
        >
          + Add delivery option
        </button>
      )}
    </section>
  );
}

function OptionRow({ option }: { option: Option }) {
  const [editing, setEditing] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (editing) return <OptionEditor option={option} onDone={() => setEditing(false)} />;

  function remove() {
    if (!window.confirm(`Remove “${option.name}”? Past orders keep their delivery details.`)) return;
    setError(null);
    startTransition(async () => {
      const r = await deleteDeliveryMethod(option.id);
      if (!r.ok) setError(r.error);
    });
  }

  return (
    <div className={`flex flex-wrap items-center gap-4 border border-[#3a3320] px-4 py-3 ${pending ? "opacity-50" : ""}`}>
      <div className="flex min-w-0 flex-[1_1_200px] flex-col">
        <span className="font-semibold">
          {option.name}
          {!option.isActive && <span className="ml-2 text-xs font-normal tracking-[0.08em] text-[#9a927c]">OFF</span>}
        </span>
        {option.note && <span className="text-sm text-muted">{option.note}</span>}
        {error && <span className="text-sm text-[#e8a598]">{error}</span>}
      </div>
      <span className="font-semibold text-gold">{formatAmount(option.fee)}</span>
      <div className="flex gap-1">
        <button type="button" onClick={() => setEditing(true)} className="h-11 cursor-pointer px-3 text-sm text-foreground hover:text-gold">
          Edit
        </button>
        <button type="button" onClick={remove} disabled={pending} className="h-11 cursor-pointer px-3 text-sm text-[#9a927c] hover:text-[#e8a598]">
          Remove
        </button>
      </div>
    </div>
  );
}

function OptionEditor({ option, onDone }: { option: Option | null; onDone: () => void }) {
  const [v, setV] = useState({
    name: option?.name ?? "",
    note: option?.note ?? "",
    fee: amountToInput(option?.fee ?? null),
    isActive: option?.isActive ?? true,
  });
  const [result, formAction, pending] = useActionState(async (prev: AdminResult | null, formData: FormData) => {
    const r = await saveDeliveryMethod(option?.id ?? null, prev, formData);
    if (r.ok) onDone();
    return r;
  }, null);

  return (
    <form action={formAction} className="flex flex-col gap-4 border border-gold/60 bg-[#14110a] p-4">
      <div className="flex flex-wrap gap-4">
        <AdminField label="Name">
          <AdminInput name="name" value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} placeholder="e.g. Standard delivery" maxLength={80} required />
        </AdminField>
        <AdminField label="Fee (GH₵)" hint="0 for free.">
          <AdminInput name="fee" value={v.fee} onChange={(e) => setV({ ...v, fee: e.target.value })} inputMode="decimal" placeholder="e.g. 40" maxLength={12} />
        </AdminField>
      </div>
      <div className="flex flex-wrap gap-4">
        <AdminField label="Note for shoppers (optional)">
          <AdminInput name="note" value={v.note} onChange={(e) => setV({ ...v, note: e.target.value })} placeholder="e.g. Within Accra, 1–2 working days" maxLength={200} />
        </AdminField>
      </div>
      <label className="flex min-h-11 cursor-pointer items-center gap-3 text-[15px]">
        <input type="checkbox" name="isActive" checked={v.isActive} onChange={(e) => setV({ ...v, isActive: e.target.checked })} className="size-5 accent-gold" />
        Show this option at checkout
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <SaveButton pending={pending}>{option ? "Save option" : "Add option"}</SaveButton>
        <button type="button" onClick={onDone} className="h-12 cursor-pointer px-4 text-sm text-muted hover:text-gold">
          Cancel
        </button>
        <ResultMessage result={result && !result.ok ? result : null} />
      </div>
    </form>
  );
}
