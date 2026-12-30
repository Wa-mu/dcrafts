"use client";
import Link from "next/link";
import Form from "next/form";
import { useState } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { money } from "@/lib/basket";

const labels = {
  category: "Category",
  color: "Color",
  occasion: "Occasion",
  max: "Max price",
  sort: "Sort",
  q: "Search",
};
type Filters = Record<keyof typeof labels, string>;
const selectable = ["category", "color", "occasion"] as const;
function url(filters: Partial<Filters>) {
  const search = new URLSearchParams(
    Object.entries(filters).filter(([, value]) => value),
  );
  return search.size ? "/shop?" + search : "/shop";
}
export function ShopFilters({
  filters,
  options,
  count,
}: {
  filters: Filters;
  options: Record<(typeof selectable)[number], string[]>;
  count: number;
}) {
  const [expanded, setExpanded] = useState(false);
  const active = (Object.keys(labels) as (keyof Filters)[]).filter(
    (key) => filters[key],
  );
  const total = active.filter((key) => key !== "q").length;
  return (
    <>
      <Form
        action="/shop"
        role="search"
        className="shop-tools"
        data-expanded={expanded}
        onInvalid={() => setExpanded(true)}
      >
        <label className="search-field">
          <span className="sr-only">Search flowers</span>
          <Search size={19} aria-hidden="true" />
          <input
            type="search"
            name="q"
            placeholder="Search flowers and bouquets"
            defaultValue={filters.q}
          />
        </label>
        <Button
          type="button"
          className="filter-toggle"
          tone="secondary"
          aria-controls="criteria"
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
        >
          <SlidersHorizontal size={17} aria-hidden="true" />
          Filters{total > 0 ? " (" + total + ")" : ""}
        </Button>
        <div id="criteria">
          {selectable.map((key) => (
            <label key={key}>
              {labels[key]}
              <select name={key} defaultValue={filters[key]}>
                <option value="">All</option>
                {[...new Set([...options[key], filters[key]])]
                  .filter(Boolean)
                  .sort()
                  .map((v) => (
                    <option key={v}>{v}</option>
                  ))}
              </select>
            </label>
          ))}
          <label>
            Max price (₱)
            <input
              type="number"
              min="0"
              step=".01"
              inputMode="decimal"
              name="max"
              placeholder="Any"
              defaultValue={filters.max}
            />
          </label>
          <label>
            Sort
            <select name="sort" defaultValue={filters.sort}>
              <option value="">Featured</option>
              <option value="price">Lowest price</option>
            </select>
          </label>
        </div>
        <SubmitButton pendingLabel="Searching…" className="apply-filters">
          {expanded ? "Apply filters" : "Search"}
        </SubmitButton>
      </Form>
      <div className="filter-feedback">
        <strong role="status">
          {count} {count === 1 ? "result" : "results"}
        </strong>
        {active.map((key) => {
          const value =
            key === "max"
              ? money(Math.round(Number(filters.max) * 100))
              : key === "sort"
                ? "Lowest price"
                : filters[key];
          return (
            <Link
              key={key}
              href={url({ ...filters, [key]: "" })}
              className="chip"
              aria-label={"Remove " + labels[key] + " " + value}
            >
              {labels[key]} · {value}
              <X size={16} aria-hidden="true" />
            </Link>
          );
        })}
        {total > 0 && <Link href={url({ q: filters.q })}>Clear filters</Link>}
        {filters.q && <Link href="/shop">Reset search</Link>}
      </div>
    </>
  );
}
