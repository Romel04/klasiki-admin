"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { useUsers, useUpdateUser, useDeleteUser } from "@/lib/hooks/use-users";
import { useSessionUser } from "@/lib/hooks/use-session-user";
import { USER_ROLES, type DashboardUser, type UserRole } from "@/types/user";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { TableSkeleton } from "@/components/ui/table-skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { HugeiconsIcon } from "@hugeicons/react";
import { PlusSignIcon, Delete02Icon, Search01Icon } from "@hugeicons/core-free-icons";

type RoleFilter = "all" | UserRole;

const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

const joined = (iso: string) => {
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString("en", { day: "numeric", month: "short", year: "numeric" });
};

export default function UsersPage() {
  const { data: users, isPending, error } = useUsers();
  const me = useSessionUser();
  const updateUser = useUpdateUser();
  const deleteUser = useDeleteUser();
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("all");
  const [deleteTarget, setDeleteTarget] = useState<DashboardUser | null>(null);

  if (isPending)
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="h-7 w-24 animate-pulse rounded-md bg-muted/70" />
          <div className="h-9 w-24 animate-pulse rounded-md bg-muted/70" />
        </div>
        <TableSkeleton columns={["w-44", "w-24", "w-20", "w-12", "w-12"]} rows={5} />
      </div>
    );
  if (error) return <p className="text-sm text-destructive">Failed to load users.</p>;

  const all = users ?? [];
  const activeCount = all.filter((u) => u.isActive).length;
  const q = search.trim().toLowerCase();
  const shown = all.filter(
    (u) =>
      (roleFilter === "all" || u.role === roleFilter) &&
      `${u.name} ${u.email}`.toLowerCase().includes(q),
  );

  function handleRoleChange(user: DashboardUser, role: UserRole) {
    if (role === user.role) return;
    updateUser.mutate(
      { id: user.id, data: { role } },
      {
        onSuccess: () => toast.success(`${user.name}'s role changed to ${role}.`),
        onError: () => toast.error("Failed to update role."),
      },
    );
  }

  function handleActiveToggle(user: DashboardUser, isActive: boolean) {
    updateUser.mutate(
      { id: user.id, data: { isActive } },
      {
        onSuccess: () => toast.success(`${user.name} ${isActive ? "activated" : "deactivated"}.`),
        onError: () => toast.error("Failed to update status."),
      },
    );
  }

  function handleConfirmDelete() {
    if (!deleteTarget) return;
    deleteUser.mutate(deleteTarget.id, {
      onSuccess: () => {
        toast.success("User deleted.");
        setDeleteTarget(null);
      },
      onError: () => toast.error("Failed to delete user."),
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Users</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {all.length} {all.length === 1 ? "user" : "users"} · {activeCount} active
          </p>
        </div>
        <Link href="/users/new">
          <Button size="sm">
            <HugeiconsIcon icon={PlusSignIcon} size={16} />
            Add User
          </Button>
        </Link>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-56">
          <HugeiconsIcon
            icon={Search01Icon}
            size={15}
            className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name or email"
            aria-label="Search users"
            className="h-9 bg-card pl-8"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(["all", ...USER_ROLES] as const).map((role) => (
            <button
              key={role}
              type="button"
              aria-pressed={roleFilter === role}
              onClick={() => setRoleFilter(role)}
              className={`h-8 rounded-full border px-3 text-xs font-medium capitalize outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/40 ${
                roleFilter === role
                  ? "border-primary/40 bg-primary/15 text-primary"
                  : "border-border bg-card text-muted-foreground hover:bg-muted"
              }`}
            >
              {role} ({role === "all" ? all.length : all.filter((u) => u.role === role).length})
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>User</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Joined</TableHead>
              <TableHead>Active</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {shown.map((user) => {
              // Your own account is locked here so you can't lock yourself out.
              const isMe = me?.email?.toLowerCase() === user.email.toLowerCase();
              return (
                <TableRow key={user.id}>
                  <TableCell>
                    <div className={`flex items-center gap-3 ${user.isActive ? "" : "opacity-60"}`}>
                      <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-semibold text-primary">
                        {initials(user.name)}
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5 font-medium">
                          {user.name}
                          {isMe && (
                            <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] text-muted-foreground">
                              You
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-muted-foreground">{user.email}</div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Select
                      value={user.role}
                      disabled={isMe || updateUser.isPending}
                      onValueChange={(val) => handleRoleChange(user, val as UserRole)}
                    >
                      <SelectTrigger className="h-8 w-[110px] text-xs capitalize">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {USER_ROLES.map((r) => (
                          <SelectItem key={r} value={r} className="text-xs capitalize">
                            {r}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{joined(user.createdAt)}</TableCell>
                  <TableCell>
                    <Switch
                      checked={user.isActive}
                      disabled={isMe || updateUser.isPending}
                      onCheckedChange={(checked) => handleActiveToggle(user, checked)}
                      aria-label={`${user.name} active`}
                    />
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="outline"
                      size="icon-sm"
                      disabled={isMe}
                      onClick={() => setDeleteTarget(user)}
                      title="Delete user"
                    >
                      <HugeiconsIcon icon={Delete02Icon} size={15} className="text-destructive" />
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
            {shown.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} className="py-10 text-center text-sm text-muted-foreground">
                  No users found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {deleteTarget?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes their dashboard access. This can&apos;t be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteUser.isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deleteUser.isPending}
              onClick={handleConfirmDelete}
            >
              {deleteUser.isPending ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}