import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Header } from '../../components/layout/Header'
import { Container } from '../../components/layout/Container'
import { Card } from '../../components/common/Card'
import { Button } from '../../components/common/Button'
import { Loading } from '../../components/common/Loading'
import { StatusBadge } from '../../components/common/StatusBadge'
import { buscarNotaPorId } from '../../services/notas-fiscais.service'
import { downloadArquivo } from '../../services/storage.service'
import { formatMoeda, formatData, formatDataHora } from '../../utils/formatters'

export function DetalhesNota() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [nota, setNota] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (id) carregarNota(id)
  }, [id])

  async function carregarNota(notaId: string) {
    try {
      const data = await buscarNotaPorId(notaId)
      setNota(data)
    } catch (error) {
      alert('Erro ao carregar nota')
      navigate('/entregador/historico')
    } finally {
      setLoading(false)
    }
  }

  if (loading) return <Loading message="Carregando nota..." />
  if (!nota) return null

  return (
    <>
      <Header />
      <Container>
        <Button
          variant="secondary"
          onClick={() => navigate('/entregador/historico')}
          style={{ marginBottom: '20px' }}
        >
          ← Voltar
        </Button>

        <Card title="📄 Detalhes da Nota Fiscal">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
            <div>
              <strong>Protocolo:</strong>
              <p>{nota.protocolo}</p>
            </div>
            <div>
              <strong>Número da Nota:</strong>
              <p>{nota.numero_nota}</p>
            </div>
            <div>
              <strong>Valor:</strong>
              <p style={{ fontSize: '20px', fontWeight: 'bold', color: '#1a1a1a' }}>
                {formatMoeda(nota.valor)}
              </p>
            </div>
            <div>
              <strong>Data de Emissão:</strong>
              <p>{formatData(nota.data_emissao)}</p>
            </div>
            <div>
              <strong>Competência:</strong>
              <p>{nota.competencia?.nome || '-'}</p>
            </div>
            <div>
              <strong>Status:</strong>
              <p><StatusBadge status={nota.status} /></p>
            </div>
            <div>
              <strong>Data de Envio:</strong>
              <p>{formatDataHora(nota.created_at)}</p>
            </div>
            {nota.data_aprovacao && (
              <div>
                <strong>Data de Aprovação:</strong>
                <p>{formatDataHora(nota.data_aprovacao)}</p>
              </div>
            )}
            {nota.data_pagamento && (
              <div>
                <strong>Data de Pagamento:</strong>
                <p>{formatDataHora(nota.data_pagamento)}</p>
              </div>
            )}
            {nota.valor_pago && (
              <div>
                <strong>Valor Pago:</strong>
                <p style={{ fontSize: '18px', fontWeight: 'bold', color: '#28a745' }}>
                  {formatMoeda(nota.valor_pago)}
                </p>
              </div>
            )}
          </div>

          {nota.justificativa_rejeicao && (
            <div style={{
              marginTop: '20px',
              padding: '15px',
              backgroundColor: '#fff3cd',
              border: '1px solid #ffc107',
              borderRadius: '4px'
            }}>
              <strong style={{ color: '#856404' }}>⚠️ Motivo da Rejeição:</strong>
              <p style={{ margin: '10px 0 0 0', color: '#856404' }}>
                {nota.justificativa_rejeicao}
              </p>
            </div>
          )}

          <div style={{ marginTop: '30px', display: 'flex', gap: '10px' }}>
            <Button onClick={() => downloadArquivo('notas-fiscais', nota.pdf_url!)}>
              📥 Baixar PDF
            </Button>
            {nota.xml_url && (
              <Button
                variant="secondary"
                onClick={() => downloadArquivo('notas-fiscais', nota.xml_url!)}
              >
                📥 Baixar XML
              </Button>
            )}
          </div>
        </Card>
      </Container>
    </>
  )
}
