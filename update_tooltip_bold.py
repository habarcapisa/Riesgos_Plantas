import os

file_bubble = "frontend/src/components/n1/N1BubbleChart.tsx"
with open(file_bubble, "r", encoding="utf-8") as f:
    bubble_content = f.read()

# Replace bold tags around numbers
bubble_content = bubble_content.replace("<b>${d.cantidad_proyectos_estrategicos || 0}</b>", "${d.cantidad_proyectos_estrategicos || 0}")
bubble_content = bubble_content.replace("<b>${d.cantidad_casos_crisis || 0}</b>", "${d.cantidad_casos_crisis || 0}")
bubble_content = bubble_content.replace("<b>${d.cantidad_riesgos_mara || 0}</b>", "${d.cantidad_riesgos_mara || 0}")
bubble_content = bubble_content.replace("<b>${d.cantidad_gmp_regulatorio || 0}</b>", "${d.cantidad_gmp_regulatorio || 0}")
bubble_content = bubble_content.replace("<b>${d.cantidad_regulatorio || 0}</b>", "${d.cantidad_regulatorio || 0}")

# Double check if any are remaining in Ponderacion Riesgo and Riesgos Abiertos, but keep those if user only meant the section counts. 
# "solo quitale lo del formato de negrita a los numeros" -> usually implies the ones we just added in the grouped sections. Let's remove bold from all X, Y totals too just in case, or leave them?
# Let's just remove from the grouped ones since those were the ones recently styled with `<div>Item: <b>X</b></div>`. 
# Wait, user might mean the totals too. Let's see how the totals look:
# <div><b>Ponderación Riesgo (Y):</b> ${d.riesgo}%</div> -> The label is bold, number is not bold in the current code. Wait! "Ponderación Riesgo (Y): ${d.riesgo}%" the bold is on the label!
# In the sub-sections, it was "Proy. Estratégicos: <b>${...}</b>" -> The number was bold.
# So removing `<b>${...}</b>` is exactly what they asked for.

with open(file_bubble, "w", encoding="utf-8") as f:
    f.write(bubble_content)
    
print("Bold formatting removed from numbers")
