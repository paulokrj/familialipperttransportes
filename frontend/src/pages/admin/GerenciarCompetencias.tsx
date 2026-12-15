import { useState, useEffect } from 'react'
import { useAlert } from '../../hooks/useAlert'
import { Header } from '../../components/layout/Header'
import { Container } from '../../components/layout/Container'
import { Button } from '../../components/common/Button'
import { StatusBadge } from '../../components/common/StatusBadge'
import { Modal } from '../../components/common/Modal'
import { Input } from '../../components/common/Input'
import { LoadingScreen } from '../../components/common/LoadingScreen'
import { listarCompetencias, criarCompetencia, fecharCompetencia, reabrirCompetencia } from '../../services/competencias.service'
import { formatData } from '../../utils/formatters'
import type { Competencia } from '../../types'

export function GerenciarCompetencias() {
  const { showSuccess, showError } = useAlert()
  const [competencias, setCompetencias] = useState<Competencia[]>([])
  const [loading, setLoading] = useState(true)
  const [modalAberto, setModalAberto] = useState(false)
  const [criando, setCriando] = useState(false)

  const [nome, setNome] = useState('')
  const [descricao, setDescricao] = useState('')
  const [dataInicio, setDataInicio] = useState('')
  const [dataFim, setDataFim] = useState('')

  useEffect(() => {
    carregarCompetencias()
  }, [])

  async function carregarCompetencias() {
    try {
      const data = await listarCompetencias()
      setCompetencias(data)
    } catch (error) {
      showError('Erro ao carregar competências')
    } finally {
      setLoading(false)
    }
  }

  async function handleCriar(e: React.FormEvent) {
    e.preventDefault()
    setCriando(true)
    try {
      await criarCompetencia({
        nome,
        descricao,
        data_inicio: dataInicio,
        data_fim: dataFim
      })
      showSuccess('Competência criada com sucesso!', 'Sucesso')
      setModalAberto(false)
      limparForm()
      carregarCompetencias()
    } catch (error: any) {
      showError(error.message || 'Erro ao criar competência', 'Erro')
    } finally {
      setCriando(false)
    }
  }

  function limparForm() {
    setNome('')
    setDescricao('')
    setDataInicio('')
    setDataFim('')
  }

  async function toggleStatus(id: string, status: string) {
    try {
      if (status === 'aberta') {
        await fecharCompetencia(id)
        showSuccess('Competência fechada com sucesso!')
      } else {
        await reabrirCompetencia(id)
        showSuccess('Competência reaberta com sucesso!')
      }
      carregarCompetencias()
    } catch (error) {
      showError('Erro ao atualizar competência')
    }
  }

  if (loading) return <LoadingScreen />

  return (
    <>
      <Header />
      <Container>
        <div style={{ marginBottom: '20px', display: 'flex', justifyContent: 'space-between' }}>
          <h2>📅 Gerenciar Competências</h2>
          <Button onClick={() => setModalAberto(true)}>+ Nova Competência</Button>
        </div>

        <div style={{ overflowX: 'auto', backgroundColor: 'white', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ backgroundColor: '#f8f9fa', borderBottom: '2px solid #dee2e6' }}>
                <th style={{ padding: '15px', textAlign: 'left' }}>Nome</th>
                <th style={{ padding: '15px', textAlign: 'left' }}>Período</th>
                <th style={{ padding: '15px', textAlign: 'center' }}>Status</th>
                <th style={{ padding: '15px', textAlign: 'center' }}>Ações</th>
              </tr>
            </thead>
            <tbody>
              {competencias.map(c => (
                <tr key={c.id} style={{ borderBottom: '1px solid #dee2e6' }}>
                  <td style={{ padding: '15px' }}>{c.nome}</td>
                  <td style={{ padding: '15px' }}>{formatData(c.data_inicio)} a {formatData(c.data_fim)}</td>
                  <td style={{ padding: '15px', textAlign: 'center' }}>
                    <StatusBadge status={c.status} />
                  </td>
                  <td style={{ padding: '15px', textAlign: 'center' }}>
                    <button
                      onClick={() => toggleStatus(c.id, c.status)}
                      style={{
                        padding: '6px 12px',
                        backgroundColor: c.status === 'aberta' ? '#dc3545' : '#28a745',
                        color: 'white',
                        border: 'none',
                        borderRadius: '4px',
                        cursor: 'pointer'
                      }}
                    >
                      {c.status === 'aberta' ? 'Fechar' : 'Reabrir'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <Modal isOpen={modalAberto} onClose={() => setModalAberto(false)} title="Nova Competência">
          <form onSubmit={handleCriar}>
            <Input label="Nome" value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex: Janeiro 2027 - 1ª Quinzena" required />
            <Input label="Descrição" value={descricao} onChange={(e) => setDescricao(e.target.value)} />
            <Input label="Data Início" type="date" value={dataInicio} onChange={(e) => setDataInicio(e.target.value)} required />
            <Input label="Data Fim" type="date" value={dataFim} onChange={(e) => setDataFim(e.target.value)} required />
            <p style={{ margin: '10px 0', fontSize: '13px', color: '#666' }}>
              💡 A data de vencimento específica será definida em cada lançamento individual
            </p>
            <Button type="submit" disabled={criando} fullWidth>
              {criando ? 'Criando...' : 'Criar Competência'}
            </Button>
          </form>
        </Modal>
      </Container>
    </>
  )
}
