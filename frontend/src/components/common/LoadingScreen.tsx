interface LoadingScreenProps {
  message?: string
}

export function LoadingScreen({ message = 'Carregando...' }: LoadingScreenProps) {
  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: '#1a1a1a',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      alignItems: 'center',
      zIndex: 9999
    }}>
      {/* Spinner animado */}
      <div style={{
        width: '60px',
        height: '60px',
        border: '4px solid rgba(167, 28, 58, 0.3)',
        borderTop: '4px solid #A71C3A',
        borderRadius: '50%',
        animation: 'spin 1s linear infinite'
      }} />

      <p style={{
        marginTop: '20px',
        color: '#fff',
        fontSize: '16px',
        fontWeight: '500',
        letterSpacing: '1px'
      }}>
        {message}
      </p>

      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  )
}
