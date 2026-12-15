import { InputHTMLAttributes } from 'react'

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
}

export function Input({ label, error, style, ...props }: InputProps) {
  return (
    <div style={{ marginBottom: '20px' }}>
      {label && (
        <label style={{
          display: 'block',
          marginBottom: '8px',
          fontWeight: 'bold',
          color: '#333'
        }}>
          {label}
        </label>
      )}
      <input
        style={{
          width: '100%',
          padding: '12px',
          fontSize: '16px',
          border: error ? '2px solid #dc3545' : '1px solid #ddd',
          borderRadius: '4px',
          boxSizing: 'border-box',
          ...style
        }}
        {...props}
      />
      {error && (
        <span style={{
          display: 'block',
          marginTop: '5px',
          fontSize: '14px',
          color: '#dc3545'
        }}>
          {error}
        </span>
      )}
    </div>
  )
}
