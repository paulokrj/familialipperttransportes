import { useState } from 'react'

interface InputMoedaProps {
  label?: string
  value: number
  onChange: (value: number) => void
  placeholder?: string
  required?: boolean
  error?: string
  disabled?: boolean
}

export function InputMoeda({
  label,
  value,
  onChange,
  placeholder = 'R$ 0,00',
  required = false,
  error,
  disabled = false
}: InputMoedaProps) {
  const [displayValue, setDisplayValue] = useState('')
  const [isFocused, setIsFocused] = useState(false)

  function formatarParaDisplay(valor: number): string {
    if (!valor || valor === 0) return ''
    return valor.toLocaleString('pt-BR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    let input = e.target.value

    // Remove tudo exceto números e vírgula
    input = input.replace(/[^\d,]/g, '')

    // Permite apenas uma vírgula
    const parts = input.split(',')
    if (parts.length > 2) {
      input = parts[0] + ',' + parts.slice(1).join('')
    }

    // Limita casas decimais a 2
    if (parts.length === 2 && parts[1].length > 2) {
      input = parts[0] + ',' + parts[1].substring(0, 2)
    }

    setDisplayValue(input)

    // Converte para número e chama onChange
    const numeroStr = input.replace(/\./g, '').replace(',', '.')
    const numero = parseFloat(numeroStr) || 0
    onChange(numero)
  }

  function handleFocus() {
    setIsFocused(true)
    // Se tinha um valor formatado, converte de volta para entrada simples
    if (value > 0 && !displayValue) {
      const valorStr = value.toString().replace('.', ',')
      setDisplayValue(valorStr)
    }
  }

  function handleBlur() {
    setIsFocused(false)
    // Ao sair do campo, formata completamente
    if (displayValue) {
      const numeroStr = displayValue.replace(/\./g, '').replace(',', '.')
      const numero = parseFloat(numeroStr) || 0
      setDisplayValue(formatarParaDisplay(numero))
    } else if (value > 0) {
      setDisplayValue(formatarParaDisplay(value))
    }
  }

  // Valor atual para mostrar no input
  const valorMostrado = isFocused ? displayValue : (displayValue || (value > 0 ? formatarParaDisplay(value) : ''))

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
          {required && <span style={{ color: '#dc3545' }}> *</span>}
        </label>
      )}
      <div style={{ position: 'relative' }}>
        <span style={{
          position: 'absolute',
          left: '12px',
          top: '50%',
          transform: 'translateY(-50%)',
          color: '#666',
          fontSize: '16px',
          pointerEvents: 'none'
        }}>
          R$
        </span>
        <input
          type="text"
          inputMode="decimal"
          value={valorMostrado}
          onChange={handleChange}
          onFocus={handleFocus}
          onBlur={handleBlur}
          placeholder={placeholder}
          required={required}
          disabled={disabled}
          style={{
            width: '100%',
            padding: '12px 12px 12px 40px',
            fontSize: '16px',
            border: error ? '2px solid #dc3545' : '1px solid #ddd',
            borderRadius: '4px',
            boxSizing: 'border-box',
            backgroundColor: disabled ? '#f5f5f5' : 'white'
          }}
        />
      </div>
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
