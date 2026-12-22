"use client";

import { Component, Suspense, type ReactNode } from "react";

/**
 * Error boundary + Suspense for your character: nothing is drawn while the model
 * downloads, and a missing or broken model doesn't take the whole room down.
 */
export class AvatarSlot extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.warn("[avatar] Could not load public/models/avatar.vrm", error);
  }

  render() {
    if (this.state.failed) return null;
    return <Suspense fallback={null}>{this.props.children}</Suspense>;
  }
}
