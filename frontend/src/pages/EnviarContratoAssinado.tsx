import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { getContratoUsuarioLogado, uploadContratoAssinado } from '../services/contratos.service'
import { validarPDF } from '../services/storage.service'
import { useAlert } from '../hooks/useAlert'
import { Header } from '../components/layout/Header'
import { Container } from '../components/layout/Container'

export function EnviarContratoAssinado() {
  const navigate = useNavigate()
  const { showSuccess, showError } = useAlert()
  const [loading, setLoading] = useState(true)
  const [enviando, setEnviando] = useState(false)
  const [contratoInfo, setContratoInfo] = useState<any>(null)
  const [arquivoAssinado, setArquivoAssinado] = useState<File | null>(null)

  useEffect(() => {
    carregarStatus()
  }, [])

  async function carregarStatus() {
    try {
      const info = await getContratoUsuarioLogado()

      // Se já foi aprovado, redirecionar para dashboard
      if (info && info.contrato_status === 'aprovado') {
        navigate('/entregador/dashboard')
        return
      }

      setContratoInfo(info)
    } catch (error: any) {
      showError('Erro ao carregar status: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  function handleArquivoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (file) {
      const validacao = validarPDF(file)
      if (!validacao.valido) {
        showError(validacao.erro!, 'Arquivo Inválido')
        setArquivoAssinado(null)
        e.target.value = ''
        return
      }
      setArquivoAssinado(file)
    }
  }

  async function handleEnviar() {
    if (!arquivoAssinado) {
      showError('Selecione o contrato assinado')
      return
    }

    setEnviando(true)
    try {
      await uploadContratoAssinado(arquivoAssinado)
      showSuccess('Contrato enviado com sucesso! Aguarde a aprovação do gerente.', 'Contrato Enviado')

      // Recarregar para atualizar status
      setTimeout(() => {
        carregarStatus()
      }, 2000)
    } catch (error: any) {
      showError('Erro ao enviar contrato: ' + error.message)
    } finally {
      setEnviando(false)
    }
  }

  if (loading) {
    return (
      <>
        <Header />
        <Container>
          <p>Carregando...</p>
        </Container>
      </>
    )
  }

  return (
    <>
      <Header />
      <Container>
        <div style={{ maxWidth: '800px', margin: '0 auto' }}>
          <div style={{
            backgroundColor: '#A71C3A',
            color: 'white',
            padding: '20px',
            borderRadius: '8px 8px 0 0',
            textAlign: 'center'
          }}>
            <h1 style={{ margin: '0 0 5px 0', fontSize: '24px', fontWeight: '700' }}>
              📄 Enviar Contrato Assinado
            </h1>
            <p style={{ margin: 0, fontSize: '14px', opacity: 0.95 }}>
              Faça upload do seu contrato assinado
            </p>
          </div>

          <div style={{
            backgroundColor: 'white',
            borderRadius: '0 0 8px 8px',
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
            overflow: 'hidden'
          }}>
            {/* Status do contrato */}
            {contratoInfo?.contrato_status === 'aguardando_aprovacao' && (
              <div style={{
                backgroundColor: '#fff3cd',
                border: '1px solid #ffc107',
                padding: '20px',
                textAlign: 'center'
              }}>
                <p style={{ margin: 0, color: '#856404', fontWeight: 'bold', fontSize: '16px' }}>
                  ⏳ Seu contrato está aguardando aprovação do gerente
                </p>
                <p style={{ margin: '10px 0 0 0', color: '#856404', fontSize: '14px' }}>
                  Assim que for aprovado, você poderá enviar notas fiscais normalmente.
                </p>
              </div>
            )}

            {contratoInfo?.contrato_status === 'rejeitado' && (
              <div style={{
                backgroundColor: '#f8d7da',
                border: '1px solid #f5c6cb',
                padding: '20px',
                textAlign: 'center'
              }}>
                <p style={{ margin: '0 0 10px 0', color: '#721c24', fontWeight: 'bold', fontSize: '16px' }}>
                  ❌ Seu contrato foi rejeitado
                </p>
                <p style={{ margin: 0, color: '#721c24', fontSize: '14px' }}>
                  <strong>Motivo:</strong> {contratoInfo.contrato_justificativa_rejeicao}
                </p>
                <p style={{ margin: '10px 0 0 0', color: '#721c24', fontSize: '14px' }}>
                  Por favor, envie novamente o contrato assinado corretamente.
                </p>
              </div>
            )}

            {/* Instruções e Upload */}
            <div style={{ padding: '30px' }}>
              {contratoInfo?.contrato_status === 'pendente_assinatura' && (
                <>
                  <div style={{
                    backgroundColor: '#d1ecf1',
                    border: '1px solid #bee5eb',
                    padding: '15px',
                    borderRadius: '6px',
                    marginBottom: '20px'
                  }}>
                    <p style={{ margin: 0, color: '#0c5460', fontSize: '14px' }}>
                      ℹ️ <strong>Importante:</strong> Você visualizou e aceitou o contrato. Agora precisa enviar a versão assinada (impresso, assinado e escaneado em PDF).
                    </p>
                  </div>

                  <h3 style={{ margin: '0 0 15px 0', color: '#333' }}>
                    📝 Como proceder
                  </h3>
                  <ol style={{ marginBottom: '30px', lineHeight: '1.8', color: '#666' }}>
                    <li>Imprima o contrato que você visualizou anteriormente</li>
                    <li>Assine todas as páginas necessárias</li>
                    <li>Escaneie ou fotografe o contrato assinado em formato PDF</li>
                    <li>Faça o upload usando o formulário abaixo</li>
                    <li>Aguarde a aprovação do gerente para começar a enviar notas fiscais</li>
                  </ol>
                </>
              )}

              {/* Upload do Contrato Assinado */}
              {contratoInfo?.contrato_status !== 'aguardando_aprovacao' && (
                <div style={{
                  backgroundColor: '#f8f9fa',
                  padding: '25px',
                  borderRadius: '8px',
                  border: '2px dashed #A71C3A'
                }}>
                  <h4 style={{ margin: '0 0 15px 0', color: '#333', fontSize: '18px' }}>
                    📤 Selecione o Contrato Assinado (PDF)
                  </h4>
                  <input
                    type="file"
                    accept="application/pdf"
                    onChange={handleArquivoChange}
                    style={{
                      display: 'block',
                      width: '100%',
                      padding: '12px',
                      marginBottom: '15px',
                      border: '1px solid #ddd',
                      borderRadius: '4px',
                      fontSize: '14px',
                      boxSizing: 'border-box'
                    }}
                  />
                  {arquivoAssinado && (
                    <p style={{ margin: '0 0 15px 0', fontSize: '14px', color: '#28a745', fontWeight: 'bold' }}>
                      ✓ Arquivo selecionado: {arquivoAssinado.name}
                    </p>
                  )}
                  <button
                    onClick={handleEnviar}
                    disabled={!arquivoAssinado || enviando}
                    style={{
                      padding: '14px 35px',
                      backgroundColor: arquivoAssinado && !enviando ? '#28a745' : '#ccc',
                      color: 'white',
                      border: 'none',
                      borderRadius: '6px',
                      cursor: arquivoAssinado && !enviando ? 'pointer' : 'not-allowed',
                      fontSize: '16px',
                      fontWeight: '600'
                    }}
                  >
                    {enviando ? 'Enviando...' : '✓ Enviar Contrato Assinado'}
                  </button>
                </div>
              )}

              {contratoInfo?.contrato_status === 'aguardando_aprovacao' && (
                <div style={{ textAlign: 'center', padding: '20px' }}>
                  <button
                    onClick={() => navigate('/entregador/dashboard')}
                    style={{
                      padding: '12px 30px',
                      backgroundColor: '#1a1a1a',
                      color: 'white',
                      border: 'none',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      fontSize: '14px',
                      fontWeight: '600'
                    }}
                  >
                    Voltar ao Dashboard
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </Container>
    </>
  )
}
