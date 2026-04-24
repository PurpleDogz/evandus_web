import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { APP_URL, SESSION_COOKIE } from "@/lib/env";

export async function POST() {
  (await cookies()).delete(SESSION_COOKIE);
  return NextResponse.redirect(new URL("/login", APP_URL));
}
