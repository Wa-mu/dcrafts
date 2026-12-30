import type { ComponentProps, ReactNode } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

const instagramHandle = "__dcrafts";

export function InstagramLink({ className }: { className?: string }) {
  return (
    <a
      className={className}
      href={`https://www.instagram.com/${instagramHandle}/`}
      target="_blank"
      rel="noopener noreferrer"
    >
      Instagram (@{instagramHandle})
    </a>
  );
}

export function ActionLink({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  return (
    <Link className="button primary" href={href}>
      {children}
      <ArrowRight size={18} aria-hidden="true" />
    </Link>
  );
}

export function Button({
  type = "submit",
  className = "",
  tone = "primary",
  ...props
}: ComponentProps<"button"> & {
  tone?: "primary" | "secondary" | "danger" | "quiet";
}) {
  return (
    <button
      type={type}
      className={["button", tone, className].join(" ")}
      {...props}
    />
  );
}

export function Field({
  label,
  id,
  ...input
}: ComponentProps<"input"> & { label: string; id: string }) {
  return (
    <label htmlFor={id}>
      {label}
      <input id={id} {...input} />
    </label>
  );
}

export function Panel({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="panel">
      <h1>{title}</h1>
      {children}
    </section>
  );
}
