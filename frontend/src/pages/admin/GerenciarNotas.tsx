import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Header } from '../../components/layout/Header'
import { Container } from '../../components/layout/Container'
import { StatusBadge } from '../../components/common/StatusBadge'
import { Modal } from '../../components/common/Modal'
import { Button } from '../../components/common/Button'
import { LoadingScreen } from '../../components/common/LoadingScreen'
import { listarTodasNotas, aprovarNota, rejeitarNota } from '../../services/notas-fiscais.service'
import { formatMoeda, formatData } from '../../utils/formatters'

export function GerenciarNotas() {
  const navigate = useNavigate()
  const [notas, setNotas] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [modalRejeitar, setModalRejeitar] = useState(false)
  const [notaSelecionada, setNotaSelecionada] = useState<any>(null)
  const [justificativa, setJustificativa] = useState('')

  useEffect(() => {
    carregarNotas()
  }, [])

  async function carregarNotas() {
    try {
      const data = await listarTodasNotas()
      setNotas(data)
    } catch (error) {
      alert('Erro ao carregar notas')
    } finally {
      setLoading(false)
    }
  }

  async function handleAprovar(id: string) {
    if (confirm('Aprovar esta nota fiscal?')) {
      try {
        await aprovarNota(id)
        alert('Nota aprovada!')
        carregarNotas()
      } catch (error) {
        alert('Erro ao aprovar nota')
      }
    }
  }

  async function handleRejeitar() {
    if (!justificativa.trim()) {
      alert('Justificativa é obrigatória')
      return
    }
    try {
      await rejeitarNota(notaSelecionada.id, justificativa)
      alert('Nota rejeitada')
      setModalRejeitar(false)
      setJustificativa('')
      carregarNotas()
    } catch (error) {
      alert('Erro ao rejeitar nota')
    }
  }

  if (loading) return <LoadingScreen />

  return (
    <>
      <Header />
      <Container>
        <h2 style={{ marginBottom: '20px' }}>📄 Gerenciar Notas Fiscais</h2>

        <div style={{ overflowX: 'auto', backgroundColor: 'white', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ backgroundColor: '#f8f9fa', borderBottom: '2px solid #dee2e6' }}>
                <th style={{ padding: '15px', textAlign: 'left' }}>Protocolo</th>
                <th style={{ padding: '15px', textAlign: 'left' }}>Entregador</th>
                <th style={{ padding: '15px', textAlign: 'left' }}>Número</th>
                <th style={{ padding: '15px', textAlign: 'left' }}>Valor</th>
                <th style={{ padding: '15px', textAlign: 'center' }}>Status</th>
                <th style={{ padding: '15px', textAlign: 'center' }}>Ações</th>
              </tr>
            </thead>
            <tbody>
              {notas.map(nota => (
                <tr key={nota.id} style={{ borderBottom: '1px solid #dee2e6' }}>
                  <td style={{ padding: '15px' }}>{nota.protocolo}</td>
                  <td style={{ padding: '15px' }}>{nota.entregador?.nome || '-'}</td>
                  <td style={{ padding: '15px' }}>{nota.numero_nota}</td>
                  <td style={{ padding: '15px', fontWeight: 'bold' }}>{formatMoeda(nota.valor)}</td>
                  <td style={{ padding: '15px', textAlign: 'center' }}>
                    <StatusBadge status={nota.status} />
                  </td>
                  <td style={{ padding: '15px', textAlign: 'center', display: 'flex', gap: '5px', justifyContent: 'center' }}>
                    {nota.status === 'aguardando_conferencia' && (
                      <>
                        <button onClick={() => handleAprovar(nota.id)} style={{ padding: '6px 12px', backgroundColor: '#28a745', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>
                          Aprovar
                        </button>
                        <button onClick={() => { setNotaSelecionada(nota); setModalRejeitar(true) }} style={{ padding: '6px 12px', backgroundColor: '#dc3545', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>
                          Rejeitar
                        </button>
                      </>
                    )}
                    <button onClick={() => navigate(`/admin/nota/${nota.id}`)} style={{ padding: '6px 12px', backgroundColor: '#1a1a1a', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>
                      Ver
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <Modal isOpen={modalRejeitar} onClose={() => setModalRejeitar(false)} title="Rejeitar Nota">
          <p><strong>Nota:</strong> {notaSelecionada?.numero_nota}</p>
          <p><strong>Entregador:</strong> {notaSelecionada?.entregador?.nome}</p>
          <div style={{ marginTop: '20px' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>
              Justificativa da Rejeição *
            </label>
            <textarea
              value={justificativa}
              onChange={(e) => setJustificativa(e.target.value)}
              rows={4}
              required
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
          <div style={{ marginTop: '20px' }}>
            <Button variant="danger" onClick={handleRejeitar} fullWidth>
              Confirmar Rejeição
            </Button>
          </div>
        </Modal>
      </Container>
    </>
  )
}
