import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Header } from '../../components/layout/Header'
import { Container } from '../../components/layout/Container'
import { Card } from '../../components/common/Card'
import { Button } from '../../components/common/Button'
import { Loading } from '../../components/common/Loading'
import { StatusBadge } from '../../components/common/StatusBadge'
import { listarMinhasNotas } from '../../services/notas-fiscais.service'
import { formatMoeda, formatData } from '../../utils/formatters'
import type { NotaFiscal } from '../../types'

export function HistoricoNotas() {
  const navigate = useNavigate()
  const [notas, setNotas] = useState<NotaFiscal[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    carregarNotas()
  }, [])

  async function carregarNotas() {
    try {
      const data = await listarMinhasNotas()
      setNotas(data)
    } catch (error) {
      console.error('Erro ao carregar notas:', error)
      alert('Erro ao carregar notas')
    } finally {
      setLoading(false)
    }
  }

  if (loading) return <Loading message="Carregando notas..." />

  return (
    <>
      <Header />
      <Container>
        <div style={{ marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2>📋 Histórico de Notas Fiscais</h2>
          <Button onClick={() => navigate('/entregador/enviar-nota')}>
            + Enviar Nova Nota
          </Button>
        </div>

        {notas.length === 0 ? (
          <Card>
            <p style={{ textAlign: 'center', color: '#666', margin: 0 }}>
              Você ainda não enviou nenhuma nota fiscal.
            </p>
            <div style={{ textAlign: 'center', marginTop: '20px' }}>
              <Button onClick={() => navigate('/entregador/enviar-nota')}>
                Enviar Primeira Nota
              </Button>
            </div>
          </Card>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{
              width: '100%',
              backgroundColor: 'white',
              borderRadius: '8px',
              overflow: 'hidden',
              boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
              borderCollapse: 'collapse'
            }}>
              <thead>
                <tr style={{ backgroundColor: '#f8f9fa' }}>
                  <th style={{ padding: '15px', textAlign: 'left', borderBottom: '2px solid #dee2e6' }}>Protocolo</th>
                  <th style={{ padding: '15px', textAlign: 'left', borderBottom: '2px solid #dee2e6' }}>Número</th>
                  <th style={{ padding: '15px', textAlign: 'left', borderBottom: '2px solid #dee2e6' }}>Competência</th>
                  <th style={{ padding: '15px', textAlign: 'left', borderBottom: '2px solid #dee2e6' }}>Valor</th>
                  <th style={{ padding: '15px', textAlign: 'left', borderBottom: '2px solid #dee2e6' }}>Data Envio</th>
                  <th style={{ padding: '15px', textAlign: 'left', borderBottom: '2px solid #dee2e6' }}>Status</th>
                  <th style={{ padding: '15px', textAlign: 'center', borderBottom: '2px solid #dee2e6' }}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {notas.map((nota: any) => (
                  <tr key={nota.id} style={{ borderBottom: '1px solid #dee2e6' }}>
                    <td style={{ padding: '15px' }}>{nota.protocolo}</td>
                    <td style={{ padding: '15px' }}>{nota.numero_nota}</td>
                    <td style={{ padding: '15px' }}>{nota.competencia?.nome || '-'}</td>
                    <td style={{ padding: '15px', fontWeight: 'bold' }}>{formatMoeda(nota.valor)}</td>
                    <td style={{ padding: '15px' }}>{formatData(nota.created_at)}</td>
                    <td style={{ padding: '15px' }}>
                      <StatusBadge status={nota.status} />
                    </td>
                    <td style={{ padding: '15px', textAlign: 'center' }}>
                      <button
                        onClick={() => navigate(`/entregador/nota/${nota.id}`)}
                        style={{
                          padding: '6px 12px',
                          backgroundColor: '#1a1a1a',
                          color: 'white',
                          border: 'none',
                          borderRadius: '4px',
                          cursor: 'pointer',
                          fontSize: '14px'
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
      </Container>
    </>
  )
}
