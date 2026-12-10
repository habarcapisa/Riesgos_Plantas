import os

file_api = "backend/app/api/risks.py"
with open(file_api, "r", encoding="utf-8") as f:
    content = f.read()

target = """@router.get("/dashboard-summary")
def dashboard_summary(filters: Annotated[dict[str, str | int], Depends(build_filters)]):
    return safe_call(lambda: get_dashboard_summary(filters=filters))"""

replacement = """# @router.get("/dashboard-summary")
# def dashboard_summary(filters: Annotated[dict[str, str | int], Depends(build_filters)]):
#     return safe_call(lambda: get_dashboard_summary(filters=filters))"""

content = content.replace(target, replacement)

with open(file_api, "w", encoding="utf-8") as f:
    f.write(content)

print("Endpoint comentado.")
