import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { BACKEND_BASE_URL, SESSION_COOKIE } from "@/lib/env";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;

  if (!token) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const url = new URL(`${BACKEND_BASE_URL}/api/v2/workouts/${id}/download`);
  const format = new URL(request.url).searchParams.get("format");

  if (format) {
    url.searchParams.set("format", format);
  }

  const response = await fetch(url, {
    headers: {
      Cookie: `access_EVANDER=${token}`,
    },
  });

  if (!response.ok) {
    return NextResponse.json({ message: "Download failed" }, { status: response.status });
  }

  return new NextResponse(response.body, {
    status: response.status,
    headers: {
      "Content-Type": response.headers.get("Content-Type") ?? "application/octet-stream",
      "Content-Disposition":
        response.headers.get("Content-Disposition") ?? `attachment; filename="workout-${id}"`,
    },
  });
}
