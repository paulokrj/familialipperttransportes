import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { getContratoUsuarioLogado, uploadContratoAssinado, getURLContratoOriginal } from '../services/contratos.service'
import { validarPDF } from '../services/storage.service'
import { logout } from '../services/auth.service'
import { supabase } from '../services/supabase'
import { useAlert } from '../hooks/useAlert'

export function EnviarContratoAssinado() {
  const navigate = useNavigate()
  const { showSuccess, showError } = useAlert()
  const [loading, setLoading] = useState(true)
  const [enviando, setEnviando] = useState(false)
  const [contratoInfo, setContratoInfo] = useState<any>(null)
  const [contratoUrl, setContratoUrl] = useState<string>('')
  const [arquivoAssinado, setArquivoAssinado] = useState<File | null>(null)
  const [cpf, setCpf] = useState<string>('')

  useEffect(() => {
    carregarContrato()
  }, [])

  async function carregarContrato() {
    try {
      // Buscar CPF do usuário logado
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        showError('Usuário não autenticado')
        navigate('/login')
        return
      }

      const { data: usuario } = await supabase
        .from('usuarios')
        .select('cpf')
        .eq('id', user.id)
        .single()

      if (!usuario) {
        showError('Usuário não encontrado')
        return
      }

      setCpf(usuario.cpf)

      const info = await getContratoUsuarioLogado()

      // Se já foi aprovado, redirecionar para dashboard
      if (info && info.contrato_status === 'aprovado') {
        navigate('/entregador/dashboard')
        return
      }

      setContratoInfo(info)

      // Buscar URL assinada para visualizar o PDF original
      const url = await getURLContratoOriginal(usuario.cpf)
      setContratoUrl(url)
    } catch (error: any) {
      showError('Erro ao carregar contrato: ' + error.message)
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
        window.location.reload()
      }, 2000)
    } catch (error: any) {
      showError('Erro ao enviar contrato: ' + error.message)
    } finally {
      setEnviando(false)
    }
  }

  async function handleSair() {
    if (confirm('Deseja sair? Você precisará enviar o contrato assinado no próximo acesso.')) {
      await logout()
      navigate('/login')
    }
  }

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <p>Carregando contrato...</p>
      </div>
    )
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #1a1a1a 0%, #3a3a3a 100%)',
      padding: '20px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center'
    }}>
      <div style={{ width: '100%', maxWidth: '900px' }}>
        {/* Header */}
        <div style={{
          backgroundColor: '#A71C3A',
          color: 'white',
          padding: '20px',
          borderRadius: '8px 8px 0 0',
          textAlign: 'center'
        }}>
          <h1 style={{ margin: '0 0 5px 0', fontSize: '24px', fontWeight: '700' }}>
            📄 Contrato de Trabalho
          </h1>
          <p style={{ margin: 0, fontSize: '14px', opacity: 0.95 }}>
            FAMÍLIA LIPPERT TRANSPORTES
          </p>
        </div>

        <div style={{
          backgroundColor: 'white',
          borderRadius: '0 0 8px 8px',
          boxShadow: '0 4px 20px rgba(0,0,0,0.3)',
          overflow: 'hidden'
        }}>
          {/* Status do contrato */}
          {contratoInfo?.contrato_status === 'aguardando_aprovacao' && (
            <div style={{
              backgroundColor: '#fff3cd',
              border: '1px solid #ffc107',
              padding: '15px',
              textAlign: 'center'
            }}>
              <p style={{ margin: 0, color: '#856404', fontWeight: 'bold' }}>
                ⏳ Seu contrato está aguardando aprovação do gerente
              </p>
            </div>
          )}

          {contratoInfo?.contrato_status === 'rejeitado' && (
            <div style={{
              backgroundColor: '#f8d7da',
              border: '1px solid #f5c6cb',
              padding: '15px',
              textAlign: 'center'
            }}>
              <p style={{ margin: '0 0 10px 0', color: '#721c24', fontWeight: 'bold' }}>
                ❌ Seu contrato foi rejeitado
              </p>
              <p style={{ margin: 0, color: '#721c24', fontSize: '14px' }}>
                Motivo: {contratoInfo.contrato_justificativa_rejeicao}
              </p>
              <p style={{ margin: '10px 0 0 0', color: '#721c24', fontSize: '14px' }}>
                Por favor, envie novamente o contrato assinado corretamente.
              </p>
            </div>
          )}

          {/* Visualizador do PDF */}
          <div style={{
            height: '600px',
            backgroundColor: 'white',
            border: '2px solid #e0e0e0',
            borderLeft: 'none',
            borderRight: 'none'
          }}>
            {contratoUrl ? (
              <iframe
                src={contratoUrl}
                style={{ width: '100%', height: '100%', border: 'none' }}
                title="Contrato de Trabalho"
              />
            ) : (
              <div style={{
                height: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#666'
              }}>
                <p>Carregando contrato...</p>
              </div>
            )}
          </div>

          {/* Instruções e Upload */}
          <div style={{ padding: '30px' }}>
            <h3 style={{ margin: '0 0 15px 0', color: '#333' }}>
              📝 Instruções
            </h3>
            <ol style={{ marginBottom: '30px', lineHeight: '1.8', color: '#666' }}>
              <li>Leia atentamente todo o contrato acima</li>
              <li>Faça o download usando o botão abaixo</li>
              <li>Imprima o contrato e assine todas as páginas necessárias</li>
              <li>Escaneie ou fotografe o contrato assinado (em PDF)</li>
              <li>Faça o upload do arquivo assinado usando o formulário abaixo</li>
              <li>Aguarde a aprovação do gerente para começar a enviar notas fiscais</li>
            </ol>

            {/* Botão de Download */}
            <div style={{ marginBottom: '30px' }}>
              <a
                href={contratoUrl}
                download="contrato_trabalho.pdf"
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: 'inline-block',
                  padding: '12px 30px',
                  backgroundColor: '#1a1a1a',
                  color: 'white',
                  textDecoration: 'none',
                  borderRadius: '6px',
                  fontWeight: '600',
                  fontSize: '14px'
                }}
              >
                📥 Baixar Contrato
              </a>
            </div>

            {/* Upload do Contrato Assinado */}
            {contratoInfo?.contrato_status !== 'aguardando_aprovacao' && (
              <div style={{
                backgroundColor: '#f8f9fa',
                padding: '20px',
                borderRadius: '8px',
                border: '2px dashed #A71C3A'
              }}>
                <h4 style={{ margin: '0 0 15px 0', color: '#333' }}>
                  📤 Enviar Contrato Assinado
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
                    fontSize: '14px'
                  }}
                />
                {arquivoAssinado && (
                  <p style={{ margin: '0 0 15px 0', fontSize: '14px', color: '#28a745' }}>
                    ✓ Arquivo selecionado: {arquivoAssinado.name}
                  </p>
                )}
                <button
                  onClick={handleEnviar}
                  disabled={!arquivoAssinado || enviando}
                  style={{
                    padding: '12px 30px',
                    backgroundColor: arquivoAssinado && !enviando ? '#28a745' : '#ccc',
                    color: 'white',
                    border: 'none',
                    borderRadius: '6px',
                    cursor: arquivoAssinado && !enviando ? 'pointer' : 'not-allowed',
                    fontSize: '14px',
                    fontWeight: '600'
                  }}
                >
                  {enviando ? 'Enviando...' : '✓ Enviar Contrato Assinado'}
                </button>
              </div>
            )}
          </div>

          {/* Footer com botão de sair */}
          <div style={{
            padding: '20px',
            backgroundColor: '#f8f9fa',
            borderTop: '2px solid #e0e0e0',
            textAlign: 'right'
          }}>
            <button
              onClick={handleSair}
              style={{
                padding: '12px 30px',
                backgroundColor: 'transparent',
                color: '#666',
                border: '2px solid #ddd',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '14px',
                fontWeight: '600'
              }}
            >
              Sair
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
