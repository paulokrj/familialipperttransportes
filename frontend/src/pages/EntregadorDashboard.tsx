import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getUsuarioLogado } from '../services/auth.service'
import { getEstatisticasEntregador } from '../services/notas-fiscais.service'
import { getLancamentosPendentes, type LancamentoCompleto } from '../services/lancamentos.service'
import { verificarPodeEnviarNotas } from '../services/contratos.service'
import { Header } from '../components/layout/Header'
import { Container } from '../components/layout/Container'
import { LoadingScreen } from '../components/common/LoadingScreen'
import { formatMoeda, formatData } from '../utils/formatters'

export function EntregadorDashboard() {
  const navigate = useNavigate()
  const [stats, setStats] = useState<any>(null)
  const [lancamentosPendentes, setLancamentosPendentes] = useState<LancamentoCompleto[]>([])
  const [loading, setLoading] = useState(true)
  const [contratoStatus, setContratoStatus] = useState<any>(null)

  useEffect(() => {
    carregarUsuario()
  }, [])

  async function carregarUsuario() {
    try {
      const user = await getUsuarioLogado()
      if (user) {
        const estatisticas = await getEstatisticasEntregador(user.id)
        const lancamentos = await getLancamentosPendentes()
        const statusContrato = await verificarPodeEnviarNotas()
        setStats(estatisticas)
        setLancamentosPendentes(lancamentos)
        setContratoStatus(statusContrato)
      }
    } catch (error) {
      console.error('Erro ao carregar dados:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) return <LoadingScreen />

  return (
    <>
      <Header />
      <Container>
        {/* ALERTA GRANDE: Contrato pendente */}
        {contratoStatus && !contratoStatus.podeEnviar && (
          <div style={{
            backgroundColor: '#fff3cd',
            border: '4px solid #ffc107',
            borderRadius: '12px',
            padding: '40px 30px',
            marginBottom: '40px',
            textAlign: 'center',
            boxShadow: '0 4px 12px rgba(255, 193, 7, 0.3)'
          }}>
            <div style={{ fontSize: '64px', marginBottom: '15px' }}>⚠️</div>
            <h2 style={{ margin: '0 0 15px 0', color: '#856404', fontSize: '28px', fontWeight: '700' }}>
              Envio de Notas Bloqueado
            </h2>
            <p style={{ margin: '0 0 25px 0', color: '#856404', fontSize: '18px', lineHeight: '1.6' }}>
              {contratoStatus.motivoBloqueio}
            </p>
            <button
              onClick={() => navigate('/enviar-contrato-assinado')}
              style={{
                padding: '18px 50px',
                backgroundColor: '#A71C3A',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer',
                fontSize: '18px',
                fontWeight: '700',
                boxShadow: '0 4px 8px rgba(167, 28, 58, 0.3)',
                transition: 'transform 0.2s, box-shadow 0.2s'
              }}
              onMouseOver={(e) => {
                e.currentTarget.style.transform = 'scale(1.05)'
                e.currentTarget.style.boxShadow = '0 6px 12px rgba(167, 28, 58, 0.4)'
              }}
              onMouseOut={(e) => {
                e.currentTarget.style.transform = 'scale(1)'
                e.currentTarget.style.boxShadow = '0 4px 8px rgba(167, 28, 58, 0.3)'
              }}
            >
              📄 Enviar Contrato Assinado Agora
            </button>
          </div>
        )}

        {/* Lançamentos Pendentes - Tabela em Destaque */}
        {lancamentosPendentes.length > 0 && (
          <div style={{ marginBottom: '30px' }}>
            <div style={{
              backgroundColor: '#fff3cd',
              border: '1px solid #ffc107',
              borderRadius: '8px 8px 0 0',
              padding: '20px',
              borderBottom: '2px solid #ffc107'
            }}>
              <h2 style={{ margin: '0 0 5px 0', color: '#856404', fontSize: '20px', fontWeight: '700' }}>
                📋 Notas Fiscais Pendentes
              </h2>
              <p style={{ margin: 0, color: '#856404', fontSize: '15px' }}>
                Você tem {lancamentosPendentes.length} {lancamentosPendentes.length === 1 ? 'lançamento aguardando' : 'lançamentos aguardando'} envio de nota fiscal
              </p>
            </div>

            <div style={{ overflowX: 'auto', backgroundColor: 'white', borderRadius: '0 0 8px 8px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ backgroundColor: '#f8f9fa', borderBottom: '2px solid #dee2e6' }}>
                    <th style={{ padding: '15px', textAlign: 'left', fontWeight: '600' }}>Competência</th>
                    <th style={{ padding: '15px', textAlign: 'left', fontWeight: '600' }}>Período</th>
                    <th style={{ padding: '15px', textAlign: 'left', fontWeight: '600' }}>Entregas</th>
                    <th style={{ padding: '15px', textAlign: 'left', fontWeight: '600' }}>Desconto</th>
                    <th style={{ padding: '15px', textAlign: 'left', fontWeight: '600' }}>A Receber</th>
                    <th style={{ padding: '15px', textAlign: 'left', fontWeight: '600' }}>Vencimento</th>
                    <th style={{ padding: '15px', textAlign: 'center', fontWeight: '600' }}>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {lancamentosPendentes.map(lanc => (
                    <tr key={lanc.id} style={{ borderBottom: '1px solid #dee2e6' }}>
                      <td style={{ padding: '15px' }}>
                        <strong>{lanc.competencia_nome}</strong>
                        {lanc.descricao && (
                          <p style={{ margin: '5px 0 0 0', fontSize: '12px', color: '#666' }}>{lanc.descricao}</p>
                        )}
                      </td>
                      <td style={{ padding: '15px', fontSize: '14px' }}>
                        {formatData(lanc.competencia_inicio)} a {formatData(lanc.competencia_fim)}
                      </td>
                      <td style={{ padding: '15px', fontWeight: '500' }}>
                        {formatMoeda(lanc.valor_entregas)}
                      </td>
                      <td style={{ padding: '15px', color: '#dc3545' }}>
                        -{formatMoeda(lanc.desconto)}
                      </td>
                      <td style={{ padding: '15px', fontWeight: 'bold', fontSize: '16px', color: '#1a1a1a' }}>
                        {formatMoeda(lanc.valor_receber)}
                      </td>
                      <td style={{ padding: '15px' }}>
                        {lanc.data_vencimento ? formatData(lanc.data_vencimento) : '-'}
                      </td>
                      <td style={{ padding: '15px', textAlign: 'center' }}>
                        <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', flexWrap: 'wrap' }}>
                          <button
                            onClick={() => navigate(`/entregador/lancamento/${lanc.id}`)}
                            disabled={contratoStatus && !contratoStatus.podeEnviar}
                            title={contratoStatus && !contratoStatus.podeEnviar ? contratoStatus.motivoBloqueio : "Enviar Nota Fiscal"}
                            style={{
                              padding: '10px 12px',
                              backgroundColor: contratoStatus && !contratoStatus.podeEnviar ? '#ccc' : '#28a745',
                              color: 'white',
                              border: 'none',
                              borderRadius: '6px',
                              cursor: contratoStatus && !contratoStatus.podeEnviar ? 'not-allowed' : 'pointer',
                              fontSize: '18px',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              transition: 'all 0.2s',
                              minWidth: '44px'
                            }}
                            onMouseEnter={(e) => {
                              if (contratoStatus && contratoStatus.podeEnviar) {
                                e.currentTarget.style.backgroundColor = '#218838'
                                e.currentTarget.style.transform = 'scale(1.05)'
                              }
                            }}
                            onMouseLeave={(e) => {
                              if (contratoStatus && contratoStatus.podeEnviar) {
                                e.currentTarget.style.backgroundColor = '#28a745'
                                e.currentTarget.style.transform = 'scale(1)'
                              }
                            }}
                          >
                            📤
                          </button>
                          {lanc.arquivo_detalhes_url && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation()
                                window.open(lanc.arquivo_detalhes_url!, '_blank')
                              }}
                              title="Baixar recibo/detalhes"
                              style={{
                                padding: '10px 12px',
                                backgroundColor: '#1a1a1a',
                                color: 'white',
                                border: 'none',
                                borderRadius: '6px',
                                cursor: 'pointer',
                                fontSize: '18px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                transition: 'all 0.2s',
                                minWidth: '44px'
                              }}
                              onMouseEnter={(e) => {
                                e.currentTarget.style.backgroundColor = '#000'
                                e.currentTarget.style.transform = 'scale(1.05)'
                              }}
                              onMouseLeave={(e) => {
                                e.currentTarget.style.backgroundColor = '#1a1a1a'
                                e.currentTarget.style.transform = 'scale(1)'
                              }}
                            >
                              📎
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Estatísticas */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
          gap: '20px',
          marginBottom: '30px'
        }}>
          {/* Card de Lançamentos Pendentes - Destacado */}
          <div style={{
            backgroundColor: lancamentosPendentes.length > 0 ? '#fff9e6' : 'white',
            padding: '30px',
            borderRadius: '8px',
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
            border: lancamentosPendentes.length > 0 ? '2px solid #ff9800' : 'none'
          }}>
            <h3 style={{ margin: '0 0 10px 0', color: '#666', fontSize: '14px' }}>
              📋 Lançamentos Pendentes
            </h3>
            <p style={{
              margin: 0,
              fontSize: '32px',
              fontWeight: 'bold',
              color: lancamentosPendentes.length > 0 ? '#ff9800' : '#333'
            }}>
              {lancamentosPendentes.length}
            </p>
            {lancamentosPendentes.length > 0 && (
              <p style={{ margin: '5px 0 0 0', fontSize: '12px', color: '#ff9800', fontWeight: '600' }}>
                ⚠️ Aguardando envio de nota
              </p>
            )}
          </div>

          <div style={{
            backgroundColor: 'white',
            padding: '30px',
            borderRadius: '8px',
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
          }}>
            <h3 style={{ margin: '0 0 10px 0', color: '#666', fontSize: '14px' }}>
              Notas Enviadas
            </h3>
            <p style={{ margin: 0, fontSize: '32px', fontWeight: 'bold', color: '#333' }}>
              {stats?.total_notas || 0}
            </p>
          </div>

          <div style={{
            backgroundColor: 'white',
            padding: '30px',
            borderRadius: '8px',
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
          }}>
            <h3 style={{ margin: '0 0 10px 0', color: '#666', fontSize: '14px' }}>
              Notas Aprovadas
            </h3>
            <p style={{ margin: 0, fontSize: '32px', fontWeight: 'bold', color: '#4caf50' }}>
              {stats?.notas_aprovadas || 0}
            </p>
          </div>

          <div style={{
            backgroundColor: 'white',
            padding: '30px',
            borderRadius: '8px',
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
          }}>
            <h3 style={{ margin: '0 0 10px 0', color: '#666', fontSize: '14px' }}>
              Total Recebido
            </h3>
            <p style={{ margin: 0, fontSize: '32px', fontWeight: 'bold', color: '#1a1a1a' }}>
              {formatMoeda(stats?.valor_total || 0)}
            </p>
          </div>
        </div>

      </Container>
    </>
  )
}
