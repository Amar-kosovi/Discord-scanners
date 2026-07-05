"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Sidebar } from "@/components/Sidebar";
import { ServerCard } from "@/components/ServerCard";
import { api, ApiError } from "@/lib/api";
import { CurrentUser, ServerSummary } from "@/lib/types";
import { Loader2 } from "lucide-react";

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [servers, setServers] = useState<ServerSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const [me, serverList] = await Promise.all([api.getMe(), api.getServers()]);
        setUser(me);
        setServers(serverList);
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          router.replace("/");
          return;
        }
        setError(err instanceof Error ? err.message : "Failed to load dashboard");
      }
    }
    load();
  }, [router]);

  return (
    <div className="flex">
      <Sidebar user={user} />
      <main className="flex-1 px-8 py-8">
        <header className="mb-8">
          <h1 className="font-mono text-xl font-bold text-console-text">Servers</h1>
          <p className="mt-1 text-sm text-console-muted">
            Select a server where you have Administrator access to view or run a scan.
          </p>
        </header>

        {error && (
          <div className="mb-6 rounded border border-severity-critical/40 bg-severity-critical/10 px-4 py-3 text-sm text-severity-critical">
            {error}
          </div>
        )}

        {!servers && !error && (
          <div className="flex items-center gap-2 text-console-muted">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading your servers…
          </div>
        )}

        {servers && servers.length === 0 && (
          <div className="rounded-lg border border-console-border bg-console-panel p-8 text-center">
            <p className="text-sm text-console-muted">
              No servers found where you have Administrator access. Sentinel only shows servers you
              can actually act on.
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {servers?.map((s) => (
            <ServerCard key={s.guildId} server={s} onSelect={(guildId) => router.push(`/dashboard/${guildId}`)} />
          ))}
        </div>
      </main>
    </div>
  );
}
