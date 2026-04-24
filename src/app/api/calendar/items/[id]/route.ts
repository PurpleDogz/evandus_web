import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { BACKEND_BASE_URL, SESSION_COOKIE } from "@/lib/env";

async function forwardCalendarItemRequest(
  request: Request,
  id: string,
  method: "GET" | "PATCH" | "DELETE",
) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;

  if (!token) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(`${BACKEND_BASE_URL}/api/v2/calendar/items/${id}`);
  const sourceUrl = new URL(request.url);

  sourceUrl.searchParams.forEach((value, key) => {
    url.searchParams.set(key, value);
  });

  const body = method === "PATCH" ? await request.text() : undefined;

  const response = await fetch(url, {
    method,
    headers: {
      Accept: "application/json",
      ...(body ? { "Content-Type": "application/json" } : {}),
      Cookie: `access_EVANDER=${token}`,
    },
    body,
  });

  const payload = await response.text();

  return new NextResponse(payload || null, {
    status: response.status,
    headers: {
      "Content-Type": response.headers.get("Content-Type") ?? "application/json",
    },
  });
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  return forwardCalendarItemRequest(request, id, "GET");
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  return forwardCalendarItemRequest(request, id, "PATCH");
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  return forwardCalendarItemRequest(request, id, "DELETE");
}
