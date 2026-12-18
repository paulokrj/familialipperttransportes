import { useState, useEffect } from 'react'
import { Header } from '../../components/layout/Header'
import { Container } from '../../components/layout/Container'
import { Button } from '../../components/common/Button'
import { Modal } from '../../components/common/Modal'
import { Input } from '../../components/common/Input'
import { InputMoeda } from '../../components/common/InputMoeda'
import { StatusBadge } from '../../components/common/StatusBadge'
import { LoadingScreen } from '../../components/common/LoadingScreen'
import {
  listarLancamentos,
  criarLancamento,
  deletarLancamento,
  aprovarLancamento,
  rejeitarLancamento,
  registrarPagamentoLancamento,
  type LancamentoCompleto
} from '../../services/lancamentos.service'
import { listarUsuarios } from '../../services/usuarios.service'
import { listarCompetencias } from '../../services/competencias.service'
import { downloadArquivo } from '../../services/storage.service'
import { formatMoeda, formatData } from '../../utils/formatters'
import { useAlert } from '../../hooks/useAlert'
import type { Usuario, Competencia } from '../../types'

export function GerenciarLancamentos() {
  const { showSuccess, showError } = useAlert()
  const [lancamentos, setLancamentos] = useState<LancamentoCompleto[]>([])
  const [entregadores, setEntregadores] = useState<Usuario[]>([])
  const [competencias, setCompetencias] = useState<Competencia[]>([])
  const [loading, setLoading] = useState(true)
  const [modalAberto, setModalAberto] = useState(false)
  const [modalDeletarAberto, setModalDeletarAberto] = useState(false)
  const [lancamentoParaDeletar, setLancamentoParaDeletar] = useState<string | null>(null)
  const [criando, setCriando] = useState(false)

  const [competenciaId, setCompetenciaId] = useState('')
  const [entregadorId, setEntregadorId] = useState('')
  const [valorEntregas, setValorEntregas] = useState(0)
  const [desconto, setDesconto] = useState(0)
  const [descricao, setDescricao] = useState('')
  const [dataVencimento, setDataVencimento] = useState('')
  const [arquivoDetalhes, setArquivoDetalhes] = useState<File | null>(null)

  // Filtros
  const [filtroStatus, setFiltroStatus] = useState('')
  const [filtroCompetencia, setFiltroCompetencia] = useState('')
  const [filtroEntregador, setFiltroEntregador] = useState('')
  const [filtroBusca, setFiltroBusca] = useState('')
  const [filtroDataInicio, setFiltroDataInicio] = useState('')
  const [filtroDataFim, setFiltroDataFim] = useState('')

  // Calcula valor a receber automaticamente
  const valorReceber = valorEntregas - desconto

  useEffect(() => {
    carregarDados()
  }, [])

  // Função de normalização para busca (remove acentos)
  function normalizarTexto(texto: string): string {
    return texto.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  }

  // Lançamentos filtrados
  const lancamentosFiltrados = lancamentos.filter(lanc => {
    // Filtro por status
    if (filtroStatus && lanc.status !== filtroStatus) return false

    // Filtro por competência
    if (filtroCompetencia && lanc.competencia_id !== filtroCompetencia) return false

    // Filtro por entregador
    if (filtroEntregador && lanc.entregador_id !== filtroEntregador) return false

    // Filtro por busca (nome ou CPF do entregador)
    if (filtroBusca) {
      const busca = normalizarTexto(filtroBusca)
      const nome = normalizarTexto(lanc.entregador_nome || '')
      const cpf = lanc.entregador_cpf?.replace(/\D/g, '') || ''
      if (!nome.includes(busca) && !cpf.includes(busca)) return false
    }

    // Filtro por período de vencimento
    if (filtroDataInicio && lanc.data_vencimento) {
      if (lanc.data_vencimento < filtroDataInicio) return false
    }
    if (filtroDataFim && lanc.data_vencimento) {
      if (lanc.data_vencimento > filtroDataFim) return false
    }

    return true
  })

  async function carregarDados() {
    try {
      const [lancs, entregs, comps] = await Promise.all([
        listarLancamentos(),
        listarUsuarios('entregador'),
        listarCompetencias()
      ])
      setLancamentos(lancs)
      setEntregadores(entregs)
      setCompetencias(comps.filter(c => c.status === 'aberta'))
    } catch (error) {
      showError('Erro ao carregar dados')
    } finally {
      setLoading(false)
    }
  }

  async function handleCriar(e: React.FormEvent) {
    e.preventDefault()
    setCriando(true)
    try {
      await criarLancamento({
        competencia_id: competenciaId,
        entregador_id: entregadorId,
        valor_entregas: valorEntregas,
        desconto: desconto,
        descricao: descricao || undefined,
        data_vencimento: dataVencimento || undefined,
        arquivo_detalhes: arquivoDetalhes || undefined
      })
      showSuccess('Lançamento criado com sucesso!', 'Sucesso')
      setModalAberto(false)
      limparForm()
      carregarDados()
    } catch (error: any) {
      showError(error.message, 'Erro ao Criar')
    } finally {
      setCriando(false)
    }
  }

  function limparForm() {
    setCompetenciaId('')
    setEntregadorId('')
    setValorEntregas(0)
    setDesconto(0)
    setDescricao('')
    setDataVencimento('')
    setArquivoDetalhes(null)
  }

  function abrirModalDeletar(id: string) {
    setLancamentoParaDeletar(id)
    setModalDeletarAberto(true)
  }

  async function confirmarDeletar() {
    if (!lancamentoParaDeletar) return
    try {
      await deletarLancamento(lancamentoParaDeletar)
      showSuccess('Lançamento deletado!', 'Sucesso')
      setModalDeletarAberto(false)
      setLancamentoParaDeletar(null)
      carregarDados()
    } catch (error) {
      showError('Erro ao deletar lançamento')
    }
  }

  async function handleAprovar(id: string) {
    try {
      await aprovarLancamento(id)
      showSuccess('Lançamento aprovado!', 'Sucesso')
      carregarDados()
    } catch (error) {
      showError('Erro ao aprovar')
    }
  }

  async function handleRejeitar(id: string) {
    try {
      await rejeitarLancamento(id)
      showSuccess('Lançamento rejeitado!', 'Sucesso')
      carregarDados()
    } catch (error) {
      showError('Erro ao rejeitar')
    }
  }

  async function handleRegistrarPagamento(id: string) {
    try {
      await registrarPagamentoLancamento(id)
      showSuccess('Pagamento registrado!', 'Sucesso')
      carregarDados()
    } catch (error) {
      showError('Erro ao registrar pagamento')
    }
  }

  async function handleBaixarArquivo(url: string) {
    try {
      await downloadArquivo('lancamentos-detalhes', url)
    } catch (error) {
      showError('Erro ao baixar arquivo', 'Erro')
    }
  }

  async function handleBaixarNotaPDF(url: string) {
    try {
      await downloadArquivo('notas-fiscais', url)
    } catch (error) {
      showError('Erro ao baixar nota fiscal', 'Erro')
    }
  }

  function limparFiltros() {
    setFiltroStatus('')
    setFiltroCompetencia('')
    setFiltroEntregador('')
    setFiltroBusca('')
    setFiltroDataInicio('')
    setFiltroDataFim('')
  }

  if (loading) return <LoadingScreen />

  return (
    <>
      <Header />
      <Container>
        <div style={{ marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 style={{ margin: 0 }}>💰 Gerenciar Lançamentos</h2>
          <Button onClick={() => setModalAberto(true)}>+ Novo Lançamento</Button>
        </div>

        {/* Filtros Avançados */}
        <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)', marginBottom: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
            <h3 style={{ margin: 0, fontSize: '16px', fontWeight: '600' }}>🔍 Filtros</h3>
            <button
              onClick={limparFiltros}
              style={{
                padding: '6px 12px',
                fontSize: '12px',
                backgroundColor: 'transparent',
                color: '#666',
                border: '1px solid #ddd',
                borderRadius: '4px',
                cursor: 'pointer'
              }}
            >
              Limpar Filtros
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '15px', marginBottom: '15px' }}>
            {/* Busca por nome/CPF */}
            <input
              type="text"
              placeholder="Buscar por nome ou CPF..."
              value={filtroBusca}
              onChange={(e) => setFiltroBusca(e.target.value)}
              style={{
                padding: '10px',
                fontSize: '14px',
                border: '1px solid #ddd',
                borderRadius: '4px',
                width: '100%',
                boxSizing: 'border-box'
              }}
            />

            {/* Filtro por competência */}
            <select
              value={filtroCompetencia}
              onChange={(e) => setFiltroCompetencia(e.target.value)}
              style={{
                padding: '10px',
                fontSize: '14px',
                border: '1px solid #ddd',
                borderRadius: '4px',
                width: '100%',
                boxSizing: 'border-box'
              }}
            >
              <option value="">Todas as competências</option>
              {competencias.map(c => (
                <option key={c.id} value={c.id}>{c.nome}</option>
              ))}
            </select>

            {/* Filtro por entregador */}
            <select
              value={filtroEntregador}
              onChange={(e) => setFiltroEntregador(e.target.value)}
              style={{
                padding: '10px',
                fontSize: '14px',
                border: '1px solid #ddd',
                borderRadius: '4px',
                width: '100%',
                boxSizing: 'border-box'
              }}
            >
              <option value="">Todos os entregadores</option>
              {entregadores.map(e => (
                <option key={e.id} value={e.id}>{e.nome}</option>
              ))}
            </select>
          </div>

          {/* Período */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginBottom: '15px' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '5px', fontSize: '12px', color: '#666' }}>Data Início</label>
              <input
                type="date"
                value={filtroDataInicio}
                onChange={(e) => setFiltroDataInicio(e.target.value)}
                style={{
                  padding: '10px',
                  fontSize: '14px',
                  border: '1px solid #ddd',
                  borderRadius: '4px',
                  width: '100%',
                  boxSizing: 'border-box'
                }}
              />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '5px', fontSize: '12px', color: '#666' }}>Data Fim</label>
              <input
                type="date"
                value={filtroDataFim}
                onChange={(e) => setFiltroDataFim(e.target.value)}
                style={{
                  padding: '10px',
                  fontSize: '14px',
                  border: '1px solid #ddd',
                  borderRadius: '4px',
                  width: '100%',
                  boxSizing: 'border-box'
                }}
              />
            </div>
          </div>

          {/* Filtros de Status */}
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {[
              { value: '', label: 'Todos', color: '#1a1a1a' },
              { value: 'aguardando_nota', label: 'Aguardando Nota', color: '#ff9800' },
              { value: 'nota_enviada', label: 'Nota Enviada', color: '#666' },
              { value: 'aprovado', label: 'Aprovados', color: '#4caf50' },
              { value: 'pago', label: 'Pagos', color: '#9c27b0' }
            ].map(item => (
              <button
                key={item.value}
                onClick={() => setFiltroStatus(item.value)}
                style={{
                  padding: '8px 16px',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  fontSize: '13px',
                  fontWeight: '600',
                  backgroundColor: filtroStatus === item.value ? item.color : '#f0f0f0',
                  color: filtroStatus === item.value ? 'white' : '#333',
                  transition: 'all 0.2s'
                }}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Tabela de Lançamentos */}
        <div style={{ overflowX: 'auto', backgroundColor: 'white', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ backgroundColor: '#f8f9fa', borderBottom: '2px solid #dee2e6' }}>
                <th style={{ padding: '15px', textAlign: 'left', fontSize: '13px', fontWeight: '600' }}>Competência</th>
                <th style={{ padding: '15px', textAlign: 'left', fontSize: '13px', fontWeight: '600' }}>Entregador</th>
                <th style={{ padding: '15px', textAlign: 'left', fontSize: '13px', fontWeight: '600' }}>Valores</th>
                <th style={{ padding: '15px', textAlign: 'left', fontSize: '13px', fontWeight: '600' }}>Vencimento</th>
                <th style={{ padding: '15px', textAlign: 'center', fontSize: '13px', fontWeight: '600' }}>Arquivos</th>
                <th style={{ padding: '15px', textAlign: 'center', fontSize: '13px', fontWeight: '600' }}>Status</th>
                <th style={{ padding: '15px', textAlign: 'center', fontSize: '13px', fontWeight: '600' }}>Ações</th>
              </tr>
            </thead>
            <tbody>
              {lancamentosFiltrados.map(lanc => (
                <tr key={lanc.id} style={{ borderBottom: '1px solid #dee2e6' }}>
                  <td style={{ padding: '15px' }}>
                    <strong style={{ fontSize: '14px' }}>{lanc.competencia_nome}</strong>
                    {lanc.descricao && (
                      <p style={{ margin: '5px 0 0 0', fontSize: '12px', color: '#666' }}>{lanc.descricao}</p>
                    )}
                  </td>
                  <td style={{ padding: '15px', fontSize: '14px' }}>
                    {lanc.entregador_nome}
                    <p style={{ margin: '3px 0 0 0', fontSize: '11px', color: '#999' }}>CPF: {lanc.entregador_cpf}</p>
                  </td>
                  <td style={{ padding: '15px' }}>
                    <p style={{ margin: 0, fontSize: '13px', color: '#666' }}>
                      Entregas: <strong>{formatMoeda(lanc.valor_entregas)}</strong>
                    </p>
                    <p style={{ margin: '3px 0', fontSize: '13px', color: '#A71C3A' }}>
                      Desconto: <strong>-{formatMoeda(lanc.desconto)}</strong>
                    </p>
                    <p style={{ margin: '3px 0 0 0', fontSize: '15px', fontWeight: 'bold', color: '#1a1a1a' }}>
                      {formatMoeda(lanc.valor_receber)}
                    </p>
                  </td>
                  <td style={{ padding: '15px', fontSize: '14px' }}>
                    {lanc.data_vencimento ? formatData(lanc.data_vencimento) : '-'}
                  </td>
                  <td style={{ padding: '15px', textAlign: 'center' }}>
                    <div style={{ display: 'flex', gap: '6px', justifyContent: 'center' }}>
                      {lanc.arquivo_detalhes_url && (
                        <button
                          onClick={() => handleBaixarArquivo(lanc.arquivo_detalhes_url!)}
                          title="Baixar recibo/detalhes"
                          style={{
                            padding: '8px 10px',
                            fontSize: '16px',
                            backgroundColor: 'transparent',
                            color: '#666',
                            border: '1px solid #ddd',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            transition: 'all 0.2s'
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.backgroundColor = '#1a1a1a'
                            e.currentTarget.style.color = 'white'
                            e.currentTarget.style.borderColor = '#1a1a1a'
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.backgroundColor = 'transparent'
                            e.currentTarget.style.color = '#666'
                            e.currentTarget.style.borderColor = '#ddd'
                          }}
                        >
                          📎
                        </button>
                      )}
                      {lanc.nota_pdf_url && (
                        <button
                          onClick={() => handleBaixarNotaPDF(lanc.nota_pdf_url!)}
                          title="Baixar Nota Fiscal PDF"
                          style={{
                            padding: '8px 10px',
                            fontSize: '16px',
                            backgroundColor: 'transparent',
                            color: '#666',
                            border: '1px solid #ddd',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            transition: 'all 0.2s'
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.backgroundColor = '#1a1a1a'
                            e.currentTarget.style.color = 'white'
                            e.currentTarget.style.borderColor = '#1a1a1a'
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.backgroundColor = 'transparent'
                            e.currentTarget.style.color = '#666'
                            e.currentTarget.style.borderColor = '#ddd'
                          }}
                        >
                          📄
                        </button>
                      )}
                    </div>
                  </td>
                  <td style={{ padding: '15px', textAlign: 'center' }}>
                    <StatusBadge status={lanc.status} />
                    {lanc.nota_pdf_url && (
                      <button
                        onClick={() => downloadArquivo('notas-fiscais', lanc.nota_pdf_url!)}
                        style={{
                          display: 'block',
                          margin: '5px auto 0',
                          padding: '4px 8px',
                          fontSize: '11px',
                          color: '#A71C3A',
                          backgroundColor: 'transparent',
                          border: '1px solid #A71C3A',
                          borderRadius: '3px',
                          cursor: 'pointer',
                          textDecoration: 'none'
                        }}
                      >
                        📄 Ver Nota
                      </button>
                    )}
                  </td>
                  <td style={{ padding: '15px', textAlign: 'center' }}>
                    <div style={{ display: 'flex', gap: '6px', justifyContent: 'center', flexWrap: 'wrap' }}>
                      {lanc.status === 'nota_enviada' && (
                        <>
                          <button
                            onClick={() => handleAprovar(lanc.id)}
                            title="Aprovar"
                            style={{
                              padding: '8px 12px',
                              backgroundColor: '#28a745',
                              color: 'white',
                              border: 'none',
                              borderRadius: '4px',
                              cursor: 'pointer',
                              fontSize: '12px',
                              fontWeight: '600'
                            }}
                          >
                            ✓ Aprovar
                          </button>
                          <button
                            onClick={() => handleRejeitar(lanc.id)}
                            title="Rejeitar"
                            style={{
                              padding: '8px 12px',
                              backgroundColor: '#dc3545',
                              color: 'white',
                              border: 'none',
                              borderRadius: '4px',
                              cursor: 'pointer',
                              fontSize: '12px',
                              fontWeight: '600'
                            }}
                          >
                            ✗ Rejeitar
                          </button>
                        </>
                      )}
                      {lanc.status === 'aprovado' && (
                        <button
                          onClick={() => handleRegistrarPagamento(lanc.id)}
                          title="Registrar Pagamento"
                          style={{
                            padding: '8px 12px',
                            backgroundColor: '#9c27b0',
                            color: 'white',
                            border: 'none',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            fontSize: '12px',
                            fontWeight: '600'
                          }}
                        >
                          💳 Pagar
                        </button>
                      )}
                      {lanc.status === 'aguardando_nota' && (
                        <button
                          onClick={() => abrirModalDeletar(lanc.id)}
                          title="Deletar"
                          style={{
                            padding: '8px 10px',
                            backgroundColor: 'transparent',
                            color: '#dc3545',
                            border: '1px solid #dc3545',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            fontSize: '16px',
                            transition: 'all 0.2s'
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.backgroundColor = '#dc3545'
                            e.currentTarget.style.color = 'white'
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.backgroundColor = 'transparent'
                            e.currentTarget.style.color = '#dc3545'
                          }}
                        >
                          🗑️
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {lancamentosFiltrados.length === 0 && (
            <div style={{ padding: '40px', textAlign: 'center', color: '#666' }}>
              Nenhum lançamento encontrado
            </div>
          )}
        </div>

        {/* Modal Criar Lançamento */}
        <Modal isOpen={modalAberto} onClose={() => setModalAberto(false)} title="Novo Lançamento">
          <form onSubmit={handleCriar}>
            <div style={{ marginBottom: '15px' }}>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>
                Competência *
              </label>
              <select
                value={competenciaId}
                onChange={(e) => setCompetenciaId(e.target.value)}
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
                <option value="">Selecione...</option>
                {competencias.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.nome} ({formatData(c.data_inicio)} a {formatData(c.data_fim)})
                  </option>
                ))}
              </select>
            </div>

            <div style={{ marginBottom: '15px' }}>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>
                Entregador *
              </label>
              <select
                value={entregadorId}
                onChange={(e) => setEntregadorId(e.target.value)}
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
                <option value="">Selecione...</option>
                {entregadores.map(e => (
                  <option key={e.id} value={e.id}>
                    {e.nome} - CPF: {e.cpf}
                  </option>
                ))}
              </select>
            </div>

            <InputMoeda
              label="Valor Total das Entregas *"
              value={valorEntregas}
              onChange={setValorEntregas}
              placeholder="0,00"
              required
            />

            <InputMoeda
              label="Desconto"
              value={desconto}
              onChange={setDesconto}
              placeholder="0,00"
            />

            {/* Campo calculado - somente leitura */}
            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold', color: '#333' }}>
                Valor a Receber
              </label>
              <div style={{
                padding: '12px',
                fontSize: '20px',
                fontWeight: 'bold',
                color: '#1a1a1a',
                backgroundColor: '#f5f5f5',
                border: '2px solid #1a1a1a',
                borderRadius: '4px',
                textAlign: 'center'
              }}>
                {formatMoeda(valorReceber)}
              </div>
            </div>

            <Input
              label="Data de Vencimento"
              type="date"
              value={dataVencimento}
              onChange={(e) => setDataVencimento(e.target.value)}
            />

            <div style={{ marginBottom: '15px' }}>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>
                Descrição
              </label>
              <textarea
                value={descricao}
                onChange={(e) => setDescricao(e.target.value)}
                rows={3}
                placeholder="Informações adicionais (opcional)"
                style={{
                  width: '100%',
                  padding: '12px',
                  fontSize: '16px',
                  border: '1px solid #ddd',
                  borderRadius: '4px',
                  boxSizing: 'border-box',
                  fontFamily: 'inherit'
                }}
              />
            </div>

            <div style={{ marginBottom: '15px' }}>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>
                Arquivo com Detalhes (opcional)
              </label>
              <input
                type="file"
                onChange={(e) => setArquivoDetalhes(e.target.files?.[0] || null)}
                style={{
                  width: '100%',
                  padding: '12px',
                  fontSize: '16px',
                  border: '1px solid #ddd',
                  borderRadius: '4px',
                  boxSizing: 'border-box'
                }}
              />
              {arquivoDetalhes && (
                <p style={{ margin: '5px 0 0 0', fontSize: '14px', color: '#4caf50' }}>
                  ✓ {arquivoDetalhes.name}
                </p>
              )}
            </div>

            <Button type="submit" disabled={criando} fullWidth>
              {criando ? 'Criando...' : 'Criar Lançamento'}
            </Button>
          </form>
        </Modal>

        {/* Modal de Confirmação de Deleção */}
        {modalDeletarAberto && (
          <div
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: 'rgba(0, 0, 0, 0.7)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 10000
            }}
            onClick={() => setModalDeletarAberto(false)}
          >
            <div
              style={{
                backgroundColor: 'white',
                borderRadius: '8px',
                padding: '30px',
                maxWidth: '400px',
                width: '90%',
                boxShadow: '0 4px 20px rgba(0,0,0,0.3)',
                borderTop: '4px solid #A71C3A'
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <h3 style={{ margin: '0 0 15px 0', fontSize: '20px', color: '#1a1a1a' }}>
                Confirmar Exclusão
              </h3>
              <p style={{ margin: '0 0 25px 0', fontSize: '15px', color: '#666' }}>
                Deseja realmente deletar este lançamento? Esta ação não pode ser desfeita.
              </p>
              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                <button
                  onClick={() => setModalDeletarAberto(false)}
                  style={{
                    padding: '10px 20px',
                    backgroundColor: '#f0f0f0',
                    color: '#333',
                    border: 'none',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    fontWeight: '600',
                    fontSize: '14px'
                  }}
                >
                  Cancelar
                </button>
                <button
                  onClick={confirmarDeletar}
                  style={{
                    padding: '10px 20px',
                    backgroundColor: '#A71C3A',
                    color: 'white',
                    border: 'none',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    fontWeight: '600',
                    fontSize: '14px'
                  }}
                >
                  Sim, Deletar
                </button>
              </div>
            </div>
          </div>
        )}
      </Container>
    </>
  )
}
