#!/bin/bash
echo "=== Verificando imports não usados ==="
# Verificar Button não usado
for file in $(grep -l "import.*Button.*from" src/pages/*.tsx src/pages/**/*.tsx 2>/dev/null); do
  if ! grep -q "<Button" "$file"; then
    echo "⚠️  Button importado mas não usado: $file"
  fi
done

# Verificar Card não usado
for file in $(grep -l "import.*Card.*from" src/pages/*.tsx src/pages/**/*.tsx 2>/dev/null); do
  if ! grep -q "<Card" "$file"; then
    echo "⚠️  Card importado mas não usado: $file"
  fi
done

# Verificar Input não usado
for file in $(grep -l "import.*Input.*from" src/pages/*.tsx src/pages/**/*.tsx 2>/dev/null); do
  if ! grep -q "<Input" "$file" && ! grep -q "Input " "$file"; then
    echo "⚠️  Input importado mas não usado: $file"
  fi
done

echo ""
echo "=== Verificando tipos com ! ==="
grep -n "url!" src/pages/**/*.tsx 2>/dev/null | head -5

echo ""
echo "✅ Verificação concluída"
