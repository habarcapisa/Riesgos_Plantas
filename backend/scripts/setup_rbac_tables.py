import datetime
import sys
from google.cloud import bigquery

def setup():
    client = bigquery.Client(project='psa-intreg-aad')
    dataset_id = 'psa-intreg-aad.riesgos_plantas_gold'

    # 1. adm_usuarios_alcances
    ddl_users = f"""
    CREATE TABLE IF NOT EXISTS `{dataset_id}.adm_usuarios_alcances` (
        id STRING NOT NULL,
        nombre STRING NOT NULL,
        email STRING NOT NULL,
        puesto STRING,
        rol STRING NOT NULL,
        estado STRING NOT NULL,
        alcance_tipo STRING NOT NULL,
        unidad_negocio STRING,
        plantas_permitidas ARRAY<STRING>,
        created_at TIMESTAMP,
        updated_at TIMESTAMP
    );
    """

    # 2. adm_matriz_roles_permisos
    ddl_perms = f"""
    CREATE TABLE IF NOT EXISTS `{dataset_id}.adm_matriz_roles_permisos` (
        rol STRING NOT NULL,
        permiso_id STRING NOT NULL,
        permitido BOOL NOT NULL,
        updated_at TIMESTAMP
    );
    """

    # 3. adm_bitacora_auditoria_rbac
    ddl_audit = f"""
    CREATE TABLE IF NOT EXISTS `{dataset_id}.adm_bitacora_auditoria_rbac` (
        id STRING NOT NULL,
        timestamp TIMESTAMP NOT NULL,
        actor_email STRING NOT NULL,
        accion STRING NOT NULL,
        target_email STRING,
        detalle STRING
    );
    """

    print('Creating tables in BigQuery if they do not exist...')
    client.query(ddl_users).result()
    client.query(ddl_perms).result()
    client.query(ddl_audit).result()
    print('Tables created/verified successfully in BigQuery!')

    # Check if habarca exists
    check_query = f'SELECT COUNT(1) as cnt FROM `{dataset_id}.adm_usuarios_alcances` WHERE email = "habarca@pisa.com.mx"'
    res = list(client.query(check_query).result())
    if res[0].cnt == 0:
        print('Seeding user Héctor Abarca...')
        insert_habarca = f"""
        INSERT INTO `{dataset_id}.adm_usuarios_alcances` (
            id, nombre, email, puesto, rol, estado, alcance_tipo, unidad_negocio, plantas_permitidas, created_at, updated_at
        ) VALUES (
            'usr-habarca',
            'Héctor Abarca',
            'habarca@pisa.com.mx',
            'Administrador de Sistemas & Arquitectura DAIA',
            'ADMIN',
            'ACTIVE',
            'ALL',
            NULL,
            [],
            CURRENT_TIMESTAMP(),
            CURRENT_TIMESTAMP()
        );
        """
        client.query(insert_habarca).result()
        print('Héctor Abarca seeded!')

        # Insert initial audit log
        insert_audit = f"""
        INSERT INTO `{dataset_id}.adm_bitacora_auditoria_rbac` (
            id, timestamp, actor_email, accion, target_email, detalle
        ) VALUES (
            'aud-init-001',
            CURRENT_TIMESTAMP(),
            'habarca@pisa.com.mx',
            'SYSTEM_INIT',
            'habarca@pisa.com.mx',
            'Inicialización del catálogo RBAC e inserción del Administrador General (Héctor Abarca).'
        );
        """
        client.query(insert_audit).result()
        print('Initial audit log written!')
    else:
        print('Héctor Abarca already exists in adm_usuarios_alcances.')

    # Seed default role permissions if empty
    check_perms = f'SELECT COUNT(1) as cnt FROM `{dataset_id}.adm_matriz_roles_permisos`'
    res_p = list(client.query(check_perms).result())
    if res_p[0].cnt == 0:
        print('Seeding default permissions matrix...')
        default_matrix = [
            # ADMIN
            ('ADMIN', 'view_map_n1', True),
            ('ADMIN', 'view_map_n2', True),
            ('ADMIN', 'view_ranking', True),
            ('ADMIN', 'view_detail', True),
            ('ADMIN', 'view_indicators', True),
            ('ADMIN', 'view_costo_calidad', True),
            ('ADMIN', 'view_projects', True),
            ('ADMIN', 'export_pdf', True),
            ('ADMIN', 'admin_users', True),
            ('ADMIN', 'admin_roles', True),
            ('ADMIN', 'admin_scopes', True),
            ('ADMIN', 'view_audit', True),
            # CALIDAD_CORP
            ('CALIDAD_CORP', 'view_map_n1', True),
            ('CALIDAD_CORP', 'view_map_n2', True),
            ('CALIDAD_CORP', 'view_ranking', True),
            ('CALIDAD_CORP', 'view_detail', True),
            ('CALIDAD_CORP', 'view_indicators', True),
            ('CALIDAD_CORP', 'view_costo_calidad', True),
            ('CALIDAD_CORP', 'view_projects', True),
            ('CALIDAD_CORP', 'export_pdf', True),
            ('CALIDAD_CORP', 'admin_users', False),
            ('CALIDAD_CORP', 'admin_roles', False),
            ('CALIDAD_CORP', 'admin_scopes', False),
            ('CALIDAD_CORP', 'view_audit', False),
            # GESTOR
            ('GESTOR', 'view_map_n1', True),
            ('GESTOR', 'view_map_n2', True),
            ('GESTOR', 'view_ranking', True),
            ('GESTOR', 'view_detail', True),
            ('GESTOR', 'view_indicators', True),
            ('GESTOR', 'view_costo_calidad', False),
            ('GESTOR', 'view_projects', True),
            ('GESTOR', 'export_pdf', True),
            ('GESTOR', 'admin_users', False),
            ('GESTOR', 'admin_roles', False),
            ('GESTOR', 'admin_scopes', False),
            ('GESTOR', 'view_audit', False),
            # LECTOR
            ('LECTOR', 'view_map_n1', True),
            ('LECTOR', 'view_map_n2', True),
            ('LECTOR', 'view_ranking', True),
            ('LECTOR', 'view_detail', True),
            ('LECTOR', 'view_indicators', True),
            ('LECTOR', 'view_costo_calidad', False),
            ('LECTOR', 'view_projects', True),
            ('LECTOR', 'export_pdf', False),
            ('LECTOR', 'admin_users', False),
            ('LECTOR', 'admin_roles', False),
            ('LECTOR', 'admin_scopes', False),
            ('LECTOR', 'view_audit', False),
        ]
        rows_values = ', '.join([f'("{r}", "{p}", {str(val).upper()}, CURRENT_TIMESTAMP())' for r, p, val in default_matrix])
        insert_perms_sql = f"""
        INSERT INTO `{dataset_id}.adm_matriz_roles_permisos` (rol, permiso_id, permitido, updated_at)
        VALUES {rows_values};
        """
        client.query(insert_perms_sql).result()
        print('Permissions matrix seeded!')
    else:
        print('Permissions matrix already populated.')

if __name__ == '__main__':
    setup()
