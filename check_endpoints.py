import os
import re

backend_dir = "backend/app"
frontend_dir = "frontend/src"

endpoints = []
route_pattern = re.compile(r'@(?:router|app)\.(?:get|post|put|delete|patch)\([\'"]([^\'"]+)[\'"]')

for root, dirs, files in os.walk(backend_dir):
    for file in files:
        if file.endswith(".py"):
            path = os.path.join(root, file)
            with open(path, "r", encoding="utf-8") as f:
                content = f.read()
                matches = route_pattern.findall(content)
                for match in matches:
                    endpoints.append({
                        "file": file,
                        "path": match
                    })

used_paths = set()
for root, dirs, files in os.walk(frontend_dir):
    for file in files:
        if file.endswith((".ts", ".tsx")):
            path = os.path.join(root, file)
            with open(path, "r", encoding="utf-8") as f:
                content = f.read()
                for ep in endpoints:
                    search_str = ep['path']
                    # Strip {params} to find base url in frontend string interpolation
                    search_str_clean = re.sub(r'\{.*?\}', '', search_str).strip('/')
                    if search_str_clean and search_str_clean in content:
                        used_paths.add(ep['path'])

print("=== ALL ENDPOINTS ===")
for ep in endpoints:
    print(f"{ep['path']} (in {ep['file']})")

print("\n=== UNUSED ENDPOINTS ===")
for ep in endpoints:
    if ep['path'] not in used_paths:
        print(f"{ep['path']} (in {ep['file']})")
