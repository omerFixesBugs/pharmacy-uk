const HOST_RE = /^[a-z0-9.-]+$/;

/** Lowercase, no port, no trailing dot. Returns "" for anything that isn't a plain hostname. Shared by middleware and lib/site.ts. */
export function normaliseHost(raw: string | null | undefined) {
  const host = (raw ?? "").toLowerCase().split(":")[0].replace(/\.$/, "");
  return HOST_RE.test(host) ? host : "";
}
