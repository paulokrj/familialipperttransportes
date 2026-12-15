interface AlertModalProps {
  isOpen: boolean
  onClose: () => void
  title?: string
  message: string
  type?: 'success' | 'error' | 'warning' | 'info'
}

export function AlertModal({
  isOpen,
  onClose,
  title,
  message,
  type = 'info'
}: AlertModalProps) {
  if (!isOpen) return null

  const colors = {
    success: { bg: '#f0f0f0', border: '#1a1a1a', icon: '✓', text: '#1a1a1a' },
    error: { bg: '#fff0f0', border: '#A71C3A', icon: '✕', text: '#A71C3A' },
    warning: { bg: '#fff9e6', border: '#ff9800', icon: '⚠', text: '#ff9800' },
    info: { bg: '#f0f0f0', border: '#1a1a1a', icon: 'ℹ', text: '#1a1a1a' }
  }

  const style = colors[type]

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.6)',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 10000,
        padding: '20px'
      }}
      onClick={onClose}
    >
      <div
        style={{
          backgroundColor: 'white',
          borderRadius: '8px',
          maxWidth: '500px',
          width: '100%',
          boxShadow: '0 10px 40px rgba(0,0,0,0.3)',
          overflow: 'hidden',
          animation: 'slideIn 0.2s ease-out'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header com cor */}
        <div style={{
          backgroundColor: style.border,
          padding: '20px',
          display: 'flex',
          alignItems: 'center',
          gap: '15px'
        }}>
          <div style={{
            width: '40px',
            height: '40px',
            borderRadius: '50%',
            backgroundColor: 'white',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '24px',
            fontWeight: 'bold',
            color: style.border
          }}>
            {style.icon}
          </div>
          {title && (
            <h3 style={{
              margin: 0,
              color: 'white',
              fontSize: '18px',
              fontWeight: '700'
            }}>
              {title}
            </h3>
          )}
        </div>

        {/* Body */}
        <div style={{
          padding: '25px',
          fontSize: '15px',
          lineHeight: '1.6',
          color: '#333',
          whiteSpace: 'pre-line'
        }}>
          {message}
        </div>

        {/* Footer */}
        <div style={{
          padding: '15px 25px',
          borderTop: '1px solid #e0e0e0',
          display: 'flex',
          justifyContent: 'flex-end'
        }}>
          <button
            onClick={onClose}
            style={{
              padding: '10px 30px',
              backgroundColor: style.border,
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              fontSize: '14px',
              fontWeight: '600',
              cursor: 'pointer',
              letterSpacing: '0.5px',
              textTransform: 'uppercase'
            }}
          >
            OK
          </button>
        </div>
      </div>

      <style>{`
        @keyframes slideIn {
          from {
            transform: translateY(-50px);
            opacity: 0;
          }
          to {
            transform: translateY(0);
            opacity: 1;
          }
        }
      `}</style>
    </div>
  )
}
