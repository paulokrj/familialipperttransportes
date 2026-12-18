import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Header } from '../../components/layout/Header'
import { Container } from '../../components/layout/Container'
import { Card } from '../../components/ui/Card'
import { Loading } from '../../components/ui/Loading'
import { listarLancamentos, type LancamentoCompleto } from '../../services/lancamentos.service'
import { downloadArquivo } from '../../services/storage.service'
import { formatCurrency, formatData } from '../../utils/format'

export function HistoricoLancamentos() {
  const navigate = useNavigate()
  const [lancamentos, setLancamentos] = useState<LancamentoCompleto[]>([])
  const [loading, setLoading] = useState(true)
  const [filtroStatus, setFiltroStatus] = useState<string>('')

  useEffect(() => {
    carregarLancamentos()
  }, [filtroStatus])

  async function carregarLancamentos() {
    try {
      setLoading(true)
      const data = await listarLancamentos(
        filtroStatus ? { status: filtroStatus } : undefined
      )
      setLancamentos(data)
    } catch (error) {
      console.error('Erro ao carregar lançamentos:', error)
    } finally {
      setLoading(false)
    }
  }

  function getStatusLabel(status: string): string {
    const labels: Record<string, string> = {
      aguardando_nota: 'Aguardando Nota',
      nota_enviada: 'Nota Enviada',
      aprovado: 'Aprovado',
      rejeitado: 'Rejeitado',
      pago: 'Pago'
    }
    return labels[status] || status
  }

  function getStatusColor(status: string): string {
    const colors: Record<string, string> = {
      aguardando_nota: '#FFA500',
      nota_enviada: '#1E90FF',
      aprovado: '#28A745',
      rejeitado: '#DC3545',
      pago: '#6C757D'
    }
    return colors[status] || '#6C757D'
  }

  if (loading) return <Loading message="Carregando histórico..." />

  return (
    <>
      <Header />
      <Container>
        <Card title="📋 Histórico de Lançamentos">
          {/* Filtros */}
          <div style={{ marginBottom: '20px', display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button
              onClick={() => setFiltroStatus('')}
              style={{
                padding: '8px 16px',
                backgroundColor: !filtroStatus ? '#A71C3A' : '#f0f0f0',
                color: !filtroStatus ? 'white' : '#333',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
                fontSize: '13px',
                fontWeight: '600'
              }}
            >
              Todos
            </button>
            {['aguardando_nota', 'nota_enviada', 'aprovado', 'pago'].map(status => (
              <button
                key={status}
                onClick={() => setFiltroStatus(status)}
                style={{
                  padding: '8px 16px',
                  backgroundColor: filtroStatus === status ? '#A71C3A' : '#f0f0f0',
                  color: filtroStatus === status ? 'white' : '#333',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  fontSize: '13px',
                  fontWeight: '600'
                }}
              >
                {getStatusLabel(status)}
              </button>
            ))}
          </div>

          {/* Tabela */}
          {lancamentos.length === 0 ? (
            <p style={{ textAlign: 'center', color: '#666', margin: '40px 0' }}>
              Nenhum lançamento encontrado.
            </p>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ backgroundColor: '#f8f9fa' }}>
                    <th style={{ padding: '12px', textAlign: 'left', borderBottom: '2px solid #dee2e6' }}>
                      Competência
                    </th>
                    <th style={{ padding: '12px', textAlign: 'center', borderBottom: '2px solid #dee2e6' }}>
                      Valor
                    </th>
                    <th style={{ padding: '12px', textAlign: 'center', borderBottom: '2px solid #dee2e6' }}>
                      Vencimento
                    </th>
                    <th style={{ padding: '12px', textAlign: 'center', borderBottom: '2px solid #dee2e6' }}>
                      Status
                    </th>
                    <th style={{ padding: '12px', textAlign: 'center', borderBottom: '2px solid #dee2e6' }}>
                      Ações
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {lancamentos.map(lanc => (
                    <tr key={lanc.id} style={{ borderBottom: '1px solid #dee2e6' }}>
                      <td style={{ padding: '15px' }}>
                        <strong>{lanc.competencia_nome}</strong>
                        {lanc.descricao && (
                          <p style={{ margin: '5px 0 0 0', fontSize: '12px', color: '#666' }}>
                            {lanc.descricao}
                          </p>
                        )}
                      </td>
                      <td style={{ padding: '15px', textAlign: 'center' }}>
                        <strong style={{ color: '#28A745' }}>
                          {formatCurrency(lanc.valor_receber)}
                        </strong>
                      </td>
                      <td style={{ padding: '15px', textAlign: 'center' }}>
                        {lanc.data_vencimento ? formatData(lanc.data_vencimento) : '-'}
                      </td>
                      <td style={{ padding: '15px', textAlign: 'center' }}>
                        <span
                          style={{
                            padding: '6px 12px',
                            borderRadius: '4px',
                            fontSize: '12px',
                            fontWeight: '600',
                            backgroundColor: getStatusColor(lanc.status) + '20',
                            color: getStatusColor(lanc.status),
                            display: 'inline-block'
                          }}
                        >
                          {getStatusLabel(lanc.status)}
                        </span>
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
                              cursor: 'pointer'
                            }}
                          >
                            📄 Ver Nota
                          </button>
                        )}
                      </td>
                      <td style={{ padding: '15px', textAlign: 'center' }}>
                        <button
                          onClick={() => navigate(`/entregador/lancamento/${lanc.id}`)}
                          style={{
                            padding: '8px 16px',
                            backgroundColor: '#A71C3A',
                            color: 'white',
                            border: 'none',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            fontSize: '13px',
                            fontWeight: '600'
                          }}
                        >
                          Ver Detalhes
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </Container>
    </>
  )
}
