from google.cloud import bigquery
client = bigquery.Client(project='psa-intreg-aad')

query = '''
SELECT * FROM \psa-intreg-aad.riesgos_plantas_gold.vw_estado_final_planta_mes\ LIMIT 0
'''
query2 = '''
SELECT * FROM \psa-intreg-aad.riesgos_plantas_gold.vw_estado_crisis_planta_mes\ LIMIT 0
'''
query = query.replace('\\\\', '\')
query2 = query2.replace('\\\\', '\')
try:
    print("Fetching schema 1...")
    t1 = client.query(query).result().schema
    print("Fetching schema 2...")
    t2 = client.query(query2).result().schema
    for i, (f1, f2) in enumerate(zip(t1, t2)):
        if f1.name != f2.name or f1.field_type != f2.field_type or f1.mode != f2.mode:
            print(f"Mismatch at {i}: {f1.name} ({f1.field_type} {f1.mode}) vs {f2.name} ({f2.field_type} {f2.mode})")
            if f1.field_type == 'RECORD' or f2.field_type == 'RECORD':
                for j, (sf1, sf2) in enumerate(zip(f1.fields, f2.fields)):
                    if sf1.name != sf2.name or sf1.field_type != sf2.field_type or sf1.mode != sf2.mode:
                        print(f"  Subfield {j} mismatch: {sf1.name} ({sf1.field_type} {sf1.mode}) vs {sf2.name} ({sf2.field_type} {sf2.mode})")
except Exception as e:
    print(f"FAILED: {e}")
