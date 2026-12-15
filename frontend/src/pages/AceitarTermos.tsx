import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../services/supabase'
import { logout } from '../services/auth.service'
import { useAlert } from '../hooks/useAlert'

export function AceitarTermos() {
  const navigate = useNavigate()
  const { showSuccess, showError } = useAlert()
  const [chegouNoFinal, setChegouNoFinal] = useState(false)
  const [aceitando, setAceitando] = useState(false)
  const [conteudoHTML, setConteudoHTML] = useState<string>('')
  const [carregando, setCarregando] = useState(true)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    verificarAceite()
    carregarConteudo()
  }, [])

  // Detectar scroll
  function handleScroll() {
    if (!containerRef.current) return

    const { scrollTop, scrollHeight, clientHeight } = containerRef.current
    const scrolled = (scrollTop / (scrollHeight - clientHeight)) * 100

    // Habilita aceite quando chegar em 90% do documento
    if (scrolled >= 90) {
      setChegouNoFinal(true)
    }
  }

  async function verificarAceite() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      navigate('/login')
      return
    }

    const { data } = await supabase
      .from('usuarios')
      .select('termos_aceito_em, tipo_usuario')
      .eq('id', user.id)
      .single()

    // Se já aceitou, redireciona
    if (data?.termos_aceito_em) {
      if (data.tipo_usuario === 'entregador') {
        navigate('/entregador/dashboard')
      } else {
        navigate('/admin/dashboard')
      }
    }
  }

  async function carregarConteudo() {
    try {
      // Buscar conteúdo HTML do arquivo local
      const response = await fetch('/termos-entregador.html')

      if (!response.ok) {
        throw new Error('Arquivo não encontrado')
      }

      const texto = await response.text()
      setConteudoHTML(texto)
    } catch (error: any) {
      console.error('Erro ao carregar termos:', error)
      showError('Erro ao carregar documento')
    } finally {
      setCarregando(false)
    }
  }

  async function handleAceitar() {
    setAceitando(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Usuário não autenticado')

      // Registrar aceite
      const { error } = await supabase
        .from('usuarios')
        .update({ termos_aceito_em: new Date().toISOString() })
        .eq('id', user.id)

      if (error) throw error

      showSuccess('Termos aceitos com sucesso!', 'Bem-vindo')

      setTimeout(() => {
        navigate('/entregador/dashboard')
      }, 1500)
    } catch (error: any) {
      showError(error.message || 'Erro ao aceitar termos')
    } finally {
      setAceitando(false)
    }
  }

  async function handleRecusar() {
    if (confirm('Ao recusar os termos, você não poderá acessar o sistema. Deseja realmente recusar?')) {
      await logout()
      navigate('/login')
    }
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
            📋 Termos de Uso - Entregador
          </h1>
          <p style={{ margin: 0, fontSize: '14px', opacity: 0.95 }}>
            FAMÍLIA LIPPERT TRANSPORTES
          </p>
        </div>

        {/* Card com PDF */}
        <div style={{
          backgroundColor: 'white',
          borderRadius: '0 0 8px 8px',
          boxShadow: '0 4px 20px rgba(0,0,0,0.3)',
          overflow: 'hidden'
        }}>
          {/* Área do conteúdo scrollável */}
          <div
            ref={containerRef}
            onScroll={handleScroll}
            style={{
              height: '600px',
              backgroundColor: 'white',
              border: '2px solid #e0e0e0',
              borderLeft: 'none',
              borderRight: 'none',
              overflowY: 'auto',
              position: 'relative'
            }}
          >
            {carregando ? (
              <div style={{
                height: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#666'
              }}>
                <div>
                  <p style={{ margin: 0, fontSize: '16px' }}>Carregando documento...</p>
                </div>
              </div>
            ) : conteudoHTML ? (
              <div
                style={{
                  padding: '30px 40px',
                  lineHeight: '1.8',
                  color: '#333',
                  fontSize: '15px'
                }}
                dangerouslySetInnerHTML={{ __html: conteudoHTML }}
              />
            ) : (
              <div style={{
                height: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '40px',
                textAlign: 'center'
              }}>
                <div style={{
                  color: '#A71C3A',
                  backgroundColor: '#fff0f0',
                  borderRadius: '8px',
                  border: '2px solid #A71C3A',
                  padding: '30px',
                  maxWidth: '500px'
                }}>
                  <p style={{ margin: '0 0 10px 0', fontSize: '18px', fontWeight: 'bold' }}>
                    ⚠️ Documento não encontrado
                  </p>
                  <p style={{ margin: 0, fontSize: '14px' }}>
                    O arquivo <code>termos-entregador.html</code> não está disponível no bucket <code>documentos</code>.
                  </p>
                  <p style={{ margin: '10px 0 0 0', fontSize: '13px', opacity: 0.8 }}>
                    Entre em contato com o administrador.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Footer com botões */}
          <div style={{
            padding: '20px',
            backgroundColor: '#f8f9fa',
            borderTop: '2px solid #e0e0e0',
            display: 'flex',
            gap: '15px',
            justifyContent: 'flex-end',
            alignItems: 'center'
          }}>
            <button
              onClick={handleRecusar}
              disabled={aceitando}
              style={{
                padding: '12px 30px',
                backgroundColor: 'transparent',
                color: '#666',
                border: '2px solid #ddd',
                borderRadius: '6px',
                cursor: aceitando ? 'not-allowed' : 'pointer',
                fontSize: '14px',
                fontWeight: '600',
                opacity: aceitando ? 0.5 : 1
              }}
            >
              Recusar
            </button>
            <button
              onClick={handleAceitar}
              disabled={!chegouNoFinal || aceitando}
              style={{
                padding: '12px 30px',
                backgroundColor: chegouNoFinal && !aceitando ? '#28a745' : '#ccc',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                cursor: chegouNoFinal && !aceitando ? 'pointer' : 'not-allowed',
                fontSize: '14px',
                fontWeight: '600',
                opacity: chegouNoFinal && !aceitando ? 1 : 0.6,
                transition: 'all 0.3s'
              }}
            >
              {aceitando ? 'Registrando...' : chegouNoFinal ? '✓ Aceitar Termos' : '🔒 Aceitar Termos'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
