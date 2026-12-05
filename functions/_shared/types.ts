/** Minimal shape of the Appwrite Functions (Node) runtime context. */
export interface FnRequest {
  method: string;
  path: string;
  headers: Record<string, string>;
  bodyText: string;
  bodyJson: unknown;
}

export interface FnResponse {
  json(body: unknown, status?: number): unknown;
  text(body: string, status?: number): unknown;
  empty(): unknown;
}

export interface FnContext {
  req: FnRequest;
  res: FnResponse;
  log: (msg: unknown) => void;
  error: (msg: unknown) => void;
}

/** Env every Function reads. Set in the Appwrite console, never in the repo. */
export function fnEnv(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Function env var ${name} is not set`);
  return v;
}
