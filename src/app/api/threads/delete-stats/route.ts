import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";

function formatUtcDay(input: string) {
  const parsed = Date.parse(input);
  if (Number.isNaN(parsed)) {
    return null;
  }

  return new Date(parsed).toISOString().slice(0, 10);
}

export async function GET(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(request.url);
  const daysParam = Number(url.searchParams.get("days") ?? 14);
  const days = Number.isNaN(daysParam) ? 14 : Math.min(Math.max(Math.floor(daysParam), 1), 90);

  const start = new Date();
  start.setUTCHours(0, 0, 0, 0);
  start.setUTCDate(start.getUTCDate() - (days - 1));

  const { data, error } = await supabase
    .from("manual_delete_runs")
    .select("created_at, deleted_count")
    .gte("created_at", start.toISOString())
    .order("created_at", { ascending: true });

  if (error) {
    return NextResponse.json({ error: "Failed to load delete stats." }, { status: 500 });
  }

  const byDay = new Map<string, number>();
  for (let i = 0; i < days; i += 1) {
    const day = new Date(start);
    day.setUTCDate(start.getUTCDate() + i);
    byDay.set(day.toISOString().slice(0, 10), 0);
  }

  for (const row of data ?? []) {
    const day = formatUtcDay(row.created_at);
    if (!day || !byDay.has(day)) {
      continue;
    }

    byDay.set(day, (byDay.get(day) ?? 0) + (row.deleted_count ?? 0));
  }

  const series = Array.from(byDay.entries()).map(([day, deleted]) => ({ day, deleted }));
  const totalDeleted = series.reduce((sum, point) => sum + point.deleted, 0);

  return NextResponse.json({
    days,
    totalDeleted,
    series,
  });
}
