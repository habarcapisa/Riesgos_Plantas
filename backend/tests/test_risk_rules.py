import unittest

from app.domain.risk_rules import calculate_plant_risk_state


def base_input(**overrides):
    data = {
        "hasData": True,
        "hasActiveMajorContainmentOrRemediationRisk": False,
        "hasActiveCriticalContainmentOrRemediationRisk": False,
        "hasActiveTriggerEvent": False,
        "hasRAM": False,
        "hasSRAM": False,
        "hasFalsificado": False,
        "hasHighCrisisCase": False,
        "maxTriggerWeight": 0,
        "totalRiesgosNuevos": 0,
        "totalRiesgosNuevosCriticos": 0,
    }
    data.update(overrides)
    return data


class PlantRiskRulesTest(unittest.TestCase):
    def test_green_without_active_risks_or_events(self):
        self.assertEqual(calculate_plant_risk_state(base_input()), "green")

    def test_yellow_for_active_major_risk_without_events(self):
        self.assertEqual(
            calculate_plant_risk_state(base_input(hasActiveMajorContainmentOrRemediationRisk=True)),
            "yellow",
        )

    def test_red_for_active_critical_risk_without_events(self):
        self.assertEqual(
            calculate_plant_risk_state(base_input(hasActiveCriticalContainmentOrRemediationRisk=True)),
            "red",
        )

    def test_yellow_on_for_new_non_critical_risk(self):
        self.assertEqual(
            calculate_plant_risk_state(
                base_input(
                    hasActiveMajorContainmentOrRemediationRisk=True,
                    totalRiesgosNuevos=1,
                )
            ),
            "yellow_on",
        )

    def test_red_on_for_critical_risk_with_new_risk(self):
        self.assertEqual(
            calculate_plant_risk_state(
                base_input(
                    hasActiveCriticalContainmentOrRemediationRisk=True,
                    totalRiesgosNuevos=1,
                )
            ),
            "red_on",
        )

    def test_red_on_for_new_critical_risk_or_red_base_with_new_risk(self):
        self.assertEqual(calculate_plant_risk_state(base_input(totalRiesgosNuevos=1, totalRiesgosNuevosCriticos=1)), "red_on")
        self.assertEqual(calculate_plant_risk_state(base_input(baseColor="red", totalRiesgosNuevos=1)), "red_on")

    def test_sram_does_not_turn_focus_on_without_new_risk(self):
        self.assertEqual(calculate_plant_risk_state(base_input(hasSRAM=True, hasActiveTriggerEvent=True)), "green")

    def test_gray_without_data(self):
        self.assertEqual(calculate_plant_risk_state(base_input(hasData=False)), "gray")


if __name__ == "__main__":
    unittest.main()
