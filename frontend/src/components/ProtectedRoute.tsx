import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { getUsuarioLogado } from '../services/auth.service'
import { LoadingScreen } from './common/LoadingScreen'
import type { Usuario } from '../types'

interface ProtectedRouteProps {
  children: React.ReactNode
  requiredRole?: 'admin' | 'entregador'
}

export function ProtectedRoute({ children, requiredRole }: ProtectedRouteProps) {
  const [usuario, setUsuario] = useState<Usuario | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    verificarAutenticacao()
  }, [])

  async function verificarAutenticacao() {
    try {
      const user = await getUsuarioLogado()
      setUsuario(user)
    } catch (error) {
      console.error('Erro ao verificar autenticação:', error)
      setUsuario(null)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return <LoadingScreen />
  }

  // Não está logado
  if (!usuario) {
    return <Navigate to="/" replace />
  }

  // Verificar role se necessário
  if (requiredRole) {
    // Admin requerido: aceita admin e gerente
    if (requiredRole === 'admin') {
      if (usuario.tipo_usuario !== 'admin' && usuario.tipo_usuario !== 'gerente') {
        return <Navigate to="/entregador/dashboard" replace />
      }
    }
    // Entregador requerido: só aceita entregador
    else if (requiredRole === 'entregador') {
      if (usuario.tipo_usuario !== 'entregador') {
        return <Navigate to="/admin/dashboard" replace />
      }
    }
  }

  // Tudo certo, renderiza o componente filho
  return <>{children}</>
}
