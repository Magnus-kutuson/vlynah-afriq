"use client";

import { useRouter } from "next/navigation";
import { useOptimistic, useTransition } from "react";
import { setProductPublished } from "@/app/actions/admin";

/** A switch that shows or hides a product in the shop. */
export function PublishToggle({ productId, name, published }: { productId: string; name: string; published: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [on, setOn] = useOptimistic(published);

  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={`Show ${name} in the shop`}
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          setOn(!on);
          const res = await setProductPublished(productId, !on);
          if (!res.ok) alert(res.error);
          router.refresh();
        })
      }
      className="flex cursor-pointer items-center gap-2 text-sm disabled:cursor-wait"
    >
      <span className={`relative h-6 w-11 rounded-full border transition-colors ${on ? "border-gold bg-gold" : "border-[#3a3320] bg-background"}`}>
        <span className={`absolute top-0.5 size-[18px] rounded-full transition-all ${on ? "left-[22px] bg-background" : "left-0.5 bg-[#6f6853]"}`} />
      </span>
      <span className={on ? "text-foreground" : "text-[#9a927c]"}>{on ? "Shown" : "Hidden"}</span>
    </button>
  );
}
