#!/bin/bash
echo "=== Verificação Final ==="
echo ""

# Contar imports problemáticos
echo "1️⃣  Imports de Usuario:"
grep -r "import.*Usuario.*from.*types" src/pages/*.tsx 2>/dev/null | wc -l

echo "2️⃣  Uso de Usuario (deve ser 0 em Dashboard):"
grep -c "Usuario" src/pages/AdminDashboard.tsx
grep -c "Usuario" src/pages/EntregadorDashboard.tsx

echo ""
echo "3️⃣  Null safety (devem ter ! nas chamadas):"
grep -c "arquivo_detalhes_url!" src/pages/EntregadorDashboard.tsx
grep -c "arquivo_detalhes_url!" src/pages/admin/GerenciarLancamentos.tsx
grep -c "arquivo_detalhes_url!" src/pages/entregador/DetalhesLancamento.tsx

echo ""
echo "4️⃣  Verificando vite-env.d.ts:"
if [ -f "src/vite-env.d.ts" ]; then
  echo "✅ vite-env.d.ts existe"
  grep -c "ImportMetaEnv" src/vite-env.d.ts
else
  echo "❌ vite-env.d.ts NÃO existe"
fi

echo ""
echo "5️⃣  Arquivos modificados:"
cd /mnt/c/Users/ilegra.paulok/agi/paulo/entregadores
git diff --name-only 2>/dev/null | grep "frontend/" | wc -l

echo ""
echo "✅ Verificação concluída!"
