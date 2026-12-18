import { useState, useEffect } from 'react'
import { Header } from '../../components/layout/Header'
import { Container } from '../../components/layout/Container'
import { LoadingScreen } from '../../components/common/LoadingScreen'
import {
  listarContratosAguardandoAprovacao,
  aprovarContrato,
  rejeitarContrato,
  getURLContratoAssinado,
  type EntregadorComContrato
} from '../../services/contratos.service'
import { formatCPFouCNPJ } from '../../utils/formatters'
import { useAlert } from '../../hooks/useAlert'

export function AprovarContratos() {
  const { showSuccess, showError } = useAlert()
  const [contratos, setContratos] = useState<EntregadorComContrato[]>([])
  const [loading, setLoading] = useState(true)
  const [visualizando, setVisualizando] = useState<EntregadorComContrato | null>(null)
  const [contratoUrl, setContratoUrl] = useState<string>('')
  const [processando, setProcessando] = useState(false)
  const [justificativaRejeicao, setJustificativaRejeicao] = useState('')

  useEffect(() => {
    carregarContratos()
  }, [])

  async function carregarContratos() {
    try {
      const data = await listarContratosAguardandoAprovacao()
      setContratos(data)
    } catch (error: any) {
      showError('Erro ao carregar contratos: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  async function visualizarContrato(contrato: EntregadorComContrato) {
    try {
      const url = await getURLContratoAssinado(contrato.cpf)
      setContratoUrl(url)
      setVisualizando(contrato)
      setJustificativaRejeicao('')
    } catch (error: any) {
      showError('Erro ao carregar contrato: ' + error.message)
    }
  }

  async function handleAprovar() {
    if (!visualizando) return

    if (!confirm(`Confirma a aprovação do contrato de ${visualizando.nome}?`)) {
      return
    }

    setProcessando(true)
    try {
      await aprovarContrato(visualizando.id, visualizando.cpf)
      showSuccess('Contrato aprovado com sucesso!', 'Aprovação Concluída')
      setVisualizando(null)
      carregarContratos()
    } catch (error: any) {
      showError('Erro ao aprovar contrato: ' + error.message)
    } finally {
      setProcessando(false)
    }
  }

  async function handleRejeitar() {
    if (!visualizando) return

    if (!justificativaRejeicao.trim()) {
      showError('Informe o motivo da rejeição')
      return
    }

    if (!confirm(`Confirma a rejeição do contrato de ${visualizando.nome}?`)) {
      return
    }

    setProcessando(true)
    try {
      await rejeitarContrato(visualizando.id, visualizando.cpf, justificativaRejeicao)
      showSuccess('Contrato rejeitado', 'Rejeição Registrada')
      setVisualizando(null)
      carregarContratos()
    } catch (error: any) {
      showError('Erro ao rejeitar contrato: ' + error.message)
    } finally {
      setProcessando(false)
    }
  }

  function formatDataHora(data: string): string {
    return new Date(data).toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  if (loading) return <LoadingScreen />

  return (
    <>
      <Header />
      <Container>
        <div style={{ marginBottom: '20px' }}>
          <h2>📋 Aprovar Contratos</h2>
          <p style={{ color: '#666', fontSize: '14px' }}>
            Contratos assinados aguardando aprovação: <strong>{contratos.length}</strong>
          </p>
        </div>

        {contratos.length === 0 ? (
          <div style={{
            backgroundColor: 'white',
            padding: '60px',
            borderRadius: '8px',
            textAlign: 'center',
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
          }}>
            <p style={{ fontSize: '48px', margin: '0 0 20px 0' }}>✅</p>
            <p style={{ margin: 0, fontSize: '16px', color: '#666' }}>
              Não há contratos aguardando aprovação
            </p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto', backgroundColor: 'white', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ backgroundColor: '#f8f9fa', borderBottom: '2px solid #dee2e6' }}>
                  <th style={{ padding: '15px', textAlign: 'left', fontWeight: '600' }}>Nome</th>
                  <th style={{ padding: '15px', textAlign: 'left', fontWeight: '600' }}>CPF/CNPJ</th>
                  <th style={{ padding: '15px', textAlign: 'left', fontWeight: '600' }}>Email</th>
                  <th style={{ padding: '15px', textAlign: 'left', fontWeight: '600' }}>Data de Envio</th>
                  <th style={{ padding: '15px', textAlign: 'center', fontWeight: '600' }}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {contratos.map(contrato => (
                  <tr key={contrato.id} style={{ borderBottom: '1px solid #dee2e6' }}>
                    <td style={{ padding: '15px' }}>{contrato.nome}</td>
                    <td style={{ padding: '15px' }}>{formatCPFouCNPJ(contrato.cpf)}</td>
                    <td style={{ padding: '15px' }}>{contrato.email}</td>
                    <td style={{ padding: '15px' }}>{formatDataHora(contrato.contrato_assinado_em)}</td>
                    <td style={{ padding: '15px', textAlign: 'center' }}>
                      <button
                        onClick={() => visualizarContrato(contrato)}
                        style={{
                          padding: '8px 16px',
                          backgroundColor: '#A71C3A',
                          color: 'white',
                          border: 'none',
                          borderRadius: '6px',
                          cursor: 'pointer',
                          fontSize: '14px',
                          fontWeight: '600'
                        }}
                      >
                        📄 Visualizar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Modal de Visualização */}
        {visualizando && (
          <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0,0,0,0.7)',
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px'
          }}>
            <div style={{
              backgroundColor: 'white',
              borderRadius: '8px',
              width: '100%',
              maxWidth: '1000px',
              maxHeight: '90vh',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '0 8px 32px rgba(0,0,0,0.3)'
            }}>
              {/* Header */}
              <div style={{
                padding: '20px',
                borderBottom: '2px solid #e0e0e0',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}>
                <div>
                  <h3 style={{ margin: '0 0 5px 0' }}>Contrato de {visualizando.nome}</h3>
                  <p style={{ margin: 0, fontSize: '14px', color: '#666' }}>
                    CPF: {formatCPFouCNPJ(visualizando.cpf)} | Enviado em: {formatDataHora(visualizando.contrato_assinado_em)}
                  </p>
                </div>
                <button
                  onClick={() => setVisualizando(null)}
                  style={{
                    backgroundColor: 'transparent',
                    border: 'none',
                    fontSize: '24px',
                    cursor: 'pointer',
                    color: '#666'
                  }}
                >
                  ✕
                </button>
              </div>

              {/* Visualizador de PDF */}
              <div style={{ flex: 1, overflow: 'hidden' }}>
                <iframe
                  src={contratoUrl}
                  style={{ width: '100%', height: '100%', border: 'none' }}
                  title="Contrato Assinado"
                />
              </div>

              {/* Footer com ações */}
              <div style={{
                padding: '20px',
                borderTop: '2px solid #e0e0e0',
                backgroundColor: '#f8f9fa'
              }}>
                {/* Campo de justificativa */}
                <div style={{ marginBottom: '15px' }}>
                  <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold', fontSize: '14px' }}>
                    Justificativa de Rejeição (obrigatória para rejeitar)
                  </label>
                  <textarea
                    value={justificativaRejeicao}
                    onChange={(e) => setJustificativaRejeicao(e.target.value)}
                    placeholder="Descreva o motivo da rejeição..."
                    style={{
                      width: '100%',
                      padding: '10px',
                      border: '1px solid #ddd',
                      borderRadius: '4px',
                      fontSize: '14px',
                      minHeight: '80px',
                      resize: 'vertical',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>

                <div style={{ display: 'flex', gap: '15px', justifyContent: 'flex-end' }}>
                  <button
                    onClick={handleRejeitar}
                    disabled={processando || !justificativaRejeicao.trim()}
                    style={{
                      padding: '12px 30px',
                      backgroundColor: processando || !justificativaRejeicao.trim() ? '#ccc' : '#dc3545',
                      color: 'white',
                      border: 'none',
                      borderRadius: '6px',
                      cursor: processando || !justificativaRejeicao.trim() ? 'not-allowed' : 'pointer',
                      fontSize: '14px',
                      fontWeight: '600'
                    }}
                  >
                    {processando ? 'Processando...' : '❌ Rejeitar'}
                  </button>
                  <button
                    onClick={handleAprovar}
                    disabled={processando}
                    style={{
                      padding: '12px 30px',
                      backgroundColor: processando ? '#ccc' : '#28a745',
                      color: 'white',
                      border: 'none',
                      borderRadius: '6px',
                      cursor: processando ? 'not-allowed' : 'pointer',
                      fontSize: '14px',
                      fontWeight: '600'
                    }}
                  >
                    {processando ? 'Processando...' : '✓ Aprovar'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </Container>
    </>
  )
}
