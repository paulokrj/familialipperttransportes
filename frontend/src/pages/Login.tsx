import { useState, FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { login } from '../services/auth.service'
import { cleanCPF } from '../utils/auth-helpers'
import { formatCPFouCNPJ } from '../utils/formatters'

export function Login() {
  const [cpfCnpj, setCpfCnpj] = useState('')
  const [senha, setSenha] = useState('')
  const [loading, setLoading] = useState(false)
  const [erro, setErro] = useState('')

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setErro('')
    setLoading(true)

    try {
      const limpo = cleanCPF(cpfCnpj)
      console.log('🔐 Tentando login com:', limpo)
      const { usuario } = await login(limpo, senha)
      console.log('✅ Login bem-sucedido! Usuário:', usuario)

      // Verificar se precisa trocar senha
      if (usuario.precisa_trocar_senha) {
        console.log('⚠️ Usuário precisa trocar senha')
        window.location.href = '/trocar-senha'
        return
      }

      // Verificar se entregador precisa aceitar termos
      if (usuario.tipo_usuario === 'entregador' && !usuario.termos_aceito_em) {
        console.log('⚠️ Entregador precisa aceitar termos')
        window.location.href = '/aceitar-termos'
        return
      }

      // Verificar se entregador precisa enviar/aguardar aprovação de contrato
      if (usuario.tipo_usuario === 'entregador' && usuario.contrato_status !== 'aprovado') {
        console.log('⚠️ Entregador precisa enviar/aguardar aprovação de contrato')
        window.location.href = '/enviar-contrato-assinado'
        return
      }

      // Redirecionar baseado no tipo
      if (usuario.tipo_usuario === 'admin' || usuario.tipo_usuario === 'gerente') {
        window.location.href = '/admin/dashboard'
      } else {
        window.location.href = '/entregador/dashboard'
      }
    } catch (error: any) {
      console.error('❌ Erro no login:', error)
      setErro(error.message || 'Erro ao fazer login')
    } finally {
      setLoading(false)
    }
  }

  function handleCpfCnpjChange(value: string) {
    // Remove tudo que não é número
    const limpo = value.replace(/\D/g, '')
    // Limita a 14 dígitos (CNPJ)
    const limitado = limpo.slice(0, 14)
    // Formata automaticamente
    setCpfCnpj(formatCPFouCNPJ(limitado))
  }

  return (
    <div style={{
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      minHeight: '100vh',
      backgroundColor: '#1a1a1a',
      backgroundImage: 'linear-gradient(135deg, #1a1a1a 0%, #2d2d2d 100%)'
    }}>
      <div style={{
        backgroundColor: 'white',
        padding: '50px 40px',
        borderRadius: '8px',
        boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
        width: '100%',
        maxWidth: '420px',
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
            fontSize: '28px',
            color: '#1a1a1a',
            fontWeight: '700',
            letterSpacing: '0.5px'
          }}>
            Família Lippert <span style={{ color: '#A71C3A' }}>Transportes</span>
          </h1>
          <p style={{
            margin: 0,
            fontSize: '14px',
            color: '#666',
            fontWeight: '500',
            letterSpacing: '1px',
            textTransform: 'uppercase'
          }}>
            Portal de Notas Fiscais
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>
              CPF ou CNPJ
            </label>
            <input
              type="text"
              placeholder="Digite seu CPF ou CNPJ"
              value={cpfCnpj}
              onChange={(e) => handleCpfCnpjChange(e.target.value)}
              required
              style={{
                width: '100%',
                padding: '12px',
                fontSize: '16px',
                border: '1px solid #ddd',
                borderRadius: '4px',
                boxSizing: 'border-box'
              }}
            />
          </div>

          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>
              Senha
            </label>
            <input
              type="password"
              placeholder="Digite sua senha"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              required
              style={{
                width: '100%',
                padding: '12px',
                fontSize: '16px',
                border: '1px solid #ddd',
                borderRadius: '4px',
                boxSizing: 'border-box'
              }}
            />
          </div>

          {erro && (
            <div style={{
              padding: '12px',
              marginBottom: '20px',
              backgroundColor: '#fee',
              border: '1px solid #fcc',
              borderRadius: '4px',
              color: '#c00'
            }}>
              {erro}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{
              width: '100%',
              padding: '14px',
              fontSize: '16px',
              fontWeight: 'bold',
              color: 'white',
              backgroundColor: loading ? '#ccc' : '#A71C3A',
              border: 'none',
              borderRadius: '4px',
              cursor: loading ? 'not-allowed' : 'pointer',
              letterSpacing: '1px',
              textTransform: 'uppercase',
              transition: 'background-color 0.2s'
            }}
            onMouseOver={(e) => { if (!loading) e.currentTarget.style.backgroundColor = '#8A1630' }}
            onMouseOut={(e) => { if (!loading) e.currentTarget.style.backgroundColor = '#A71C3A' }}
          >
            {loading ? 'Entrando...' : 'Entrar'}
          </button>
        </form>

        <div style={{ marginTop: '20px', textAlign: 'center' }}>
          <Link to="/esqueci-senha" style={{
            color: '#A71C3A',
            textDecoration: 'none',
            fontWeight: '500',
            fontSize: '14px'
          }}>
            Esqueci minha senha
          </Link>
        </div>
      </div>
    </div>
  )
}
