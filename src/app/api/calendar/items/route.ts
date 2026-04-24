import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { BACKEND_BASE_URL, SESSION_COOKIE } from "@/lib/env";

async function forwardCalendarItemsRequest(request: Request, method: "GET" | "POST") {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;

  if (!token) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(`${BACKEND_BASE_URL}/api/v2/calendar/items`);
  const sourceUrl = new URL(request.url);

  sourceUrl.searchParams.forEach((value, key) => {
    url.searchParams.set(key, value);
  });

  const body = method === "POST" ? await request.text() : undefined;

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

export async function GET(request: Request) {
  return forwardCalendarItemsRequest(request, "GET");
}

export async function POST(request: Request) {
  return forwardCalendarItemsRequest(request, "POST");
}
