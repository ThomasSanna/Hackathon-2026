import { forwardFile } from "@/lib/api/files";
import { authHeaders } from "@/lib/session";

/** The fair's bookings as a CSV file for a spreadsheet. */
export async function GET(_: Request, { params }: RouteContext<"/api/dashboard/fairs/[id]/bookings-export">) {
  const [{ id }, headers] = await Promise.all([params, authHeaders()]);
  if (!headers) return new Response(null, { status: 401 });
  return forwardFile(`/api/v1/fairs/${encodeURIComponent(id)}/bookings/export`, headers);
}
