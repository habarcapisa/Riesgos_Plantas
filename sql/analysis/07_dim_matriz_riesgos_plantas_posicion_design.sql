-- Diseño propuesto para catálogo fijo de posiciones de plantas en BigQuery.
-- Ejecutar solo cuando negocio confirme nombres de proyecto, dataset y fuente de ingresos.

CREATE TABLE IF NOT EXISTS `PROJECT_ID.DATASET_ID.dim_matriz_riesgos_plantas_posicion` (
  plant_id STRING NOT NULL,
  plant_name STRING NOT NULL,
  marco_sanitario STRING NOT NULL,
  complexity_band STRING NOT NULL,
  x_position FLOAT64 NOT NULL,
  y_position FLOAT64 NOT NULL,
  revenue_size FLOAT64,
  bubble_size FLOAT64,
  display_order INT64 NOT NULL,
  is_active BOOL NOT NULL,
  created_at TIMESTAMP,
  updated_at TIMESTAMP
);

-- Carga inicial mock de referencia. Ajustar con fuente oficial antes de producción.
INSERT INTO `PROJECT_ID.DATASET_ID.dim_matriz_riesgos_plantas_posicion`
  (plant_id, plant_name, marco_sanitario, complexity_band, x_position, y_position, revenue_size, bubble_size, display_order, is_active, created_at, updated_at)
VALUES
  ('f_solidas', 'F. Sólidas', 'Internacional', 'Media', 3.00, 2.05, 72, 44, 1, TRUE, CURRENT_TIMESTAMP(), CURRENT_TIMESTAMP()),
  ('electrolit', 'Electrolit', 'Internacional', 'Alta', 4.70, 2.08, 100, 58, 2, TRUE, CURRENT_TIMESTAMP(), CURRENT_TIMESTAMP()),
  ('biotec', 'Biotec', 'Internacional', 'Alta', 5.35, 1.88, 68, 42, 3, TRUE, CURRENT_TIMESTAMP(), CURRENT_TIMESTAMP()),
  ('onco_inmuno', 'Onco Inmuno', 'Internacional', 'Alta', 5.90, 2.16, 66, 42, 4, TRUE, CURRENT_TIMESTAMP(), CURRENT_TIMESTAMP()),
  ('liquidos', 'Líquidos', 'Nacional', 'Media', 2.65, 0.98, 70, 44, 5, TRUE, CURRENT_TIMESTAMP(), CURRENT_TIMESTAMP()),
  ('calle_7', 'Calle 7', 'Nacional', 'Alta', 4.45, 1.03, 95, 56, 6, TRUE, CURRENT_TIMESTAMP(), CURRENT_TIMESTAMP()),
  ('lno', 'LNO', 'Nacional', 'Alta', 5.08, 0.90, 52, 35, 7, TRUE, CURRENT_TIMESTAMP(), CURRENT_TIMESTAMP()),
  ('cefas', 'Cefas', 'Nacional', 'Media', 3.38, 1.08, 60, 39, 8, TRUE, CURRENT_TIMESTAMP(), CURRENT_TIMESTAMP()),
  ('peni_iny', 'Peni Iny', 'Nacional', 'Alta', 5.72, 1.05, 42, 31, 9, TRUE, CURRENT_TIMESTAMP(), CURRENT_TIMESTAMP()),
  ('aissa', 'AISSA', 'Nacional', 'Baja', 1.25, 0.96, 36, 28, 10, TRUE, CURRENT_TIMESTAMP(), CURRENT_TIMESTAMP()),
  ('peni_o', 'Peni O', 'Nacional', 'Baja', 1.78, 0.96, 32, 26, 11, TRUE, CURRENT_TIMESTAMP(), CURRENT_TIMESTAMP()),
  ('amsa', 'AMSA', 'Nacional', 'Media', 3.92, 0.92, 30, 25, 12, TRUE, CURRENT_TIMESTAMP(), CURRENT_TIMESTAMP());
