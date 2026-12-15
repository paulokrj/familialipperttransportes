import { useNavigate } from 'react-router-dom'
import { Button } from './Button'

interface BackButtonProps {
  to?: string // Se não informado, volta para o dashboard baseado no contexto
  label?: string
}

export function BackButton({ to, label = '← Voltar ao Dashboard' }: BackButtonProps) {
  const navigate = useNavigate()

  function handleBack() {
    if (to) {
      navigate(to)
    } else {
      // Detectar se é admin ou entregador pela URL atual
      const isAdmin = window.location.pathname.includes('/admin')
      navigate(isAdmin ? '/admin/dashboard' : '/entregador/dashboard')
    }
  }

  return (
    <Button
      variant="secondary"
      onClick={handleBack}
      style={{ marginBottom: '20px' }}
    >
      {label}
    </Button>
  )
}
