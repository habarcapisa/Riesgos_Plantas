import { InfoTooltip } from "./InfoTooltip";
import type { TooltipContent } from "../types/risk";
import { Activity, CheckCircle2, Info, TriangleAlert } from "lucide-react";

interface Props {
  title: string;
  value: string | number | null | undefined;
  subtitle?: string;
  tone?: "default" | "danger" | "warning" | "success" | "info";
  active?: boolean;
  onClick?: () => void;
  tooltip?: TooltipContent;
}

export function KpiCard({ title, value, subtitle, tone = "default", active = false, onClick, tooltip }: Props) {
  const Icon = getToneIcon(tone);
  const content = (
    <>
      <span className="kpi-card-header">
        <span className="kpi-icon" aria-hidden="true">
          <Icon size={15} />
        </span>
        <span className="kpi-title">{title}</span>
        {tooltip && <InfoTooltip content={tooltip.content} maxWidth={280} title={tooltip.title} />}
      </span>
      <strong>{value ?? "N/D"}</strong>
      {subtitle && <span className="kpi-subtitle">{subtitle}</span>}
    </>
  );

  if (!onClick) {
    return <article className={`kpi-card ${tone}`}>{content}</article>;
  }

  return (
    <button
      aria-pressed={active}
      className={`kpi-card ${tone} ${active ? "active" : ""}`}
      onClick={onClick}
      type="button"
    >
      {content}
    </button>
  );
}

function getToneIcon(tone: NonNullable<Props["tone"]>) {
  if (tone === "danger" || tone === "warning") return TriangleAlert;
  if (tone === "success") return CheckCircle2;
  if (tone === "info") return Info;
  return Activity;
}
