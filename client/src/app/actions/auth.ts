"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { type ActionState, run, str } from "@/lib/action";
import { api, SESSION_COOKIE } from "@/server/api";

async function setSession(token: string) {
  // Secure only behind an https proxy (it sends x-forwarded-proto). Browsers drop Secure cookies
  // set by a plain http origin (e.g. http://192.168.1.60:3000 on the LAN), so login never sticks.
  const proto = (await headers()).get("x-forwarded-proto")?.split(",")[0]?.trim();
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: proto === "https",
    sameSite: "lax",
    path: "/",
    maxAge: 30 * 86400,
  });
}

export async function login(_: ActionState, fd: FormData): Promise<ActionState> {
  let ok = false;
  const r = await run(async () => {
    const { token } = await api<{ token: string }>("/v1/auth/login", {
      body: { email: str(fd, "email"), password: String(fd.get("password") ?? ""), tz: str(fd, "tz") || undefined },
      token: null,
    });
    await setSession(token);
    ok = true;
  });
  if (ok) redirect(str(fd, "next").startsWith("/") ? str(fd, "next") : "/");
  return r;
}

export async function acceptInvite(_: ActionState, fd: FormData): Promise<ActionState> {
  let ok = false;
  const r = await run(async () => {
    const { token } = await api<{ token: string }>("/v1/auth/accept-invite", {
      body: { token: str(fd, "token"), password: String(fd.get("password") ?? ""), tz: str(fd, "tz") || undefined },
      token: null,
    });
    await setSession(token);
    ok = true;
  });
  if (ok) redirect("/");
  return r;
}

export async function logout() {
  try {
    await api("/v1/auth/logout", { body: {} });
  } catch {}
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/login");
}
