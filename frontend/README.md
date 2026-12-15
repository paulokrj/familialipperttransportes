# 🚀 Frontend - Portal Lippert NFe

Frontend do sistema de gestão de notas fiscais.

---

## ⚙️ Tecnologias

- **React 18** com **TypeScript**
- **Vite** (build rápido)
- **Supabase** (backend)
- **CSS puro** (sem frameworks por enquanto)

---

## 📋 Pré-requisitos

Você precisa ter instalado:
- **Node.js 18+** (sua versão atual é antiga)
- **npm** ou **yarn**

### Atualizar Node.js (se necessário):

```bash
# Instalar nvm (gerenciador de versões do Node)
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash

# Reiniciar terminal e instalar Node 18
nvm install 18
nvm use 18
nvm alias default 18

# Verificar versão
node -v  # Deve mostrar v18.x.x
```

---

## 🚀 Como Rodar Localmente

### 1. Instalar dependências

```bash
cd frontend
npm install
```

### 2. Rodar em modo desenvolvimento

```bash
npm run dev
```

**Vai abrir em:** http://localhost:3000

---

## 📁 Estrutura do Projeto

```
frontend/
├── src/
│   ├── components/      # Componentes reutilizáveis
│   ├── pages/          # Páginas (Login, Dashboard, etc)
│   │   └── Login.tsx   # ✅ Tela de login funcionando
│   ├── services/       # Serviços (API, Supabase)
│   │   ├── supabase.ts       # Cliente Supabase
│   │   └── auth.service.ts   # Funções de autenticação
│   ├── types/          # Tipos TypeScript
│   │   └── index.ts    # Interfaces (Usuario, NotaFiscal, etc)
│   ├── utils/          # Utilitários
│   │   └── auth-helpers.ts   # CPF ↔ Email conversão
│   ├── App.tsx         # Componente principal
│   ├── main.tsx        # Entry point
│   └── index.css       # CSS global
├── index.html
├── package.json
├── vite.config.ts
└── tsconfig.json
```

---

## 🧪 Testar Login

Atualmente não temos usuários cadastrados com senha no Supabase Auth.

### Criar usuário de teste:

No **SQL Editor** do Supabase, execute:

```sql
-- 1. Desabilitar RLS temporariamente
ALTER TABLE usuarios DISABLE ROW LEVEL SECURITY;

-- 2. Ver se tem admin
SELECT * FROM usuarios WHERE tipo_usuario = 'admin';
```

Depois, **via código** (não SQL), você precisa criar no Supabase Auth.

Ou rode esse script Node.js:

```javascript
// teste-criar-usuario.js
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  'https://ztgnajfivrkvlbqejarx.supabase.co',
  'sb_publishable_Vn8H155Y7A6GDVUlGYC0Lg_aJt31o_X'
)

async function criar() {
  // CPF: 00000000000
  // Senha: admin123
  const { data, error } = await supabase.auth.signUp({
    email: '00000000000@lippert.internal',
    password: 'admin123'
  })

  console.log('Usuário criado:', data)
  console.log('Erro:', error)
}

criar()
```

**Login de teste:**
- CPF: `000.000.000-00`
- Senha: `admin123`

---

## 🔧 Build para Produção

```bash
npm run build
```

Gera pasta `dist/` com arquivos otimizados.

---

## 🌐 Deploy no Vercel

```bash
# 1. Instalar Vercel CLI
npm i -g vercel

# 2. Login
vercel login

# 3. Deploy
vercel

# 4. Deploy em produção
vercel --prod
```

---

## 📝 Próximos Passos

- [ ] Dashboard do entregador
- [ ] Dashboard do admin
- [ ] Upload de PDF/XML
- [ ] Listagem de notas
- [ ] Histórico
- [ ] Relatórios

---

## 🆘 Problemas Comuns

### "command not found: npm"
→ Node.js não está instalado. Siga os passos de instalação acima.

### "Error: Cannot find module 'vite'"
→ Execute `npm install` primeiro.

### "Port 3000 already in use"
→ Mude a porta em `vite.config.ts` ou mate o processo usando a porta 3000.

### Login não funciona
→ Verifique se:
1. Backend está rodando (Supabase)
2. URL e API key estão corretas em `src/services/supabase.ts`
3. RLS está desabilitado (ou usuário tem permissão)
4. Usuário foi criado no Supabase Auth

---

**Desenvolvido com ❤️ para Família Lippert**
