import { useEffect, useState } from "react";
import { fetchHealth } from "./api.ts";

type Status = "loading" | "ok" | "db-down" | "api-down";

const labels: Record<Status, string> = {
  loading: "checking…",
  ok: "API and database up",
  "db-down": "API up, database down",
  "api-down": "API unreachable",
};

const colors: Record<Status, string> = {
  loading: "bg-slate-500",
  ok: "bg-emerald-500",
  "db-down": "bg-amber-500",
  "api-down": "bg-rose-500",
};

export function HealthBadge() {
  const [status, setStatus] = useState<Status>("loading");

  useEffect(() => {
    const controller = new AbortController();
    fetchHealth(controller.signal)
      .then((health) => {
        setStatus(health.db === "up" ? "ok" : "db-down");
      })
      .catch(() => {
        if (!controller.signal.aborted) setStatus("api-down");
      });
    return () => {
      controller.abort();
    };
  }, []);

  return (
    <span className="inline-flex items-center gap-2 text-sm text-slate-300">
      <span className={`size-2.5 rounded-full ${colors[status]}`} />
      {labels[status]}
    </span>
  );
}
