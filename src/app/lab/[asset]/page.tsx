import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AssetLab } from "@/modules/lab";
import { assetIds, isAssetId } from "@/modules/assets";

export const metadata: Metadata = { title: "Asset lab", robots: { index: false } };

export function generateStaticParams() {
  return assetIds.map((asset) => ({ asset }));
}

/** Dev-only playground for inspecting one 3D asset at a time. */
export default function AssetLabPage({ params }: PageProps<"/lab/[asset]">) {
  return (
    <Suspense fallback={null}>
      <LabRoute params={params} />
    </Suspense>
  );
}

async function LabRoute({ params }: Pick<PageProps<"/lab/[asset]">, "params">) {
  const { asset } = await params;
  if (process.env.NODE_ENV === "production" || !isAssetId(asset)) notFound();
  return <AssetLab assetId={asset} />;
}
