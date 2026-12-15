import { useEffect, useState } from 'react'
import { getUsuarioLogado } from '../services/auth.service'
import { getDashboardAdmin } from '../services/dashboard.service'
import { getEstatisticasLancamentos } from '../services/lancamentos.service'
import { Header } from '../components/layout/Header'
import { Container } from '../components/layout/Container'
import { LoadingScreen } from '../components/common/LoadingScreen'
import { formatMoeda } from '../utils/formatters'
import type { Usuario } from '../types'

export function AdminDashboard() {
  const [usuario, setUsuario] = useState<Usuario | null>(null)
  const [dashboard, setDashboard] = useState<any>(null)
  const [lancamentos, setLancamentos] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    carregarUsuario()
  }, [])

  async function carregarUsuario() {
    try {
      const user = await getUsuarioLogado()
      setUsuario(user)
      const dash = await getDashboardAdmin()
      const lanc = await getEstatisticasLancamentos()
      setDashboard(dash)
      setLancamentos(lanc)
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
        <h2 style={{ marginBottom: '20px' }}>📊 Visão Geral</h2>

        {/* Cards de Estatísticas Gerais */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
          gap: '20px',
          marginBottom: '40px'
        }}>
          <div style={{
            backgroundColor: 'white',
            padding: '30px',
            borderRadius: '8px',
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
          }}>
            <h3 style={{ margin: '0 0 10px 0', color: '#666', fontSize: '14px' }}>
              Entregadores Ativos
            </h3>
            <p style={{ margin: 0, fontSize: '32px', fontWeight: 'bold', color: '#333' }}>
              {dashboard?.total_entregadores_ativos || 0}
            </p>
          </div>

          <div style={{
            backgroundColor: 'white',
            padding: '30px',
            borderRadius: '8px',
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
          }}>
            <h3 style={{ margin: '0 0 10px 0', color: '#666', fontSize: '14px' }}>
              Notas Aguardando
            </h3>
            <p style={{ margin: 0, fontSize: '32px', fontWeight: 'bold', color: '#ff9800' }}>
              {dashboard?.notas_aguardando || 0}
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
              {formatMoeda(dashboard?.total_financeiro_recebido || 0)}
            </p>
          </div>
        </div>

        {/* Cards de Lançamentos */}
        <h2 style={{ marginBottom: '20px' }}>💰 Lançamentos</h2>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '15px',
          marginBottom: '40px'
        }}>
          <div style={{
            backgroundColor: 'white',
            padding: '20px',
            borderRadius: '8px',
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
            borderLeft: '4px solid #ff9800'
          }}>
            <h4 style={{ margin: '0 0 8px 0', color: '#666', fontSize: '13px' }}>
              Aguardando Nota
            </h4>
            <p style={{ margin: 0, fontSize: '24px', fontWeight: 'bold', color: '#ff9800' }}>
              {lancamentos?.aguardando_nota || 0}
            </p>
            <p style={{ margin: '5px 0 0 0', fontSize: '12px', color: '#999' }}>
              {formatMoeda(lancamentos?.valor_total_aguardando || 0)}
            </p>
          </div>

          <div style={{
            backgroundColor: 'white',
            padding: '20px',
            borderRadius: '8px',
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
            borderLeft: '4px solid #666'
          }}>
            <h4 style={{ margin: '0 0 8px 0', color: '#666', fontSize: '13px' }}>
              Nota Enviada
            </h4>
            <p style={{ margin: 0, fontSize: '24px', fontWeight: 'bold', color: '#666' }}>
              {lancamentos?.nota_enviada || 0}
            </p>
          </div>

          <div style={{
            backgroundColor: 'white',
            padding: '20px',
            borderRadius: '8px',
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
            borderLeft: '4px solid #4caf50'
          }}>
            <h4 style={{ margin: '0 0 8px 0', color: '#666', fontSize: '13px' }}>
              Aprovados
            </h4>
            <p style={{ margin: 0, fontSize: '24px', fontWeight: 'bold', color: '#4caf50' }}>
              {lancamentos?.aprovados || 0}
            </p>
            <p style={{ margin: '5px 0 0 0', fontSize: '12px', color: '#999' }}>
              {formatMoeda(lancamentos?.valor_total_aprovado || 0)}
            </p>
          </div>

          <div style={{
            backgroundColor: 'white',
            padding: '20px',
            borderRadius: '8px',
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
            borderLeft: '4px solid #9c27b0'
          }}>
            <h4 style={{ margin: '0 0 8px 0', color: '#666', fontSize: '13px' }}>
              Pagos
            </h4>
            <p style={{ margin: 0, fontSize: '24px', fontWeight: 'bold', color: '#9c27b0' }}>
              {lancamentos?.pagos || 0}
            </p>
            <p style={{ margin: '5px 0 0 0', fontSize: '12px', color: '#999' }}>
              {formatMoeda(lancamentos?.valor_total_pago || 0)}
            </p>
          </div>
        </div>

      </Container>
    </>
  )
}
