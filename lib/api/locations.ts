import type { District, Thana } from "@/types/location";
import { MOCK_DISTRICTS, MOCK_THANAS } from "./mock-data";
import { apiFetch, apiJson } from "@/lib/api/http";

const USE_MOCKS = process.env.NEXT_PUBLIC_USE_MOCKS === "true";

interface ApiDistrict {
  id: string;
  name: string;
  delivery_charge: number;
}

interface ApiThana {
  id: string;
  name: string;
}

function fromApiDistrict(d: ApiDistrict): District {
  return { id: String(d.id), name: d.name, deliveryCharge: Number(d.delivery_charge) };
}

function fromApiThana(t: ApiThana): Thana {
  return { id: String(t.id), name: t.name };
}

// GET /districts (public). Create/update/delete are admin-only.
export async function getDistricts(): Promise<District[]> {
  if (USE_MOCKS) return MOCK_DISTRICTS;

  const data = await apiJson<ApiDistrict[]>("/districts", {}, "Failed to fetch districts");
  return data.map(fromApiDistrict);
}

// Confirmed: GET /districts/{id}/thanas — public, used at checkout.
export async function getThanas(districtId: string): Promise<Thana[]> {
  if (USE_MOCKS) return MOCK_THANAS[districtId] ?? [];

  const data = await apiJson<ApiThana[]>(
    `/districts/${districtId}/thanas`,
    {},
    "Failed to fetch thanas",
  );
  return data.map(fromApiThana);
}

// --- Admin: manage districts and thanas --------------------------------------
// POST/PATCH/DELETE /districts[/{id}] and POST/PATCH/DELETE
// /districts/{id}/thanas[/{thanaId}] are all confirmed in Swagger. The mock
// data is read-only, so edits need the real backend.

function requireRealBackend() {
  if (USE_MOCKS) throw new Error("Editing locations needs the real backend (turn off NEXT_PUBLIC_USE_MOCKS).");
}

async function send(path: string, method: "POST" | "PATCH" | "DELETE", body: unknown, message: string) {
  requireRealBackend();
  const res = await apiFetch(path, {
    method,
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!res.ok) throw new Error(message);
}

export const createDistrict = (d: { name: string; deliveryCharge: number }) =>
  send("/districts", "POST", { name: d.name, delivery_charge: d.deliveryCharge }, "Failed to add district");

export const updateDistrict = (id: string, d: { name: string; deliveryCharge: number }) =>
  send(`/districts/${id}`, "PATCH", { name: d.name, delivery_charge: d.deliveryCharge }, "Failed to update district");

// Fails on the backend if orders still reference the district.
export const deleteDistrict = (id: string) =>
  send(`/districts/${id}`, "DELETE", undefined, "Failed to delete district (it may have orders)");

export const createThana = (districtId: string, name: string) =>
  send(`/districts/${districtId}/thanas`, "POST", { name }, "Failed to add thana");

export const updateThana = (districtId: string, thanaId: string, name: string) =>
  send(`/districts/${districtId}/thanas/${thanaId}`, "PATCH", { name }, "Failed to rename thana");

export const deleteThana = (districtId: string, thanaId: string) =>
  send(`/districts/${districtId}/thanas/${thanaId}`, "DELETE", undefined, "Failed to delete thana (it may have orders)");