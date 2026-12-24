import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

type Variant = "solid" | "ghost";

const base =
  "inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900";

const variants: Record<Variant, string> = {
  solid: "bg-neutral-900 text-white hover:bg-neutral-700",
  ghost: "bg-white/80 text-neutral-900 ring-1 ring-neutral-900/10 backdrop-blur hover:bg-white",
};

export function Button({
  variant = "ghost",
  className = "",
  ...props
}: ComponentProps<"button"> & { variant?: Variant }) {
  return <button type="button" className={`${base} ${variants[variant]} ${className}`} {...props} />;
}

export function ButtonLink({
  href,
  variant = "ghost",
  className = "",
  children,
  target,
}: {
  href: string;
  target?: string;
  variant?: Variant;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Link href={href} target={target} className={`${base} ${variants[variant]} ${className}`}>
      {children}
    </Link>
  );
}
