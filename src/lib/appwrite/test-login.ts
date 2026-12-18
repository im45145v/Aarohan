"use client";

import { publicConfig } from "@/config/env";
import { getAppwrite } from "./client";
import { TEST_LOGIN_FUNCTION_ID } from "./ids";

async function call(body: Record<string, string>): Promise<Record<string, unknown> | null> {
  const aw = getAppwrite();
  if (!aw) return null;
  try {
    const exec = await aw.functions.createExecution({
      functionId: TEST_LOGIN_FUNCTION_ID,
      body: JSON.stringify(body),
      async: false,
    });
    return JSON.parse(exec.responseBody || "{}");
  } catch {
    return null;
  }
}

/** True only when the flag is on and the Function says this email is an allowlisted review account. */
export async function isTestAccount(email: string): Promise<boolean> {
  if (!publicConfig.testLogin) return false;
  return (await call({ email }))?.test === true;
}

/** Trades the fixed code for a userId and one-time secret that account.createSession accepts. */
export async function testLoginSecret(
  email: string,
  code: string,
): Promise<{ userId: string; secret: string }> {
  const body = await call({ email, code });
  if (body?.ok === true && typeof body.userId === "string" && typeof body.secret === "string") {
    return { userId: body.userId, secret: body.secret };
  }
  throw new Error("That code is not right.");
}
