import unittest

from app.services.risk_map_service import (
    build_executive_kpis,
    build_plant_priority_ranking,
    _filter_visible_executive_plants,
    _map_bigquery_row,
)


class RiskMapServiceTest(unittest.TestCase):
    def test_maps_red_on_plant_with_new_critical_risk(self):
        row = {
            "plant_id": "calle-7",
            "planta": "CALLE 7",
            "fecha_mes": "2026-06-01",
            "marco_sanitario": "Nacional",
            "complexity_band": "Alta",
            "x": 4.45,
            "y": 1.03,
            "bubble_size": 80,
            "revenue_size": 80,
            "margen_mensual": 420573064,
            "base_color": "red",
            "foco_prendido": True,
            "evento_color": "red_on",
            "estado_final": "red_on",
            "total_sram": 7,
            "total_sram_validas": 7,
            "total_riesgos_nuevos": 2,
            "total_riesgos_nuevos_criticos": 1,
            "total_riesgos_nuevos_mayores": 1,
            "fecha_ultimo_riesgo_nuevo": "2026-06-15",
            "riesgos_nuevos_relevantes": [
                {
                    "riesgo": "Riesgo nuevo critico",
                    "riesgo_ordenado": "R 100",
                    "nivel_de_riesgo": "Critico",
                    "fecha_inicio_riesgo_date": "2026-06-15",
                }
            ],
            "total_riesgos": 3,
            "riesgos_criticos": 1,
            "riesgos_mayores": 0,
            "motivo_evento": "Foco prendido por 2 riesgos nuevos.",
            "motivo_color_final": "Riesgo critico con foco por riesgo nuevo.",
            "accion_sugerida": "Revisar contencion.",
        }

        mapped = _map_bigquery_row(row, 0)

        self.assertEqual(mapped["plantId"], "calle-7")
        self.assertEqual(mapped["calculatedState"], "red_on")
        self.assertEqual(mapped["calculatedStateLabel"], "Rojo prendido")
        self.assertEqual(mapped["focusState"], "on")
        self.assertEqual(mapped["totalSramValidas"], 7)
        self.assertEqual(mapped["totalRiesgosNuevos"], 2)
        self.assertEqual(mapped["totalRiesgosNuevosCriticos"], 1)
        self.assertEqual(mapped["triggerEvents"][0]["businessLabel"], "Riesgo nuevo")

    def test_maps_null_state_as_gray_without_focus(self):
        row = {
            "plant_id": "cefalos",
            "planta": "CEFALOS",
            "fecha_mes": None,
            "base_color": None,
            "foco_prendido": None,
            "estado_final": None,
            "total_sram": None,
            "total_sram_validas": None,
        }

        mapped = _map_bigquery_row(row, 0)

        self.assertFalse(mapped["hasData"])
        self.assertEqual(mapped["calculatedState"], "gray")
        self.assertEqual(mapped["focusState"], "off")
        self.assertEqual(mapped["totalSram"], 0)
        self.assertEqual(mapped["totalSramValidas"], 0)

    def test_uses_catalog_fallback_for_missing_coordinates(self):
        row = {
            "plant_id": "electrolit",
            "planta": "ELECTROLIT",
            "fecha_mes": "2026-06-01",
            "marco_sanitario": "Internacional",
            "complexity_band": "Alta",
            "x": None,
            "y": None,
            "estado_final": "red",
            "has_data": True,
        }

        mapped = _map_bigquery_row(row, 0)

        self.assertGreater(mapped["x"], 0)
        self.assertGreater(mapped["y"], 0)
        self.assertEqual(mapped["marcoSanitario"], "Internacional")
        self.assertEqual(mapped["complexityBand"], "Alta")

    def test_builds_executive_kpis_from_map_rows(self):
        rows = [
            {
                "plantName": "CALLE 7",
                "state": "red_on",
                "focusState": "on",
                "focusOn": True,
                "hasData": True,
                "totalSram": 7,
                "totalSramValidas": 7,
                "totalRiesgos": 3,
                "riesgosCriticos": 1,
                "proyectosAtrasados": 2,
                "proyectosSinProyecto": 1,
            },
            {
                "plantName": "CEFALOS",
                "state": "gray",
                "focusState": "off",
                "focusOn": False,
                "hasData": False,
                "totalSram": 0,
                "totalSramValidas": 0,
            },
        ]

        kpis = build_executive_kpis(rows, source="bigquery", view="project.dataset.view")

        self.assertEqual(kpis["plantas_con_datos"], 1)
        self.assertEqual(kpis["plantas_sin_datos"], 1)
        self.assertEqual(kpis["plantas_rojo_prendido"], 1)
        self.assertEqual(kpis["focos_regulatorios_activos"], 1)
        self.assertEqual(kpis["total_sram_validas"], 7)
        self.assertTrue(any(item["id"] == "redOnPlants" and item["available"] for item in kpis["items"]))

    def test_filters_unclassified_marco_from_executive_scope(self):
        rows = [
            {"plantName": "VISIBLE", "marcoSanitario": "Nacional"},
            {"plantName": "OCULTA", "marcoSanitario": "Sin clasificar"},
            {"plantName": "VISIBLE 2", "marcoSanitario": "Internacional"},
        ]

        visible_rows = _filter_visible_executive_plants(rows)

        self.assertEqual([row["plantName"] for row in visible_rows], ["VISIBLE", "VISIBLE 2"])

    def test_ranks_plants_by_attention_rules(self):
        rows = [
            {
                "plantId": "amsa",
                "plantName": "AMSA",
                "state": "red",
                "stateLabel": "Rojo",
                "focusOn": False,
                "totalSramValidas": 0,
                "riesgosCriticos": 8,
                "proyectosAtrasados": 4,
                "monthlyMargin": 100,
                "hasData": True,
            },
            {
                "plantId": "calle-7",
                "plantName": "CALLE 7",
                "state": "red_on",
                "stateLabel": "Rojo prendido",
                "focusOn": True,
                "totalSramValidas": 1,
                "riesgosCriticos": 1,
                "proyectosAtrasados": 0,
                "monthlyMargin": 50,
                "hasData": True,
            },
        ]

        ranking = build_plant_priority_ranking(rows)

        self.assertEqual(ranking[0]["plantName"], "CALLE 7")
        self.assertGreater(ranking[0]["attentionScore"], 0)


if __name__ == "__main__":
    unittest.main()
