import re

def extract_tables(filepath):
    print(f"--- Tables in {filepath} ---")
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()
    
    matches = re.findall(r'(?:FROM|JOIN)\s+?([\w-]+(?:[\.-][\w-]+)*)?', content, re.IGNORECASE)
    # filter out subqueries or CTEs like 'ultimo_corte', 'base', etc. (ones without dot usually are CTEs unless it's a default dataset)
    for m in set(matches):
        print(m)

extract_tables('tmp_query.sql')
extract_tables('view_regulatorio.sql')