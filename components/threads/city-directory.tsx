"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { formatDate } from "@/lib/utils";

export type DirectoryRow = {
  city_id: number;
  city_name: string;
  country_name: string;
  registered_users_count: number;
  active_threads_30d_count: number;
  latest_activity_at: string | null;
};

export function CityDirectory({ rows }: { rows: DirectoryRow[] }) {
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const query = search.toLowerCase().trim();
    if (!query) return rows;
    return rows.filter((row) => {
      return (
        row.city_name.toLowerCase().includes(query) || row.country_name.toLowerCase().includes(query)
      );
    });
  }, [rows, search]);

  return (
    <section className="space-y-3">
      <Input
        placeholder="Caută țară sau oraș..."
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        className="max-w-xl"
      />

      <div className="overflow-x-auto rounded-2xl border border-white/70 bg-white/75 shadow-[0_14px_34px_-24px_rgba(15,23,42,0.45)]">
        <table className="min-w-full text-sm">
          <thead className="bg-slate-50/90 text-left text-slate-600">
            <tr>
              <th className="px-4 py-3">Țară</th>
              <th className="px-4 py-3">Oraș</th>
              <th className="px-4 py-3">Utilizatori</th>
              <th className="px-4 py-3">Thread-uri active (30z)</th>
              <th className="px-4 py-3">Ultima activitate</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((row) => (
              <tr key={row.city_id} className="border-t border-slate-100/80">
                <td className="px-4 py-3">{row.country_name}</td>
                <td className="px-4 py-3">
                  <Link href={`/cities/${row.city_id}`} className="font-medium text-primary hover:underline">
                    {row.city_name}
                  </Link>
                </td>
                <td className="px-4 py-3">{row.registered_users_count}</td>
                <td className="px-4 py-3">{row.active_threads_30d_count}</td>
                <td className="px-4 py-3">{formatDate(row.latest_activity_at)}</td>
              </tr>
            ))}
            {!filtered.length && (
              <tr>
                <td className="px-4 py-8 text-center text-slate-500" colSpan={5}>
                  Nu există rezultate.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
