// Confirmed from Swagger: GET /districts, GET /districts/{id} and
// GET /districts/{id}/thanas are public; create/update/delete are admin-only.
export interface District {
  id: string;
  name: string;
  // Confirmed field on CreateDistrictDto/UpdateDistrictDto — shown next to
  // the district picker in the order form as an FYI, not added into the
  // frontend-computed total (the backend is the source of truth for that).
  deliveryCharge: number;
}

export interface Thana {
  id: string;
  name: string;
}