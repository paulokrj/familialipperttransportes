interface StatusBadgeProps {
  status: string | null | undefined
}

export function StatusBadge({ status }: StatusBadgeProps) {
  // Se status for null/undefined, mostrar "Desconhecido"
  if (!status) {
    return (
      <span style={{
        display: 'inline-block',
        padding: '4px 12px',
        borderRadius: '12px',
        fontSize: '12px',
        fontWeight: 'bold',
        color: 'white',
        backgroundColor: '#999'
      }}>
        Desconhecido
      </span>
    )
  }

  const configs: Record<string, { label: string; color: string }> = {
    // Status de Notas Fiscais
    aguardando_conferencia: { label: 'Aguardando', color: '#ff9800' },
    aprovada: { label: 'Aprovada', color: '#4caf50' },
    rejeitada: { label: 'Rejeitada', color: '#f44336' },
    paga: { label: 'Paga', color: '#9c27b0' },

    // Status de Competências
    aberta: { label: 'Aberta', color: '#4caf50' },
    fechada: { label: 'Fechada', color: '#9e9e9e' },

    // Status de Lançamentos
    aguardando_nota: { label: 'Aguardando Nota', color: '#ff9800' },
    nota_enviada: { label: 'Nota Enviada', color: '#666' },
    aprovado: { label: 'Aprovado', color: '#4caf50' },
    rejeitado: { label: 'Rejeitado', color: '#f44336' }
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
