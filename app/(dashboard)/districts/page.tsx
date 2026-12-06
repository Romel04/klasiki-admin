"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
  useDistricts,
  useThanas,
  useCreateDistrict,
  useUpdateDistrict,
  useDeleteDistrict,
  useCreateThana,
  useUpdateThana,
  useDeleteThana,
} from "@/lib/hooks/use-locations";
import type { District } from "@/types/location";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { HugeiconsIcon } from "@hugeicons/react";
import { PlusSignIcon, Delete02Icon, PencilEdit01Icon, Tick02Icon, Cancel01Icon } from "@hugeicons/core-free-icons";

type DeleteTarget =
  | { kind: "district"; id: string; name: string }
  | { kind: "thana"; id: string; name: string };

const errMsg = (e: unknown, fallback: string) => (e instanceof Error ? e.message : fallback);

export default function LocationsPage() {
  const { data: districts, isPending, error } = useDistricts();
  const [selectedId, setSelectedId] = useState<string>("");
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);

  const deleteDistrict = useDeleteDistrict();
  const deleteThana = useDeleteThana(selectedId);

  const selected = districts?.find((d) => d.id === selectedId);

  function confirmDelete() {
    if (!deleteTarget) return;
    const done = {
      onSuccess: () => {
        toast.error(`"${deleteTarget.name}" deleted`);
        if (deleteTarget.kind === "district" && deleteTarget.id === selectedId) setSelectedId("");
        setDeleteTarget(null);
      },
      onError: (e: unknown) => {
        toast.error(errMsg(e, "Failed to delete"));
        setDeleteTarget(null);
      },
    };
    if (deleteTarget.kind === "district") deleteDistrict.mutate(deleteTarget.id, done);
    else deleteThana.mutate(deleteTarget.id, done);
  }

  if (isPending) return <p className="text-sm text-muted-foreground">Loading locations…</p>;
  if (error) return <p className="text-sm text-destructive">Failed to load locations.</p>;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg font-semibold">Locations</h1>
        <p className="text-xs text-muted-foreground">
          Districts, their delivery charge, and the thanas customers can pick at checkout. The storefront and
          the order form both read from here.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <DistrictsPanel
          districts={districts ?? []}
          selectedId={selectedId}
          onSelect={setSelectedId}
          onDelete={(d) => setDeleteTarget({ kind: "district", id: d.id, name: d.name })}
        />
        <ThanasPanel
          key={selectedId}
          district={selected}
          onDelete={(t) => setDeleteTarget({ kind: "thana", ...t })}
        />
      </div>

      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogMedia className="bg-destructive/10 text-destructive">
              <HugeiconsIcon icon={Delete02Icon} size={16} strokeWidth={2} />
            </AlertDialogMedia>
            <AlertDialogTitle>Delete {deleteTarget?.kind === "district" ? "District" : "Thana"}</AlertDialogTitle>
            <AlertDialogDescription>
              Delete &quot;{deleteTarget?.name}&quot;?
              {deleteTarget?.kind === "district" && " Its thanas will go with it."} This can fail if existing
              orders use it.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deleteDistrict.isPending || deleteThana.isPending}
              onClick={confirmDelete}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function DistrictsPanel({
  districts,
  selectedId,
  onSelect,
  onDelete,
}: {
  districts: District[];
  selectedId: string;
  onSelect: (id: string) => void;
  onDelete: (d: District) => void;
}) {
  const create = useCreateDistrict();
  const update = useUpdateDistrict();
  const [name, setName] = useState("");
  const [charge, setCharge] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editCharge, setEditCharge] = useState("");

  const parseCharge = (v: string) => (v.trim() === "" ? 0 : Number(v));
  const validCharge = (v: string) => v.trim() === "" || (Number.isFinite(Number(v)) && Number(v) >= 0);

  function add() {
    if (!name.trim() || !validCharge(charge)) return toast.error("Enter a name and a valid delivery charge.");
    create.mutate(
      { name: name.trim(), deliveryCharge: parseCharge(charge) },
      {
        onSuccess: () => {
          toast.success(`District "${name.trim()}" added`);
          setName("");
          setCharge("");
        },
        onError: (e) => toast.error(errMsg(e, "Failed to add district")),
      },
    );
  }

  function save(id: string) {
    if (!editName.trim() || !validCharge(editCharge)) return toast.error("Enter a name and a valid delivery charge.");
    update.mutate(
      { id, name: editName.trim(), deliveryCharge: parseCharge(editCharge) },
      {
        onSuccess: () => {
          toast.success("District updated");
          setEditingId(null);
        },
        onError: (e) => toast.error(errMsg(e, "Failed to update district")),
      },
    );
  }

  return (
    <div className="bg-card border border-border rounded-md">
      <div className="border-b border-border p-3 space-y-2">
        <div className="text-sm font-medium">Districts ({districts.length})</div>
        <div className="flex gap-2">
          <Input placeholder="District name" value={name} onChange={(e) => setName(e.target.value)} className="w-auto" />
          <Input
            placeholder="Delivery ৳"
            inputMode="numeric"
            value={charge}
            onChange={(e) => setCharge(e.target.value.replace(/[^0-9.]/g, ""))}
            className="w-auto"
          />
          <Button size="lg" disabled={create.isPending} onClick={add}>
            <HugeiconsIcon icon={PlusSignIcon} size={14} />
            Add
          </Button>
        </div>
      </div>

      {districts.length === 0 ? (
        <p className="p-4 text-sm text-muted-foreground">No districts yet. Add the first one above.</p>
      ) : (
        <ul className="max-h-[28rem] divide-y divide-border overflow-y-auto">
          {districts.map((d) =>
            editingId === d.id ? (
              <li key={d.id} className="flex items-center gap-2 p-2">
                <Input value={editName} onChange={(e) => setEditName(e.target.value)} />
                <Input
                  inputMode="numeric"
                  value={editCharge}
                  onChange={(e) => setEditCharge(e.target.value.replace(/[^0-9.]/g, ""))}
                  className="w-auto"
                />
                <Button size="icon" variant="ghost" title="Save" disabled={update.isPending} onClick={() => save(d.id)}>
                  <HugeiconsIcon icon={Tick02Icon} size={16} />
                </Button>
                <Button size="icon" variant="ghost" title="Cancel" onClick={() => setEditingId(null)}>
                  <HugeiconsIcon icon={Cancel01Icon} size={16} />
                </Button>
              </li>
            ) : (
              <li
                key={d.id}
                className={`flex items-center gap-2 p-2 pl-3 ${d.id === selectedId ? "bg-muted/50" : ""}`}
              >
                <button
                  type="button"
                  onClick={() => onSelect(d.id)}
                  className="flex flex-1 items-center justify-between text-left text-sm"
                >
                  <span className={d.id === selectedId ? "font-semibold" : "font-medium"}>{d.name}</span>
                  <span className="text-xs text-muted-foreground">৳{d.deliveryCharge.toLocaleString()}</span>
                </button>
                <Button
                  size="icon"
                  variant="ghost"
                  title="Edit"
                  onClick={() => {
                    setEditingId(d.id);
                    setEditName(d.name);
                    setEditCharge(String(d.deliveryCharge));
                  }}
                >
                  <HugeiconsIcon icon={PencilEdit01Icon} size={16} />
                </Button>
                <Button size="icon" variant="ghost" title="Delete" onClick={() => onDelete(d)}>
                  <HugeiconsIcon icon={Delete02Icon} size={16} className="text-destructive" />
                </Button>
              </li>
            ),
          )}
        </ul>
      )}
    </div>
  );
}

