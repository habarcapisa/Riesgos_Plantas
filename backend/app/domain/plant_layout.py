"""Stable visual layout for the executive plant map.

This catalog is not business source data. It only provides fixed visual
coordinates for the plant bubble map when BigQuery does not provide x/y.
Business metrics such as margin, SRAM, state, focus and counts must come
from BigQuery in prod mode.
"""

PLANT_LAYOUT_CATALOG = [
    {
        "plantId": "f-solidas",
        "plantName": "F. Sólidas",
        "x": 3.0,
        "y": 2.05,
        "displayOrder": 1,
        "isActive": True,
    },
    {
        "plantId": "electrolit",
        "plantName": "Electrolit",
        "x": 4.7,
        "y": 2.08,
        "displayOrder": 2,
        "isActive": True,
    },
    {
        "plantId": "biotec",
        "plantName": "Biotec",
        "x": 5.35,
        "y": 1.88,
        "displayOrder": 3,
        "isActive": True,
    },
    {
        "plantId": "onco-inmuno",
        "plantName": "Onco Inmuno",
        "x": 5.9,
        "y": 2.16,
        "displayOrder": 4,
        "isActive": True,
    },
    {
        "plantId": "liquidos",
        "plantName": "Líquidos",
        "x": 2.65,
        "y": 0.98,
        "displayOrder": 5,
        "isActive": True,
    },
    {
        "plantId": "calle-7",
        "plantName": "Calle 7",
        "x": 4.45,
        "y": 1.03,
        "displayOrder": 6,
        "isActive": True,
    },
    {
        "plantId": "lno",
        "plantName": "LNO",
        "x": 5.08,
        "y": 0.9,
        "displayOrder": 7,
        "isActive": True,
    },
    {
        "plantId": "cefas",
        "plantName": "Cefas",
        "x": 3.38,
        "y": 1.08,
        "displayOrder": 8,
        "isActive": True,
    },
    {
        "plantId": "peni-iny",
        "plantName": "Peni Iny",
        "x": 5.72,
        "y": 1.05,
        "displayOrder": 9,
        "isActive": True,
    },
    {
        "plantId": "aissa",
        "plantName": "AISSA",
        "x": 1.25,
        "y": 0.96,
        "displayOrder": 10,
        "isActive": True,
    },
    {
        "plantId": "peni-o",
        "plantName": "Peni O",
        "x": 1.78,
        "y": 0.96,
        "displayOrder": 11,
        "isActive": True,
    },
    {
        "plantId": "amsa",
        "plantName": "AMSA",
        "x": 3.92,
        "y": 0.92,
        "displayOrder": 12,
        "isActive": True,
    },
]
