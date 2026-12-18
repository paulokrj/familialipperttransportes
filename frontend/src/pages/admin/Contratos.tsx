import { useState, useEffect } from 'react'
import { Header } from '../../components/layout/Header'
import { Container } from '../../components/layout/Container'
import { LoadingScreen } from '../../components/common/LoadingScreen'
import {
  listarContratos,
  aprovarContrato,
  rejeitarContrato,
  getURLContratoAssinado,
  type EntregadorComContrato
} from '../../services/contratos.service'
import { formatCPFouCNPJ } from '../../utils/formatters'
import { useAlert } from '../../hooks/useAlert'

export function Contratos() {
  const { showSuccess, showError } = useAlert()
  const [contratos, setContratos] = useState<EntregadorComContrato[]>([])
  const [loading, setLoading] = useState(true)
  const [visualizando, setVisualizando] = useState<EntregadorComContrato | null>(null)
  const [contratoUrl, setContratoUrl] = useState<string>('')
  const [processando, setProcessando] = useState(false)
  const [justificativaRejeicao, setJustificativaRejeicao] = useState('')
  const [modalAprovarAberto, setModalAprovarAberto] = useState(false)
  const [modalRejeitarAberto, setModalRejeitarAberto] = useState(false)
  const [filtroStatus, setFiltroStatus] = useState<string>('')

  useEffect(() => {
    carregarContratos()
  }, [filtroStatus])

  async function carregarContratos() {
    try {
      const data = await listarContratos(filtroStatus || undefined)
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
    setModalAprovarAberto(false)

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

    setModalRejeitarAberto(false)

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
          <h2>📋 Contratos</h2>
          <p style={{ color: '#666', fontSize: '14px' }}>
            Gerencie todos os contratos de trabalho dos entregadores
          </p>
        </div>

        {/* Filtros */}
        <div style={{ marginBottom: '20px', display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          {[
            { value: '', label: 'Todos', color: '#1a1a1a' },
            { value: 'aguardando_aprovacao', label: 'Aguardando Aprovação', color: '#ff9800' },
            { value: 'aprovado', label: 'Aprovados', color: '#28a745' },
            { value: 'rejeitado', label: 'Rejeitados', color: '#dc3545' }
          ].map(filtro => (
            <button
              key={filtro.value}
              onClick={() => setFiltroStatus(filtro.value)}
              style={{
                padding: '8px 20px',
                backgroundColor: filtroStatus === filtro.value ? filtro.color : 'transparent',
                color: filtroStatus === filtro.value ? 'white' : filtro.color,
                border: `2px solid ${filtro.color}`,
                borderRadius: '20px',
                cursor: 'pointer',
                fontSize: '14px',
                fontWeight: '600',
                transition: 'all 0.2s'
              }}
            >
              {filtro.label}
            </button>
          ))}
        </div>

        <p style={{ color: '#666', fontSize: '14px', marginBottom: '15px' }}>
          Exibindo: <strong>{contratos.length}</strong> {contratos.length === 1 ? 'contrato' : 'contratos'}
        </p>

        {contratos.length === 0 ? (
          <div style={{
            backgroundColor: 'white',
            padding: '60px',
            borderRadius: '8px',
            textAlign: 'center',
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
          }}>
            <p style={{ fontSize: '48px', margin: '0 0 20px 0' }}>📋</p>
            <p style={{ margin: 0, fontSize: '16px', color: '#666' }}>
              Nenhum contrato encontrado{filtroStatus && ' com esse status'}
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
                  <th style={{ padding: '15px', textAlign: 'left', fontWeight: '600' }}>Data Envio</th>
                  <th style={{ padding: '15px', textAlign: 'center', fontWeight: '600' }}>Status</th>
                  <th style={{ padding: '15px', textAlign: 'center', fontWeight: '600' }}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {contratos.map(contrato => {
                  const getStatusBadge = (status: string) => {
                    const configs: Record<string, { label: string; color: string }> = {
                      aguardando_aprovacao: { label: 'Aguardando', color: '#ff9800' },
                      aprovado: { label: 'Aprovado', color: '#28a745' },
                      rejeitado: { label: 'Rejeitado', color: '#dc3545' },
                      pendente_assinatura: { label: 'Pendente', color: '#666' }
                    }
                    const config = configs[status] || { label: status, color: '#666' }
                    return (
                      <span style={{
                        display: 'inline-block',
                        padding: '4px 12px',
                        borderRadius: '12px',
                        fontSize: '12px',
                        fontWeight: 'bold',
                        color: 'white',
                        backgroundColor: config.color
                      }}>
                        {config.label}
                      </span>
                    )
                  }

                  return (
                    <tr key={contrato.id} style={{ borderBottom: '1px solid #dee2e6' }}>
                      <td style={{ padding: '15px' }}>{contrato.nome}</td>
                      <td style={{ padding: '15px' }}>{formatCPFouCNPJ(contrato.cpf)}</td>
                      <td style={{ padding: '15px' }}>{contrato.email}</td>
                      <td style={{ padding: '15px', fontSize: '13px' }}>{formatDataHora(contrato.contrato_assinado_em)}</td>
                      <td style={{ padding: '15px', textAlign: 'center' }}>
                        {getStatusBadge(contrato.contrato_status)}
                      </td>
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
                  )
                })}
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
              maxWidth: '1400px',
              height: '90vh',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
              overflow: 'hidden'
            }}>
              {/* Header */}
              <div style={{
                padding: '20px',
                borderBottom: '2px solid #e0e0e0',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexShrink: 0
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
              <div style={{
                flex: 1,
                overflow: 'auto',
                backgroundColor: '#525659',
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center'
              }}>
                <iframe
                  src={contratoUrl}
                  style={{
                    width: '100%',
                    height: '100%',
                    border: 'none',
                    backgroundColor: 'white'
                  }}
                  title="Contrato Assinado"
                />
              </div>

              {/* Footer com ações */}
              <div style={{
                padding: '20px',
                borderTop: '2px solid #e0e0e0',
                backgroundColor: '#f8f9fa',
                flexShrink: 0
              }}>
                {/* Status e informações adicionais */}
                {visualizando.contrato_status === 'aprovado' && (
                  <div style={{
                    backgroundColor: '#d4edda',
                    border: '1px solid #c3e6cb',
                    padding: '15px',
                    borderRadius: '6px',
                    marginBottom: '15px'
                  }}>
                    <p style={{ margin: 0, color: '#155724', fontWeight: 'bold' }}>
                      ✓ Contrato aprovado em {visualizando.contrato_aprovado_em ? formatDataHora(visualizando.contrato_aprovado_em) : '-'}
                    </p>
                  </div>
                )}

                {visualizando.contrato_status === 'rejeitado' && visualizando.contrato_justificativa_rejeicao && (
                  <div style={{
                    backgroundColor: '#f8d7da',
                    border: '1px solid #f5c6cb',
                    padding: '15px',
                    borderRadius: '6px',
                    marginBottom: '15px'
                  }}>
                    <p style={{ margin: '0 0 8px 0', color: '#721c24', fontWeight: 'bold' }}>
                      ❌ Contrato rejeitado
                    </p>
                    <p style={{ margin: 0, color: '#721c24', fontSize: '14px' }}>
                      <strong>Motivo:</strong> {visualizando.contrato_justificativa_rejeicao}
                    </p>
                  </div>
                )}

                {/* Ações baseadas no status */}
                {visualizando.contrato_status === 'aguardando_aprovacao' && (
                  <>
                    {/* Campo de justificativa apenas para aguardando */}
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
                        onClick={() => setModalRejeitarAberto(true)}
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
                        onClick={() => setModalAprovarAberto(true)}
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
                  </>
                )}

                {/* Botão de download para contratos aprovados */}
                {visualizando.contrato_status === 'aprovado' && (
                  <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                    <a
                      href={contratoUrl}
                      download={`contrato_${visualizando.nome.replace(/\s+/g, '_')}_assinado.pdf`}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        display: 'inline-block',
                        padding: '12px 30px',
                        backgroundColor: '#1a1a1a',
                        color: 'white',
                        textDecoration: 'none',
                        borderRadius: '6px',
                        fontSize: '14px',
                        fontWeight: '600'
                      }}
                    >
                      📥 Baixar Contrato Assinado
                    </a>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Modal de Confirmação - Aprovar */}
        {modalAprovarAberto && visualizando && (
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
            onClick={() => setModalAprovarAberto(false)}
          >
            <div
              style={{
                backgroundColor: 'white',
                borderRadius: '8px',
                padding: '30px',
                maxWidth: '500px',
                width: '90%',
                boxShadow: '0 4px 20px rgba(0,0,0,0.3)'
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <h3 style={{ margin: '0 0 15px 0', fontSize: '20px', color: '#333' }}>
                ✓ Confirmar Aprovação
              </h3>
              <p style={{ margin: '0 0 25px 0', fontSize: '15px', color: '#666' }}>
                Deseja realmente <strong>aprovar</strong> o contrato de <strong>{visualizando.nome}</strong>?
              </p>
              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                <button
                  onClick={() => setModalAprovarAberto(false)}
                  disabled={processando}
                  style={{
                    padding: '10px 20px',
                    backgroundColor: '#f0f0f0',
                    color: '#333',
                    border: 'none',
                    borderRadius: '4px',
                    cursor: processando ? 'not-allowed' : 'pointer',
                    fontWeight: '600',
                    fontSize: '14px'
                  }}
                >
                  Cancelar
                </button>
                <button
                  onClick={handleAprovar}
                  disabled={processando}
                  style={{
                    padding: '10px 20px',
                    backgroundColor: processando ? '#ccc' : '#28a745',
                    color: 'white',
                    border: 'none',
                    borderRadius: '4px',
                    cursor: processando ? 'not-allowed' : 'pointer',
                    fontWeight: '600',
                    fontSize: '14px'
                  }}
                >
                  {processando ? 'Processando...' : 'Sim, Aprovar'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal de Confirmação - Rejeitar */}
        {modalRejeitarAberto && visualizando && (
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
            onClick={() => setModalRejeitarAberto(false)}
          >
            <div
              style={{
                backgroundColor: 'white',
                borderRadius: '8px',
                padding: '30px',
                maxWidth: '500px',
                width: '90%',
                boxShadow: '0 4px 20px rgba(0,0,0,0.3)'
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <h3 style={{ margin: '0 0 15px 0', fontSize: '20px', color: '#333' }}>
                ❌ Confirmar Rejeição
              </h3>
              <p style={{ margin: '0 0 25px 0', fontSize: '15px', color: '#666' }}>
                Deseja realmente <strong style={{ color: '#dc3545' }}>rejeitar</strong> o contrato de <strong>{visualizando.nome}</strong>?
              </p>
              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                <button
                  onClick={() => setModalRejeitarAberto(false)}
                  disabled={processando}
                  style={{
                    padding: '10px 20px',
                    backgroundColor: '#f0f0f0',
                    color: '#333',
                    border: 'none',
                    borderRadius: '4px',
                    cursor: processando ? 'not-allowed' : 'pointer',
                    fontWeight: '600',
                    fontSize: '14px'
                  }}
                >
                  Cancelar
                </button>
                <button
                  onClick={handleRejeitar}
                  disabled={processando}
                  style={{
                    padding: '10px 20px',
                    backgroundColor: processando ? '#ccc' : '#dc3545',
                    color: 'white',
                    border: 'none',
                    borderRadius: '4px',
                    cursor: processando ? 'not-allowed' : 'pointer',
                    fontWeight: '600',
                    fontSize: '14px'
                  }}
                >
                  {processando ? 'Processando...' : 'Sim, Rejeitar'}
                </button>
              </div>
            </div>
          </div>
        )}
      </Container>
    </>
  )
}
