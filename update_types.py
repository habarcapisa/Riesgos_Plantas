import os

file_types = "frontend/src/types/n1.ts"
with open(file_types, "r", encoding="utf-8") as f:
    content = f.read()

target = "cantidad_gmp_regulatorio?: number;"
replacement = """cantidad_gmp_regulatorio?: number;
  historia?: { fecha: string; riesgo: number }[];"""
content = content.replace(target, replacement)

with open(file_types, "w", encoding="utf-8") as f:
    f.write(content)

print("Frontend types updated.")
