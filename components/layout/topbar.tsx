"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Notification01Icon,
  Logout03Icon,
  Menu01Icon,
  ArrowDown01Icon,
} from "@hugeicons/core-free-icons";
import { clearAuth } from "@/lib/auth/token-store";
import { useSessionUser } from "@/lib/hooks/use-session-user";
import { useSidebar } from "./sidebar-context";
import { GlobalSearch } from "./global-search";

function initialsOf(name?: string) {
  if (!name) return "K";
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase() || "K";
}

export function Topbar() {
  const router = useRouter();
  const { toggle } = useSidebar();
  const user = useSessionUser();
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  function handleLogout() {
    clearAuth();
    router.push("/login");
  }

  return (
    <header className="h-14 border-b border-border flex items-center justify-between px-4 md:px-6 bg-card">
      {/* Left side: hamburger + global search */}
      <div className="flex items-center gap-3">
        <button
          id="topbar-sidebar-toggle"
          aria-label="Toggle sidebar"
          onClick={toggle}
          className="p-1.5 rounded-md text-muted-foreground hover:bg-foreground hover:text-background transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <HugeiconsIcon icon={Menu01Icon} size={20} strokeWidth={1.5} />
        </button>
      </div>
      <GlobalSearch />

      {/* Right side: notifications + user */}
      <div className="flex items-center gap-3">
        <HugeiconsIcon
          icon={Notification01Icon}
          size={18}
          strokeWidth={1.5}
          className="text-muted-foreground"
        />

        {/* User chip + dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            id="topbar-user-menu-btn"
            aria-label="User menu"
            aria-expanded={open}
            onClick={() => setOpen((prev) => !prev)}
            className="flex items-center gap-2.5 rounded-full border border-transparent py-1 pl-1 pr-2 transition-colors hover:border-border hover:bg-muted/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary md:pr-3"
          >
            <span className="flex size-8 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
              {initialsOf(user?.name)}
            </span>
            {user && (
              <span className="hidden text-left leading-tight md:block">
                <span className="block max-w-32 truncate text-xs font-medium">{user.name}</span>
                <span className="block text-[10px] capitalize text-muted-foreground">{user.role}</span>
              </span>
            )}
            <HugeiconsIcon
              icon={ArrowDown01Icon}
              size={14}
              strokeWidth={1.8}
              className={`hidden text-muted-foreground transition-transform md:block ${open ? "rotate-180" : ""}`}
            />
          </button>

          {open && (
            <div className="absolute right-0 mt-2 w-56 rounded-xl border border-border bg-card shadow-lg overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-150">
              {user && (
                <div className="border-b border-border px-4 py-3">
                  <div className="truncate text-sm font-medium">{user.name}</div>
                  <div className="truncate text-xs text-muted-foreground">{user.email}</div>
                </div>
              )}
              <button
                id="topbar-logout-btn"
                onClick={handleLogout}
                className="group w-full flex items-center gap-2.5 px-4 py-3 text-sm text-foreground hover:text-background hover:bg-accent transition-colors"
              >
                <HugeiconsIcon
                  icon={Logout03Icon}
                  size={16}
                  strokeWidth={1.5}
                  className="text-muted-foreground group-hover:text-background transition-colors"
                />
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}