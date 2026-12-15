import { ButtonHTMLAttributes } from 'react'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'success'
  fullWidth?: boolean
}

export function Button({
  variant = 'primary',
  fullWidth = false,
  children,
  style,
  ...props
}: ButtonProps) {
  const colors = {
    primary: '#A71C3A',
    secondary: '#1a1a1a',
    danger: '#dc3545',
    success: '#28a745'
  }

  return (
    <button
      style={{
        padding: '12px 24px',
        fontSize: '16px',
        fontWeight: 'bold',
        color: 'white',
        backgroundColor: colors[variant],
        border: 'none',
        borderRadius: '4px',
        cursor: props.disabled ? 'not-allowed' : 'pointer',
        opacity: props.disabled ? 0.6 : 1,
        width: fullWidth ? '100%' : 'auto',
        ...style
      }}
      {...props}
    >
      {children}
    </button>
  )
}
