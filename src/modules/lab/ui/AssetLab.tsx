"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { assetIds, getAsset, type AssetId } from "@/modules/assets";

const LabCanvas = dynamic(() => import("./LabCanvas"), {
  ssr: false,
  loading: () => <div className="grid h-full place-items-center text-sm text-neutral-500">Loading 3D…</div>,
});

/**
 * Development playground: inspect and play with one asset at a time,
 * without walking through the room. Only available in `npm run dev`.
 */
export function AssetLab({ assetId }: { assetId: AssetId }) {
  const asset = getAsset(assetId);
  return (
    <div className="grid h-dvh grid-cols-1 bg-[#f1eee8] text-neutral-900 md:grid-cols-[260px_1fr]">
      <aside className="border-b border-black/10 p-5 md:border-r md:border-b-0">
        <p className="text-xs font-semibold tracking-widest text-neutral-500 uppercase">Asset lab</p>
        <nav className="mt-4 flex flex-col gap-1">
          {assetIds.map((id) => (
            <Link
              key={id}
              href={`/lab/${id}`}
              className={`rounded-lg px-3 py-2 text-sm ${id === assetId ? "bg-neutral-900 text-white" : "hover:bg-black/5"}`}
            >
              {getAsset(id).name}
            </Link>
          ))}
        </nav>
        <div className="mt-6 space-y-2 text-sm text-neutral-600">
          <p className="font-medium text-neutral-900">{asset.name}</p>
          <p>{asset.description}</p>
          {asset.hint && <p className="text-neutral-500">Try it: {asset.hint.toLowerCase()}.</p>}
        </div>
        <Link href="/" className="mt-6 inline-block text-sm underline underline-offset-4">
          ← Back to the room
        </Link>
      </aside>
      <main className="h-[70dvh] md:h-dvh">
        <LabCanvas assetId={assetId} />
      </main>
    </div>
  );
}
