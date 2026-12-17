import { CheckCircle2, Clock } from "lucide-react";
import { domainStatus, vercelConfigured } from "@/lib/vercel";

/**
 * Settings tab: is the domain live yet, and if not, the exact DNS records to
 * add at the registrar (GoDaddy, 123-reg, Namecheap…). Checked on every visit.
 */
export async function DomainPanel({ domain }: { domain: string }) {
  const status = await domainStatus(domain);

  if (status.state === "live") {
    return (
      <p className="flex items-center gap-2 rounded-2xl border border-success/20 bg-success-soft px-5 py-4 text-sm font-medium text-success">
        <CheckCircle2 aria-hidden className="size-5 shrink-0" />
        {domain} is live.
      </p>
    );
  }

  return (
    <section className="rounded-2xl border border-amber-300/70 bg-amber-50 p-6 text-amber-950">
      <h2 className="flex items-center gap-2 text-lg">
        <Clock aria-hidden className="size-5" />
        {status.state === "pending" ? `${domain} is waiting for DNS` : `Connect ${domain}`}
      </h2>
      <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-sm">
        {!vercelConfigured && (
          <li>
            In Vercel, open the project → <strong>Settings → Domains</strong> and add <strong>{domain}</strong>.
          </li>
        )}
        <li>Log in where the domain was bought and open its DNS settings.</li>
        <li>Add these records (delete any old A or CNAME records with the same name):</li>
      </ol>
      <div className="mt-3 overflow-x-auto rounded-xl border border-amber-300/70 bg-background">
        <table className="w-full text-left text-sm">
          <thead className="text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th scope="col" className="px-4 py-2 font-semibold">Type</th>
              <th scope="col" className="px-4 py-2 font-semibold">Name</th>
              <th scope="col" className="px-4 py-2 font-semibold">Value</th>
            </tr>
          </thead>
          <tbody className="divide-y font-mono text-foreground">
            {status.records.map((r) => (
              <tr key={`${r.type}${r.name}${r.value}`}>
                <td className="px-4 py-2">{r.type}</td>
                <td className="px-4 py-2">{r.name}</td>
                <td className="break-all px-4 py-2">{r.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-sm">
        DNS changes usually take minutes, sometimes up to 48 hours. Reload this page to check. The secure padlock (HTTPS) is
        set up automatically.
      </p>
    </section>
  );
}
