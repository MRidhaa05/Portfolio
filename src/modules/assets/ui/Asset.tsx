"use client";

import { getAsset, type AssetId } from "../registry";
import type { AssetProps } from "../model/types";

/** Renders any registered asset by id. */
export function Asset({ id, ...props }: AssetProps & { id: AssetId }) {
  const { Component } = getAsset(id);
  return <Component {...props} />;
}
