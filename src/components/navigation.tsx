"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Flower2, House, Scissors, ShoppingBag, UserRound } from "lucide-react";
import { useBasket } from "./use-basket";
const items = [
  { href: "/", label: "Home", icon: House },
  { href: "/shop", label: "Shop", icon: Flower2 },
  { href: "/custom-bouquet", label: "Custom", icon: Scissors },
  { href: "/cart", label: "Cart", icon: ShoppingBag },
  { href: "/account", label: "Account", icon: UserRound },
];
export function Navigation() {
  const path = usePathname();
  const { items: basket } = useBasket();
  const count = basket.reduce((sum, x) => sum + x.line.quantity, 0);
  return (
    <nav className="main-nav" aria-label="Main navigation">
      {items.map(({ href, label, icon: Icon }) => {
        const active =
          path === href ||
          path.startsWith(href + "/") ||
          (href === "/account" &&
            ["/login", "/favorites", "/admin"].includes(path)) ||
          (href === "/cart" && path === "/checkout");
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
          >
            <span className="nav-icon">
              <Icon size={20} aria-hidden="true" />
              {href === "/cart" && count > 0 && (
                <span className="cart-count">{count > 99 ? "99+" : count}</span>
              )}
            </span>
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
