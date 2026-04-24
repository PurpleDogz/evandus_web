import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { BACKEND_BASE_URL, SESSION_COOKIE } from "@/lib/env";

export async function POST(request: Request) {
  const { username, password } = (await request.json()) as {
    username?: string;
    password?: string;
  };

  if (!username || !password) {
    return NextResponse.json({ message: "Username and password are required" }, { status: 400 });
  }

  const response = await fetch(`${BACKEND_BASE_URL}/auth/token`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({ username, password }),
    redirect: "manual",
  });

  if (!response.ok) {
    return NextResponse.json({ message: "Invalid credentials" }, { status: 401 });
  }

  const setCookie = response.headers.get("set-cookie");
  const token = setCookie?.match(/access_EVANDER=([^;]+)/)?.[1];

  if (!token) {
    return NextResponse.json({ message: "Backend session cookie was not returned" }, { status: 502 });
  }

  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: false,
    path: "/",
  });

  return NextResponse.json({ success: true });
}
