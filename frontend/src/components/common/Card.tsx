import { ReactNode, CSSProperties } from 'react'

interface CardProps {
  children: ReactNode
  title?: string
  style?: CSSProperties
}

export function Card({ children, title, style }: CardProps) {
  return (
    <div style={{
      backgroundColor: 'white',
      borderRadius: '8px',
      boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
      overflow: 'hidden',
      ...style
    }}>
      {title && (
        <div style={{
          padding: '20px',
          borderBottom: '1px solid #eee',
          fontWeight: 'bold',
          fontSize: '18px'
        }}>
          {title}
        </div>
      )}
      <div style={{ padding: '20px' }}>
        {children}
      </div>
    </div>
  )
}
