import { Brain, Code2, Cpu, Database, Gauge, Layers, Monitor, Plug, Server, ShoppingBag, Wrench, type LucideIcon } from "lucide-react";

export const SERVICE_ICONS: Record<string, LucideIcon> = {
  layers: Layers,
  monitor: Monitor,
  server: Server,
  plug: Plug,
  "shopping-bag": ShoppingBag,
  cpu: Cpu,
  database: Database,
  gauge: Gauge,
  wrench: Wrench,
  code: Code2,
  brain: Brain,
};

export function ServiceIcon({ name, className }: { name: string; className?: string }) {
  const I = SERVICE_ICONS[name] ?? Code2;
  return <I className={className} />;
}
