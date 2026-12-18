import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { getURLContratoOriginal } from '../services/contratos.service'
import { logout } from '../services/auth.service'
import { supabase } from '../services/supabase'
import { useAlert } from '../hooks/useAlert'

export function VisualizarContrato() {
  const navigate = useNavigate()
  const { showSuccess, showError } = useAlert()
  const [loading, setLoading] = useState(true)
  const [contratoUrl, setContratoUrl] = useState<string>('')
  const [cpf, setCpf] = useState<string>('')
  const [usuarioId, setUsuarioId] = useState<string>('')
  const [baixouContrato, setBaixouContrato] = useState(false)
  const [aceitando, setAceitando] = useState(false)

  useEffect(() => {
    carregarContrato()
  }, [])

  async function carregarContrato() {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        showError('Usuário não autenticado')
        navigate('/login')
        return
      }

      const { data: usuario } = await supabase
        .from('usuarios')
        .select('cpf, termos_aceito_em')
        .eq('id', user.id)
        .single()

      if (!usuario) {
        showError('Usuário não encontrado')
        return
      }

      // Se já aceitou os termos, redirecionar para dashboard
      if (usuario.termos_aceito_em) {
        navigate('/entregador/dashboard')
        return
      }

      setCpf(usuario.cpf)
      setUsuarioId(user.id)

      const url = await getURLContratoOriginal(usuario.cpf)
      setContratoUrl(url)
    } catch (error: any) {
      showError('Erro ao carregar contrato: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  function handleBaixarContrato() {
    setBaixouContrato(true)
    // O download é feito pelo link, apenas marcamos que o usuário clicou
  }

  async function handleAceitar() {
    if (!baixouContrato) {
      showError('Você precisa baixar o contrato antes de aceitar')
      return
    }

    setAceitando(true)
    try {
      // Atualizar termos_aceito_em
      const { error } = await supabase
        .from('usuarios')
        .update({ termos_aceito_em: new Date().toISOString() })
        .eq('id', usuarioId)

      if (error) throw error

      showSuccess('Contrato visualizado e aceito!', 'Aceite Registrado')

      // Aguardar um pouco e redirecionar para dashboard
      setTimeout(() => {
        navigate('/entregador/dashboard')
      }, 1500)
    } catch (error: any) {
      showError('Erro ao registrar aceite: ' + error.message)
    } finally {
      setAceitando(false)
    }
  }

  async function handleSair() {
    if (confirm('Deseja sair? Você precisará visualizar e aceitar o contrato no próximo acesso.')) {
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
          {/* Alerta de instrução */}
          <div style={{
            backgroundColor: '#d1ecf1',
            border: '1px solid #bee5eb',
            padding: '15px',
            textAlign: 'center'
          }}>
            <p style={{ margin: 0, color: '#0c5460', fontWeight: 'bold' }}>
              ℹ️ Leia o contrato atentamente, faça o download e clique em "Aceitar" para continuar
            </p>
          </div>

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

          {/* Ações */}
          <div style={{ padding: '30px', backgroundColor: '#f8f9fa' }}>
            <div style={{ display: 'flex', gap: '15px', justifyContent: 'center', alignItems: 'center', flexWrap: 'wrap' }}>
              {/* Botão Download */}
              <a
                href={contratoUrl}
                download="contrato_trabalho.pdf"
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleBaixarContrato}
                style={{
                  display: 'inline-block',
                  padding: '15px 40px',
                  backgroundColor: '#1a1a1a',
                  color: 'white',
                  textDecoration: 'none',
                  borderRadius: '6px',
                  fontWeight: '600',
                  fontSize: '16px',
                  transition: 'background-color 0.2s'
                }}
              >
                📥 Baixar Contrato
              </a>

              {/* Botão Aceitar */}
              <button
                onClick={handleAceitar}
                disabled={!baixouContrato || aceitando}
                style={{
                  padding: '15px 40px',
                  backgroundColor: baixouContrato && !aceitando ? '#28a745' : '#ccc',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: baixouContrato && !aceitando ? 'pointer' : 'not-allowed',
                  fontSize: '16px',
                  fontWeight: '600',
                  transition: 'background-color 0.2s'
                }}
              >
                {aceitando ? 'Registrando...' : baixouContrato ? '✓ Li e Aceito o Contrato' : '🔒 Baixe o Contrato Primeiro'}
              </button>
            </div>

            {!baixouContrato && (
              <p style={{
                margin: '15px 0 0 0',
                textAlign: 'center',
                color: '#856404',
                fontSize: '14px',
                fontWeight: 'bold'
              }}>
                ⚠️ Clique em "Baixar Contrato" para habilitar o botão de aceite
              </p>
            )}
          </div>

          {/* Footer com botão de sair */}
          <div style={{
            padding: '20px',
            backgroundColor: '#e9ecef',
            borderTop: '2px solid #dee2e6',
            textAlign: 'right'
          }}>
            <button
              onClick={handleSair}
              style={{
                padding: '10px 25px',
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
