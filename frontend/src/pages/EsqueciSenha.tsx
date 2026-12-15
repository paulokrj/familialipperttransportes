import { useState, FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Card } from '../components/common/Card'
import { Input } from '../components/common/Input'
import { Button } from '../components/common/Button'
import { solicitarResetSenha } from '../services/reset-senha.service'
import { formatCPFouCNPJ } from '../utils/formatters'
import { cleanCPF } from '../utils/auth-helpers'

export function EsqueciSenha() {
  const navigate = useNavigate()
  const [cpfCnpj, setCpfCnpj] = useState('')
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setErro('')
    setSucesso(false)
    setLoading(true)

    try {
      const cpfLimpo = cleanCPF(cpfCnpj)

      if (cpfLimpo.length !== 11 && cpfLimpo.length !== 14) {
        throw new Error('CPF/CNPJ inválido')
      }

      if (!email || !email.includes('@')) {
        throw new Error('Email inválido')
      }

      await solicitarResetSenha(cpfLimpo, email)

      setSucesso(true)

      // Redirecionar após 5 segundos
      setTimeout(() => {
        navigate('/')
      }, 5000)

    } catch (error: any) {
      setErro(error.message || 'Erro ao solicitar recuperação')
    } finally {
      setLoading(false)
    }
  }

  function handleCpfCnpjChange(value: string) {
    const limpo = value.replace(/\D/g, '')
    const limitado = limpo.slice(0, 14)
    setCpfCnpj(formatCPFouCNPJ(limitado))
  }

  return (
    <div style={{
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      minHeight: '100vh',
      backgroundColor: '#1a1a1a',
      backgroundImage: 'linear-gradient(135deg, #1a1a1a 0%, #2d2d2d 100%)',
      padding: '20px'
    }}>
      <div style={{
        backgroundColor: 'white',
        padding: '50px 40px',
        borderRadius: '8px',
        boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
        width: '100%',
        maxWidth: '480px',
        border: '3px solid #A71C3A'
      }}>
        <div style={{
          textAlign: 'center',
          marginBottom: '35px',
          paddingBottom: '20px',
          borderBottom: '2px solid #A71C3A'
        }}>
          <h1 style={{
            margin: '0 0 8px 0',
            fontSize: '24px',
            color: '#1a1a1a',
            fontWeight: '700'
          }}>
            🔐 Recuperar Senha
          </h1>
          <p style={{
            margin: 0,
            fontSize: '14px',
            color: '#666'
          }}>
            Família Lippert Transportes
          </p>
        </div>

        {sucesso ? (
          <div style={{
            padding: '30px',
            textAlign: 'center',
            backgroundColor: '#f0fff0',
            border: '2px solid #28a745',
            borderRadius: '8px'
          }}>
            <div style={{ fontSize: '48px', marginBottom: '20px' }}>✅</div>
            <h2 style={{ margin: '0 0 15px 0', color: '#28a745', fontSize: '20px' }}>
              Email Enviado!
            </h2>
            <p style={{ margin: '0 0 10px 0', fontSize: '15px', color: '#333' }}>
              Enviamos um link de recuperação para o seu email.
            </p>
            <p style={{ margin: 0, fontSize: '14px', color: '#666' }}>
              Verifique sua caixa de entrada e spam.
            </p>
            <div style={{
              marginTop: '25px',
              padding: '15px',
              backgroundColor: '#fff9e6',
              border: '1px solid #ff9800',
              borderRadius: '6px'
            }}>
              <p style={{ margin: 0, fontSize: '13px', color: '#ff9800' }}>
                ⏱️ O link é válido por <strong>24 horas</strong>
              </p>
            </div>
            <p style={{ marginTop: '20px', fontSize: '13px', color: '#666' }}>
              Redirecionando para o login em 5 segundos...
            </p>
          </div>
        ) : (
          <>
            <div style={{
              backgroundColor: '#f8f9fa',
              border: '1px solid #e9ecef',
              borderRadius: '6px',
              padding: '15px',
              marginBottom: '25px'
            }}>
              <p style={{ margin: 0, fontSize: '14px', color: '#666' }}>
                💡 Digite seu CPF/CNPJ e email cadastrados para receber um link de recuperação.
              </p>
            </div>

            <form onSubmit={handleSubmit}>
              <Input
                label="CPF ou CNPJ"
                type="text"
                value={cpfCnpj}
                onChange={(e) => handleCpfCnpjChange(e.target.value)}
                placeholder="000.000.000-00"
                required
                autoFocus
              />

              <Input
                label="Email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu@email.com"
                required
              />

              {erro && (
                <div style={{
                  padding: '12px',
                  marginBottom: '20px',
                  backgroundColor: '#fff0f0',
                  border: '2px solid #A71C3A',
                  borderRadius: '4px',
                  color: '#A71C3A',
                  fontSize: '14px',
                  fontWeight: '600'
                }}>
                  ✕ {erro}
                </div>
              )}

              <Button type="submit" disabled={loading} fullWidth>
                {loading ? 'Enviando...' : 'Enviar Link de Recuperação'}
              </Button>

              <div style={{ marginTop: '20px', textAlign: 'center' }}>
                <button
                  type="button"
                  onClick={() => navigate('/')}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#666',
                    textDecoration: 'underline',
                    cursor: 'pointer',
                    fontSize: '14px'
                  }}
                >
                  ← Voltar para o login
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  )
}
