import os
import re

file_dashboard = "frontend/src/Dashboard.tsx"
with open(file_dashboard, "r", encoding="utf-8") as f:
    content = f.read()

# Define a wrapper handler in the component scope
target_import = r'const \[selectedN1Plant, setSelectedN1Plant\] = useState<N1GeneralData \| null>\(null\);'
replacement_import = r'''const [selectedN1Plant, setSelectedN1Plant] = useState<N1GeneralData | null>(null);

  const handlePlantSelect = (plant: N1GeneralData) => {
    setSelectedN1Plant((prevPlant) => {
      // Si la planta seleccionada es la misma que la actual, limpiamos la selección (toggle)
      if (prevPlant && prevPlant.planta === plant.planta) {
        return null;
      }
      return plant;
    });
  };'''

content = re.sub(target_import, replacement_import, content)

# Replace the direct setter in the child props with the wrapper
target_chart = r'<N1BubbleChart data=\{filteredN1GeneralData\} onBubbleClick=\{setSelectedN1Plant\} />'
replacement_chart = r'<N1BubbleChart data={filteredN1GeneralData} onBubbleClick={handlePlantSelect} />'
content = re.sub(target_chart, replacement_chart, content)

target_table = r'<N1RankingTable data=\{filteredN1GeneralData\} onRowClick=\{setSelectedN1Plant\} />'
replacement_table = r'<N1RankingTable data={filteredN1GeneralData} onRowClick={handlePlantSelect} />'
content = re.sub(target_table, replacement_table, content)


with open(file_dashboard, "w", encoding="utf-8") as f:
    f.write(content)

print("Toggle selection implemented in Dashboard.")
