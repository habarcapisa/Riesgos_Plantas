import { ArrowDownWideNarrow } from "lucide-react";
import type { SortRule } from "../domain/sortRules";

type SortRuleNoteProps = {
  rule: SortRule;
  compact?: boolean;
};

export function SortRuleNote({ rule, compact = false }: SortRuleNoteProps) {
  return (
    <div className={`sort-rule-note ${compact ? "compact" : ""}`} title={rule.description}>
      <span className="sort-rule-icon" aria-hidden="true">
        <ArrowDownWideNarrow size={13} />
      </span>
      <span className="sort-rule-copy">
        <strong>{rule.label}</strong>
        {!compact && <em>{rule.description}</em>}
      </span>
      <span className="sort-rule-factors">{rule.priorityFactors.slice(0, compact ? 2 : 4).join(" + ")}</span>
    </div>
  );
}
