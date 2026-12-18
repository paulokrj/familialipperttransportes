import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { logout, getUsuarioLogado } from '../../services/auth.service'
import { useAlert } from '../../hooks/useAlert'
import type { Usuario } from '../../types'

export function Header() {
  const navigate = useNavigate()
  const location = useLocation()
  const { showError } = useAlert()
  const [usuario, setUsuario] = useState<Usuario | null>(null)
  const [modalLogoutAberto, setModalLogoutAberto] = useState(false)

  useEffect(() => {
    carregarUsuario()
  }, [])

  async function carregarUsuario() {
    try {
      const user = await getUsuarioLogado()
      setUsuario(user)
    } catch (error) {
      console.error('Erro ao carregar usuário:', error)
    }
  }

  async function confirmarLogout() {
    try {
      await logout()
      window.location.href = '/'
    } catch (error) {
      showError('Erro ao fazer logout')
    }
  }

  const isAdmin = usuario?.tipo_usuario === 'admin' || usuario?.tipo_usuario === 'gerente'

  // Menu para admin/gerente
  const adminMenuItems = [
    { label: 'Dashboard', path: '/admin/dashboard', icon: '📊' },
    { label: 'Lançamentos', path: '/admin/lancamentos', icon: '💰' },
    { label: 'Usuários', path: '/admin/usuarios', icon: '👥' },
    { label: 'Competências', path: '/admin/competencias', icon: '📅' },
    { label: 'Aprovar Contratos', path: '/admin/aprovar-contratos', icon: '📋' },
    { label: 'Meus Dados', path: '/admin/meus-dados', icon: '👤' }
  ]

  // Menu para entregador (dinâmico baseado no status do contrato)
  const entregadorMenuItems = [
    { label: 'Dashboard', path: '/entregador/dashboard', icon: '📊' },
    { label: 'Histórico', path: '/entregador/historico', icon: '📋' },
    // Só mostra "Enviar Contrato" se não estiver aprovado
    ...(usuario?.contrato_status !== 'aprovado' ? [
      { label: 'Enviar Contrato', path: '/enviar-contrato-assinado', icon: '📄' }
    ] : []),
    { label: 'Meus Dados', path: '/entregador/meus-dados', icon: '👤' }
  ]

  const menuItems = isAdmin ? adminMenuItems : entregadorMenuItems

  return (
    <header style={{
      backgroundColor: '#1a1a1a',
      boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
      marginBottom: '30px',
      position: 'sticky',
      top: 0,
      zIndex: 1000
    }}>
      {/* Barra vermelha no topo */}
      <div style={{
        backgroundColor: '#A71C3A',
        padding: '8px 0',
        textAlign: 'center',
        fontSize: '13px',
        color: 'white',
        fontWeight: '500',
        letterSpacing: '0.5px'
      }}>
        PORTAL FAMÍLIA LIPPERT NFe - GESTÃO DE NOTAS FISCAIS
      </div>

      <div style={{
        maxWidth: '1400px',
        margin: '0 auto',
        padding: '0 20px'
      }}>
        {/* Top bar - Logo e Usuário */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '15px 0',
          borderBottom: '1px solid #333'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
            <h1 style={{
              margin: 0,
              fontSize: '22px',
              color: 'white',
              fontWeight: '700',
              letterSpacing: '0.5px'
            }}>
              Família Lippert <span style={{ color: '#A71C3A' }}>Transportes</span>
            </h1>
            {isAdmin && (
              <span style={{
                backgroundColor: '#A71C3A',
                color: 'white',
                padding: '4px 12px',
                borderRadius: '3px',
                fontSize: '11px',
                fontWeight: '700',
                letterSpacing: '1px'
              }}>
                {usuario?.tipo_usuario === 'gerente' ? 'GERENTE' : 'ADMIN'}
              </span>
            )}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
            <span style={{ color: '#ccc', fontSize: '14px' }}>
              Olá, <strong style={{ color: 'white' }}>{usuario?.nome}</strong>
            </span>
            <button
              onClick={() => setModalLogoutAberto(true)}
              style={{
                padding: '8px 20px',
                backgroundColor: '#A71C3A',
                color: 'white',
                border: 'none',
                borderRadius: '3px',
                cursor: 'pointer',
                fontWeight: '600',
                fontSize: '13px',
                transition: 'background-color 0.2s',
                letterSpacing: '0.5px'
              }}
              onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#8A1630'}
              onMouseOut={(e) => e.currentTarget.style.backgroundColor = '#A71C3A'}
            >
              SAIR
            </button>
          </div>
        </div>

        {/* Menu de navegação */}
        <nav style={{
          display: 'flex',
          gap: '0',
          padding: '0',
          overflowX: 'auto'
        }}>
          {menuItems.map(item => {
            const isActive = location.pathname === item.path
            return (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                style={{
                  padding: '14px 24px',
                  backgroundColor: isActive ? '#A71C3A' : 'transparent',
                  color: 'white',
                  border: 'none',
                  borderBottom: isActive ? '3px solid white' : '3px solid transparent',
                  cursor: 'pointer',
                  fontWeight: isActive ? '700' : '500',
                  fontSize: '13px',
                  whiteSpace: 'nowrap',
                  transition: 'all 0.2s',
                  letterSpacing: '0.5px',
                  textTransform: 'uppercase'
                }}
                onMouseOver={(e) => {
                  if (!isActive) {
                    e.currentTarget.style.backgroundColor = '#2a2a2a'
                  }
                }}
                onMouseOut={(e) => {
                  if (!isActive) {
                    e.currentTarget.style.backgroundColor = 'transparent'
                  }
                }}
              >
                <span style={{ marginRight: '8px' }}>{item.icon}</span>
                {item.label}
              </button>
            )
          })}
        </nav>
      </div>

      {/* Modal de Confirmação de Logout */}
      {modalLogoutAberto && (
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
          onClick={() => setModalLogoutAberto(false)}
        >
          <div
            style={{
              backgroundColor: 'white',
              borderRadius: '8px',
              padding: '30px',
              maxWidth: '400px',
              width: '90%',
              boxShadow: '0 4px 20px rgba(0,0,0,0.3)'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ margin: '0 0 15px 0', fontSize: '20px', color: '#333' }}>
              Confirmar Logout
            </h3>
            <p style={{ margin: '0 0 25px 0', fontSize: '15px', color: '#666' }}>
              Deseja realmente sair do sistema?
            </p>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button
                onClick={() => setModalLogoutAberto(false)}
                style={{
                  padding: '10px 20px',
                  backgroundColor: '#f0f0f0',
                  color: '#333',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  fontWeight: '600',
                  fontSize: '14px'
                }}
              >
                Cancelar
              </button>
              <button
                onClick={confirmarLogout}
                style={{
                  padding: '10px 20px',
                  backgroundColor: '#A71C3A',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  fontWeight: '600',
                  fontSize: '14px'
                }}
              >
                Sim, Sair
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  )
}
