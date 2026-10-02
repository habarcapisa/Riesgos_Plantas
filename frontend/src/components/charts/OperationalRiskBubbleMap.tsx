import type { BubbleRiskPoint, RiskRecord } from "../../types/risk";
import { BubbleRiskChart } from "./BubbleRiskChart";

interface Props {
  data: BubbleRiskPoint[];
  selectedRisk?: RiskRecord | null;
  onSelectRisk?: (risk: RiskRecord) => void;
}

export function OperationalRiskBubbleMap({ data, selectedRisk, onSelectRisk }: Props) {
  return <BubbleRiskChart data={data} onSelectRisk={onSelectRisk} selectedRisk={selectedRisk} />;
}
