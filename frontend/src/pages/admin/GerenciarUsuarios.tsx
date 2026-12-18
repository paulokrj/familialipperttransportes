import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Header } from '../../components/layout/Header'
import { Container } from '../../components/layout/Container'
import { Button } from '../../components/common/Button'
import { Modal } from '../../components/common/Modal'
import { Input } from '../../components/common/Input'
import { LoadingScreen } from '../../components/common/LoadingScreen'
import { listarUsuarios, criarEntregador, desativarUsuario, reativarUsuario } from '../../services/usuarios.service'
import { buscarContaPrincipal } from '../../services/contas-bancarias.service'
import { uploadContratoOriginal } from '../../services/contratos.service'
import { validarPDF } from '../../services/storage.service'
import { supabase } from '../../services/supabase'
import { formatCPFouCNPJ } from '../../utils/formatters'
import { formatTelefone } from '../../utils/formatters'
import { useAlert } from '../../hooks/useAlert'
import type { Usuario } from '../../types'

type OrdenacaoField = 'nome' | 'cpf' | 'email' | 'tipo_usuario'
type OrdenacaoDirecao = 'asc' | 'desc'

export function GerenciarUsuarios() {
  const navigate = useNavigate()
  const { showSuccess, showError } = useAlert()
  const [usuarios, setUsuarios] = useState<Usuario[]>([])
  const [loading, setLoading] = useState(true)
  const [modalAberto, setModalAberto] = useState(false)
  const [criando, setCriando] = useState(false)

  // Filtros e ordenação
  const [busca, setBusca] = useState('')
  const [filtroTipo, setFiltroTipo] = useState<'' | 'entregador' | 'gerente'>('')
  const [ordenacao, setOrdenacao] = useState<{ campo: OrdenacaoField; direcao: OrdenacaoDirecao }>({
    campo: 'nome',
    direcao: 'asc'
  })

  const [nome, setNome] = useState('')
  const [cpfCnpj, setCpfCnpj] = useState('')
  const [email, setEmail] = useState('')
  const [telefone, setTelefone] = useState('')
  const [tipoUsuario, setTipoUsuario] = useState<'entregador' | 'gerente'>('entregador')
  const [contratoFile, setContratoFile] = useState<File | null>(null)
  const senha = '123456' // Senha padrão fixa

  useEffect(() => {
    carregarUsuarios()
  }, [])

  async function carregarUsuarios() {
    try {
      const data = await listarUsuarios()
      setUsuarios(data.filter(u => u.tipo_usuario !== 'admin')) // Não mostrar admins
    } catch (error) {
      showError('Erro ao carregar usuários')
    } finally {
      setLoading(false)
    }
  }

  function handleCpfCnpjChange(value: string) {
    // Remove tudo que não é número
    const limpo = value.replace(/\D/g, '')
    // Limita a 14 dígitos (CNPJ)
    const limitado = limpo.slice(0, 14)
    // Formata automaticamente
    setCpfCnpj(formatCPFouCNPJ(limitado))
  }

  function handleContratoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (file) {
      const validacao = validarPDF(file)
      if (!validacao.valido) {
        showError(validacao.erro!, 'Arquivo Inválido')
        setContratoFile(null)
        e.target.value = '' // Limpar input
        return
      }
      setContratoFile(file)
    }
  }

  async function handleCriar(e: React.FormEvent) {
    e.preventDefault()

    // Validar CPF ou CNPJ
    const limpo = cpfCnpj.replace(/\D/g, '')
    if (limpo.length !== 11 && limpo.length !== 14) {
      showError('Digite um CPF (11 dígitos) ou CNPJ (14 dígitos) válido', 'CPF/CNPJ Inválido')
      return
    }

    // Validar contrato obrigatório para entregadores
    if (tipoUsuario === 'entregador' && !contratoFile) {
      showError('O contrato PDF é obrigatório para entregadores', 'Contrato Obrigatório')
      return
    }

    setCriando(true)
    try {
      await criarEntregador({
        cpf: limpo,
        nome,
        email,
        telefone,
        senha,
        tipo_usuario: tipoUsuario
      })

      // Se for entregador, fazer upload do contrato
      if (tipoUsuario === 'entregador' && contratoFile) {
        try {
          await uploadContratoOriginal(limpo, contratoFile)

          // Atualizar status do contrato no banco
          await supabase
            .from('usuarios')
            .update({ contrato_status: 'pendente_assinatura' })
            .eq('cpf', limpo)
        } catch (error: any) {
          showError('Usuário criado mas erro ao fazer upload do contrato: ' + error.message)
        }
      }

      showSuccess(
        `${tipoUsuario === 'gerente' ? 'Gerente' : 'Entregador'} criado com sucesso!\n\nSenha padrão: 123456\nNo primeiro acesso será solicitada a troca de senha.`,
        'Usuário Criado'
      )
      setModalAberto(false)
      limparForm()
      carregarUsuarios()
    } catch (error: any) {
      showError(error.message, 'Erro ao Criar Usuário')
    } finally {
      setCriando(false)
    }
  }

  function limparForm() {
    setNome('')
    setCpfCnpj('')
    setEmail('')
    setTelefone('')
    setTipoUsuario('entregador')
    setContratoFile(null)
  }

  async function toggleAtivo(id: string, ativo: boolean) {
    if (confirm(`Deseja ${ativo ? 'desativar' : 'reativar'} este usuário?`)) {
      try {
        if (ativo) {
          await desativarUsuario(id)
          showSuccess('Usuário desativado com sucesso', 'Sucesso')
        } else {
          await reativarUsuario(id)
          showSuccess('Usuário reativado com sucesso', 'Sucesso')
        }
        carregarUsuarios()
      } catch (error) {
        showError('Erro ao atualizar usuário')
      }
    }
  }

  function getTipoLabel(tipo: string) {
    switch (tipo) {
      case 'entregador': return 'Entregador'
      case 'gerente': return 'Gerente'
      case 'admin': return 'Admin'
      default: return tipo
    }
  }

  function getTipoBadgeColor(tipo: string) {
    switch (tipo) {
      case 'admin': return '#9c27b0'
      case 'gerente': return '#ff9800'
      case 'entregador': return '#1a1a1a'
      default: return '#666'
    }
  }

  function handleOrdenar(campo: OrdenacaoField) {
    setOrdenacao(prev => ({
      campo,
      direcao: prev.campo === campo && prev.direcao === 'asc' ? 'desc' : 'asc'
    }))
  }

  async function handleExportarCSV() {
    try {
      showSuccess('Exportando usuários...', 'Exportação')

      // Buscar chaves PIX de todos os usuários filtrados
      const linhasCSV = await Promise.all(
        usuariosFiltrados.map(async (usuario) => {
          let chavePix = formatCPFouCNPJ(usuario.cpf) // Default: usar CPF/CNPJ

          try {
            const conta = await buscarContaPrincipal(usuario.id)
            if (conta?.pix_chave && conta.pix_chave.trim() !== '') {
              chavePix = conta.pix_chave
            }
          } catch (error) {
            // Se não encontrar conta, usa o CPF/CNPJ mesmo
          }

          return `${usuario.nome};${formatCPFouCNPJ(usuario.cpf)};${chavePix}`
        })
      )

      // Adicionar cabeçalho
      const csv = ['Nome;CPF/CNPJ;ChavePix', ...linhasCSV].join('\n')

      // Criar arquivo e fazer download
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
      const link = document.createElement('a')
      const url = URL.createObjectURL(blob)

      const dataAtual = new Date().toISOString().split('T')[0]
      link.setAttribute('href', url)
      link.setAttribute('download', `usuarios_${dataAtual}.csv`)
      link.style.visibility = 'hidden'

      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)

      showSuccess('Usuários exportados com sucesso!', 'Exportação Concluída')
    } catch (error) {
      showError('Erro ao exportar usuários', 'Erro na Exportação')
    }
  }

  // Função para normalizar texto (remover acentos)
  function normalizarTexto(texto: string): string {
    return texto
      .toLowerCase()
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
  }

  // Filtrar e ordenar usuários
  const usuariosFiltrados = usuarios
    .filter(u => {
      // Filtro de busca (nome ou CPF)
      if (!busca) return filtroTipo ? u.tipo_usuario === filtroTipo : true

      const buscaNormalizada = normalizarTexto(busca)
      const nomeNormalizado = normalizarTexto(u.nome)
      const cpfLimpo = u.cpf.replace(/\D/g, '')
      const buscaLimpa = busca.replace(/\D/g, '')

      const matchBusca =
        nomeNormalizado.includes(buscaNormalizada) ||
        cpfLimpo.includes(buscaLimpa)

      // Filtro de tipo
      const matchTipo = !filtroTipo || u.tipo_usuario === filtroTipo

      return matchBusca && matchTipo
    })
    .sort((a, b) => {
      const { campo, direcao } = ordenacao
      let valorA: string | number = ''
      let valorB: string | number = ''

      switch (campo) {
        case 'nome':
          valorA = a.nome.toLowerCase()
          valorB = b.nome.toLowerCase()
          break
        case 'cpf':
          valorA = a.cpf
          valorB = b.cpf
          break
        case 'email':
          valorA = a.email.toLowerCase()
          valorB = b.email.toLowerCase()
          break
        case 'tipo_usuario':
          valorA = a.tipo_usuario
          valorB = b.tipo_usuario
          break
      }

      if (valorA < valorB) return direcao === 'asc' ? -1 : 1
      if (valorA > valorB) return direcao === 'asc' ? 1 : -1
      return 0
    })

  if (loading) return <LoadingScreen />

  return (
    <>
      <Header />
      <Container>
        <div style={{ marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2>👥 Gerenciar Usuários</h2>
          <div style={{ display: 'flex', gap: '10px' }}>
            <button
              onClick={handleExportarCSV}
              disabled={usuariosFiltrados.length === 0}
              style={{
                padding: '12px 20px',
                backgroundColor: usuariosFiltrados.length === 0 ? '#ccc' : '#28a745',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: usuariosFiltrados.length === 0 ? 'not-allowed' : 'pointer',
                fontWeight: '600',
                fontSize: '14px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                transition: 'background-color 0.2s'
              }}
              onMouseEnter={(e) => {
                if (usuariosFiltrados.length > 0) {
                  e.currentTarget.style.backgroundColor = '#218838'
                }
              }}
              onMouseLeave={(e) => {
                if (usuariosFiltrados.length > 0) {
                  e.currentTarget.style.backgroundColor = '#28a745'
                }
              }}
            >
              📥 Exportar CSV
            </button>
            <Button onClick={() => setModalAberto(true)}>+ Novo Usuário</Button>
          </div>
        </div>

        {/* Filtros */}
        <div style={{ marginBottom: '20px', display: 'flex', gap: '15px', flexWrap: 'wrap', alignItems: 'center' }}>
          {/* Campo de Busca */}
          <div style={{ flex: '1', minWidth: '300px' }}>
            <input
              type="text"
              placeholder="🔍 Buscar por nome ou CPF/CNPJ..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              style={{
                width: '100%',
                padding: '12px 15px',
                fontSize: '14px',
                border: '2px solid #ddd',
                borderRadius: '6px',
                boxSizing: 'border-box',
                outline: 'none',
                transition: 'border-color 0.2s'
              }}
              onFocus={(e) => e.currentTarget.style.borderColor = '#A71C3A'}
              onBlur={(e) => e.currentTarget.style.borderColor = '#ddd'}
            />
          </div>

          {/* Filtros de Tipo */}
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              onClick={() => setFiltroTipo('')}
              style={{
                padding: '10px 20px',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '13px',
                fontWeight: '600',
                backgroundColor: filtroTipo === '' ? '#A71C3A' : '#f0f0f0',
                color: filtroTipo === '' ? 'white' : '#333',
                transition: 'all 0.2s'
              }}
            >
              Todos ({usuarios.length})
            </button>
            <button
              onClick={() => setFiltroTipo('entregador')}
              style={{
                padding: '10px 20px',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '13px',
                fontWeight: '600',
                backgroundColor: filtroTipo === 'entregador' ? '#1a1a1a' : '#f0f0f0',
                color: filtroTipo === 'entregador' ? 'white' : '#333',
                transition: 'all 0.2s'
              }}
            >
              Entregadores ({usuarios.filter(u => u.tipo_usuario === 'entregador').length})
            </button>
            <button
              onClick={() => setFiltroTipo('gerente')}
              style={{
                padding: '10px 20px',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '13px',
                fontWeight: '600',
                backgroundColor: filtroTipo === 'gerente' ? '#ff9800' : '#f0f0f0',
                color: filtroTipo === 'gerente' ? 'white' : '#333',
                transition: 'all 0.2s'
              }}
            >
              Gerentes ({usuarios.filter(u => u.tipo_usuario === 'gerente').length})
            </button>
          </div>
        </div>

        {/* Contador de resultados */}
        {(busca || filtroTipo) && (
          <div style={{
            marginBottom: '15px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '10px 15px',
            backgroundColor: '#f8f9fa',
            borderRadius: '6px',
            fontSize: '14px',
            color: '#666'
          }}>
            <span>
              <strong>{usuariosFiltrados.length}</strong> {usuariosFiltrados.length === 1 ? 'usuário encontrado' : 'usuários encontrados'}
            </span>
            <button
              onClick={() => {
                setBusca('')
                setFiltroTipo('')
              }}
              style={{
                padding: '6px 12px',
                fontSize: '12px',
                backgroundColor: 'transparent',
                border: '1px solid #A71C3A',
                borderRadius: '4px',
                color: '#A71C3A',
                cursor: 'pointer',
                fontWeight: '600'
              }}
            >
              Limpar Filtros
            </button>
          </div>
        )}

        <div style={{ overflowX: 'auto', backgroundColor: 'white', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ backgroundColor: '#f8f9fa', borderBottom: '2px solid #dee2e6' }}>
                <th
                  onClick={() => handleOrdenar('nome')}
                  style={{
                    padding: '15px',
                    textAlign: 'left',
                    cursor: 'pointer',
                    userSelect: 'none',
                    position: 'relative',
                    transition: 'background-color 0.2s'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#e9ecef'}
                  onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                >
                  Nome {ordenacao.campo === 'nome' && (ordenacao.direcao === 'asc' ? '▲' : '▼')}
                </th>
                <th
                  onClick={() => handleOrdenar('cpf')}
                  style={{
                    padding: '15px',
                    textAlign: 'left',
                    cursor: 'pointer',
                    userSelect: 'none',
                    transition: 'background-color 0.2s'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#e9ecef'}
                  onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                >
                  CPF/CNPJ {ordenacao.campo === 'cpf' && (ordenacao.direcao === 'asc' ? '▲' : '▼')}
                </th>
                <th
                  onClick={() => handleOrdenar('email')}
                  style={{
                    padding: '15px',
                    textAlign: 'left',
                    cursor: 'pointer',
                    userSelect: 'none',
                    transition: 'background-color 0.2s'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#e9ecef'}
                  onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                >
                  Email {ordenacao.campo === 'email' && (ordenacao.direcao === 'asc' ? '▲' : '▼')}
                </th>
                <th style={{ padding: '15px', textAlign: 'left' }}>Telefone</th>
                <th
                  onClick={() => handleOrdenar('tipo_usuario')}
                  style={{
                    padding: '15px',
                    textAlign: 'center',
                    cursor: 'pointer',
                    userSelect: 'none',
                    transition: 'background-color 0.2s'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#e9ecef'}
                  onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                >
                  Tipo {ordenacao.campo === 'tipo_usuario' && (ordenacao.direcao === 'asc' ? '▲' : '▼')}
                </th>
                <th style={{ padding: '15px', textAlign: 'center' }}>Status</th>
                <th style={{ padding: '15px', textAlign: 'center' }}>Ações</th>
              </tr>
            </thead>
            <tbody>
              {usuariosFiltrados.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ padding: '40px', textAlign: 'center', color: '#666' }}>
                    {busca || filtroTipo ? 'Nenhum usuário encontrado com os filtros aplicados' : 'Nenhum usuário cadastrado'}
                  </td>
                </tr>
              ) : (
                usuariosFiltrados.map(u => (
                <tr key={u.id} style={{ borderBottom: '1px solid #dee2e6' }}>
                  <td style={{ padding: '15px' }}>{u.nome}</td>
                  <td style={{ padding: '15px' }}>{formatCPFouCNPJ(u.cpf)}</td>
                  <td style={{ padding: '15px' }}>{u.email}</td>
                  <td style={{ padding: '15px' }}>{formatTelefone(u.telefone || '')}</td>
                  <td style={{ padding: '15px', textAlign: 'center' }}>
                    <span style={{
                      padding: '4px 12px',
                      borderRadius: '12px',
                      fontSize: '12px',
                      fontWeight: 'bold',
                      color: 'white',
                      backgroundColor: getTipoBadgeColor(u.tipo_usuario)
                    }}>
                      {getTipoLabel(u.tipo_usuario)}
                    </span>
                  </td>
                  <td style={{ padding: '15px', textAlign: 'center' }}>
                    <span style={{
                      padding: '4px 12px',
                      borderRadius: '12px',
                      fontSize: '12px',
                      fontWeight: 'bold',
                      color: 'white',
                      backgroundColor: u.ativo ? '#4caf50' : '#9e9e9e'
                    }}>
                      {u.ativo ? 'Ativo' : 'Inativo'}
                    </span>
                  </td>
                  <td style={{ padding: '15px', textAlign: 'center' }}>
                    <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', alignItems: 'center' }}>
                      <button
                        onClick={() => navigate(u.tipo_usuario === 'entregador' ? `/admin/entregador/${u.id}/editar` : `/admin/gerente/${u.id}/editar`)}
                        title="Editar dados"
                        style={{
                          padding: '8px',
                          backgroundColor: 'transparent',
                          color: '#666',
                          border: '1px solid #ddd',
                          borderRadius: '6px',
                          cursor: 'pointer',
                          fontSize: '18px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          transition: 'all 0.2s',
                          width: '36px',
                          height: '36px'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.backgroundColor = '#f8f9fa'
                          e.currentTarget.style.borderColor = '#A71C3A'
                          e.currentTarget.style.color = '#A71C3A'
                          e.currentTarget.style.transform = 'translateY(-2px)'
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.backgroundColor = 'transparent'
                          e.currentTarget.style.borderColor = '#ddd'
                          e.currentTarget.style.color = '#666'
                          e.currentTarget.style.transform = 'translateY(0)'
                        }}
                      >
                        ✏️
                      </button>
                      <button
                        onClick={() => toggleAtivo(u.id, u.ativo)}
                        title={u.ativo ? 'Desativar usuário' : 'Reativar usuário'}
                        style={{
                          padding: '8px',
                          backgroundColor: 'transparent',
                          color: '#666',
                          border: '1px solid #ddd',
                          borderRadius: '6px',
                          cursor: 'pointer',
                          fontSize: '18px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          transition: 'all 0.2s',
                          width: '36px',
                          height: '36px'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.backgroundColor = '#f8f9fa'
                          e.currentTarget.style.borderColor = u.ativo ? '#dc3545' : '#28a745'
                          e.currentTarget.style.color = u.ativo ? '#dc3545' : '#28a745'
                          e.currentTarget.style.transform = 'translateY(-2px)'
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.backgroundColor = 'transparent'
                          e.currentTarget.style.borderColor = '#ddd'
                          e.currentTarget.style.color = '#666'
                          e.currentTarget.style.transform = 'translateY(0)'
                        }}
                      >
                        {u.ativo ? '🗑️' : '✅'}
                      </button>
                    </div>
                  </td>
                </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Modal Criar Usuário */}
        <Modal isOpen={modalAberto} onClose={() => setModalAberto(false)} title="Novo Usuário">
          <form onSubmit={handleCriar}>
            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>
                Tipo de Usuário *
              </label>
              <select
                value={tipoUsuario}
                onChange={(e) => setTipoUsuario(e.target.value as 'entregador' | 'gerente')}
                required
                style={{
                  width: '100%',
                  padding: '12px',
                  fontSize: '16px',
                  border: '1px solid #ddd',
                  borderRadius: '4px',
                  boxSizing: 'border-box'
                }}
              >
                <option value="entregador">Entregador</option>
                <option value="gerente">Gerente</option>
              </select>
              <p style={{ margin: '5px 0 0 0', fontSize: '12px', color: '#666' }}>
                {tipoUsuario === 'gerente'
                  ? 'Gerentes têm acesso às mesmas funcionalidades que administradores'
                  : 'Entregadores podem apenas visualizar e enviar suas notas fiscais'}
              </p>
            </div>

            <Input
              label="Nome Completo *"
              type="text"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Ex: João Silva"
              required
            />

            <Input
              label="CPF ou CNPJ *"
              type="text"
              value={cpfCnpj}
              onChange={(e) => handleCpfCnpjChange(e.target.value)}
              placeholder="Digite o CPF ou CNPJ"
              required
            />

            <Input
              label="Email *"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="usuario@exemplo.com"
              required
            />

            <Input
              label="Telefone"
              type="tel"
              value={telefone}
              onChange={(e) => setTelefone(e.target.value)}
              placeholder="(00) 00000-0000"
            />

            {/* Upload de Contrato (apenas para entregadores) */}
            {tipoUsuario === 'entregador' && (
              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>
                  Contrato (PDF) *
                </label>
                <input
                  type="file"
                  accept="application/pdf"
                  onChange={handleContratoChange}
                  required
                  style={{
                    width: '100%',
                    padding: '12px',
                    fontSize: '14px',
                    border: '1px solid #ddd',
                    borderRadius: '4px',
                    boxSizing: 'border-box'
                  }}
                />
                {contratoFile && (
                  <p style={{ margin: '5px 0 0 0', fontSize: '14px', color: '#4caf50' }}>
                    ✓ {contratoFile.name}
                  </p>
                )}
                <p style={{ margin: '5px 0 0 0', fontSize: '12px', color: '#666' }}>
                  Faça upload do contrato que o entregador deverá assinar (máximo 10MB)
                </p>
              </div>
            )}

            {/* Senha fixa - somente exibição */}
            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold', color: '#333' }}>
                Senha Padrão
              </label>
              <div style={{
                padding: '12px',
                fontSize: '16px',
                fontWeight: 'bold',
                color: '#666',
                backgroundColor: '#f5f5f5',
                border: '1px solid #ddd',
                borderRadius: '4px',
                fontFamily: 'monospace',
                letterSpacing: '2px'
              }}>
                123456
              </div>
              <p style={{ margin: '5px 0 0 0', fontSize: '12px', color: '#ff9800', fontStyle: 'italic' }}>
                ⚠️ No primeiro acesso, o usuário será obrigado a trocar a senha
              </p>
            </div>

            <Button type="submit" disabled={criando} fullWidth>
              {criando ? 'Criando...' : `Criar ${tipoUsuario === 'gerente' ? 'Gerente' : 'Entregador'}`}
            </Button>
          </form>
        </Modal>
      </Container>
    </>
  )
}