function ThanasPanel({
  district,
  onDelete,
}: {
  district: District | undefined;
  onDelete: (t: { id: string; name: string }) => void;
}) {
  const districtId = district?.id ?? "";
  const { data: thanas, isPending } = useThanas(districtId);
  const create = useCreateThana(districtId);
  const update = useUpdateThana(districtId);
  const [name, setName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");

  if (!district) {
    return (
      <div className="flex items-center justify-center rounded-md border border-dashed border-border p-8 text-sm text-muted-foreground">
        Select a district to manage its thanas.
      </div>
    );
  }

  function add() {
    if (!name.trim()) return;
    create.mutate(name.trim(), {
      onSuccess: () => {
        toast.success(`Thana "${name.trim()}" added`);
        setName("");
      },
      onError: (e) => toast.error(errMsg(e, "Failed to add thana")),
    });
  }

  function save(id: string) {
    if (!editName.trim()) return;
    update.mutate(
      { id, name: editName.trim() },
      {
        onSuccess: () => setEditingId(null),
        onError: (e) => toast.error(errMsg(e, "Failed to rename thana")),
      },
    );
  }

  return (
    <div className="bg-card border border-border rounded-md">
      <div className="border-b border-border p-3 space-y-2">
        <div className="text-sm font-medium">
          Thanas in {district.name} {thanas && <span className="text-muted-foreground">({thanas.length})</span>}
        </div>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            add();
          }}
        >
          <Input placeholder="Thana name" value={name} onChange={(e) => setName(e.target.value)} />
          <Button size="lg" type="submit" disabled={create.isPending || !name.trim()}>
            <HugeiconsIcon icon={PlusSignIcon} size={14} />
            Add
          </Button>
        </form>
      </div>

      {isPending ? (
        <p className="p-4 text-sm text-muted-foreground">Loading…</p>
      ) : !thanas || thanas.length === 0 ? (
        <p className="p-4 text-sm text-muted-foreground">No thanas yet. Orders can still be placed for this district without one.</p>
      ) : (
        <ul className="max-h-[28rem] divide-y divide-border overflow-y-auto">
          {thanas.map((t) =>
            editingId === t.id ? (
              <li key={t.id} className="flex items-center gap-2 p-2">
                <Input value={editName} onChange={(e) => setEditName(e.target.value)} />
                <Button size="icon" variant="ghost" title="Save" disabled={update.isPending} onClick={() => save(t.id)}>
                  <HugeiconsIcon icon={Tick02Icon} size={16} />
                </Button>
                <Button size="icon" variant="ghost" title="Cancel" onClick={() => setEditingId(null)}>
                  <HugeiconsIcon icon={Cancel01Icon} size={16} />
                </Button>
              </li>
            ) : (
              <li key={t.id} className="flex items-center gap-2 p-2 pl-3">
                <span className="flex-1 text-sm">{t.name}</span>
                <Button
                  size="icon"
                  variant="ghost"
                  title="Rename"
                  onClick={() => {
                    setEditingId(t.id);
                    setEditName(t.name);
                  }}
                >
                  <HugeiconsIcon icon={PencilEdit01Icon} size={16} />
                </Button>
                <Button size="icon" variant="ghost" title="Delete" onClick={() => onDelete({ id: t.id, name: t.name })}>
                  <HugeiconsIcon icon={Delete02Icon} size={16} className="text-destructive" />
                </Button>
              </li>
            ),
          )}
        </ul>
      )}
    </div>
  );
}