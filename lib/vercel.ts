import "server-only";

/*
 * Connects customer domains to the ONE Vercel project that serves every site.
 * Needs VERCEL_API_TOKEN and VERCEL_PROJECT_ID (and VERCEL_TEAM_ID when the
 * project is in a team). Without them the dashboard still works; it shows
 * the manual steps instead.
 * API docs: https://vercel.com/docs/rest-api/reference/endpoints/projects
 */

const token = process.env.VERCEL_API_TOKEN;
const project = process.env.VERCEL_PROJECT_ID;
const team = process.env.VERCEL_TEAM_ID;

export const vercelConfigured = Boolean(token && project);

async function api(path: string, init?: RequestInit) {
  const url = new URL(`https://api.vercel.com${path}`);
  if (team) url.searchParams.set("teamId", team);
  const res = await fetch(url, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  const body = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, body };
}

// Registrable "bare" domains: example.com, example.co.uk.
const UK_SECOND_LEVEL = /\.(co|org|me|ltd|plc|net)\.uk$/;
function isApex(domain: string) {
  const n = domain.split(".").length;
  return n === 2 || (n === 3 && UK_SECOND_LEVEL.test(domain));
}

/** www.example.co.uk ⇄ example.co.uk. Null for other subdomains (shop.example.co.uk). */
function partnerOf(domain: string) {
  if (domain.startsWith("www.") && isApex(domain.slice(4))) return domain.slice(4);
  return isApex(domain) ? `www.${domain}` : null;
}

export type DomainResult = { ok: true } | { ok: false; error: string };

/**
 * Adds the domain to the project, plus its www/bare partner as a permanent
 * redirect to it, so both addresses work and Google sees one canonical site.
 */
export async function addDomain(domain: string): Promise<DomainResult> {
  if (!vercelConfigured) return { ok: true };
  const main = await api(`/v10/projects/${project}/domains`, { method: "POST", body: JSON.stringify({ name: domain }) });
  if (!main.ok) {
    // Already on this project (e.g. a retry) is fine; anything else is a real problem.
    const mine = await api(`/v9/projects/${project}/domains/${domain}`);
    if (!mine.ok) {
      return {
        ok: false,
        error:
          main.body?.error?.code === "domain_already_in_use"
            ? "That domain is already connected to a different Vercel project. Remove it there first."
            : `Vercel refused the domain: ${main.body?.error?.message ?? `error ${main.status}`}`,
      };
    }
  }
  const partner = partnerOf(domain);
  if (partner) {
    // Best effort: the main domain works even if the redirect can't be added.
    await api(`/v10/projects/${project}/domains`, {
      method: "POST",
      body: JSON.stringify({ name: partner, redirect: domain, redirectStatusCode: 308 }),
    });
  }
  return { ok: true };
}

/** Removes the domain and its redirect partner. Best effort: never blocks a save. */
export async function removeDomain(domain: string) {
  if (!vercelConfigured) return;
  const partner = partnerOf(domain);
  await Promise.all(
    [domain, partner].filter(Boolean).map((d) => api(`/v9/projects/${project}/domains/${d}`, { method: "DELETE" }).catch(() => null)),
  );
}

export type DnsRecord = { type: string; name: string; value: string };
export type DomainStatus =
  | { state: "live" }
  | { state: "pending"; records: DnsRecord[] }
  | { state: "unknown"; records: DnsRecord[] };

/** The DNS records the client must add at their domain registrar. */
function recordsFor(domain: string): DnsRecord[] {
  const records: DnsRecord[] = isApex(domain)
    ? [{ type: "A", name: "@", value: "76.76.21.21" }]
    : [{ type: "CNAME", name: domain.split(".")[0], value: "cname.vercel-dns.com" }];
  const partner = partnerOf(domain);
  if (partner) {
    records.push(
      partner.startsWith("www.")
        ? { type: "CNAME", name: "www", value: "cname.vercel-dns.com" }
        : { type: "A", name: "@", value: "76.76.21.21" },
    );
  }
  return records;
}

/** Is the domain pointing at Vercel yet? Shown on the site's settings tab. */
export async function domainStatus(domain: string): Promise<DomainStatus> {
  const records = recordsFor(domain);
  if (!vercelConfigured) return { state: "unknown", records };
  try {
    const [config, info] = await Promise.all([
      api(`/v6/domains/${domain}/config`),
      api(`/v9/projects/${project}/domains/${domain}`),
    ]);
    if (!config.ok || !info.ok) return { state: "unknown", records };
    // Vercel asks for a TXT record when the domain was used elsewhere before.
    const verification: DnsRecord[] = (info.body.verification ?? []).map(
      (v: { type: string; domain: string; value: string }) => ({ type: v.type, name: v.domain, value: v.value }),
    );
    if (!config.body.misconfigured && info.body.verified) return { state: "live" };
    return { state: "pending", records: [...records, ...verification] };
  } catch {
    return { state: "unknown", records };
  }
}
