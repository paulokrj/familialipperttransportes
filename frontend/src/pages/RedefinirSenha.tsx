import { useState, useEffect, FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Card } from '../components/common/Card'
import { Input } from '../components/common/Input'
import { Button } from '../components/common/Button'
import { validarToken, redefinirSenha } from '../services/reset-senha.service'
import { LoadingScreen } from '../components/common/LoadingScreen'

export function RedefinirSenha() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token')

  const [validandoToken, setValidandoToken] = useState(true)
  const [tokenValido, setTokenValido] = useState(false)
  const [usuarioNome, setUsuarioNome] = useState('')
  const [mensagemErro, setMensagemErro] = useState('')

  const [novaSenha, setNovaSenha] = useState('')
  const [confirmaSenha, setConfirmaSenha] = useState('')
  const [redefinindo, setRedefinindo] = useState(false)
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState(false)

  useEffect(() => {
    if (!token) {
      setMensagemErro('Token não fornecido')
      setValidandoToken(false)
      return
    }

    validarTokenReset()
  }, [token])

  async function validarTokenReset() {
    try {
      const resultado = await validarToken(token!)

      if (resultado.valido) {
        setTokenValido(true)
        setUsuarioNome(resultado.usuario_nome)
      } else {
        setMensagemErro(resultado.mensagem)
      }
    } catch (error: any) {
      setMensagemErro(error.message || 'Erro ao validar token')
    } finally {
      setValidandoToken(false)
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setErro('')
    setSucesso(false)

    // Validações
    if (novaSenha.length < 6) {
      setErro('A senha deve ter pelo menos 6 caracteres')
      return
    }

    if (novaSenha !== confirmaSenha) {
      setErro('As senhas não coincidem')
      return
    }

    setRedefinindo(true)

    try {
      await redefinirSenha(token!, novaSenha)
      setSucesso(true)

      // Redirecionar após 3 segundos
      setTimeout(() => {
        navigate('/')
      }, 3000)

    } catch (error: any) {
      setErro(error.message || 'Erro ao redefinir senha')
    } finally {
      setRedefinindo(false)
    }
  }

  if (validandoToken) {
    return <LoadingScreen message="Validando link..." />
  }

  if (!tokenValido) {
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
          border: '3px solid #A71C3A',
          textAlign: 'center'
        }}>
          <div style={{ fontSize: '64px', marginBottom: '20px' }}>⚠️</div>
          <h1 style={{ margin: '0 0 15px 0', fontSize: '24px', color: '#A71C3A' }}>
            Link Inválido ou Expirado
          </h1>
          <p style={{ margin: '0 0 25px 0', fontSize: '15px', color: '#666' }}>
            {mensagemErro}
          </p>
          <Button onClick={() => navigate('/esqueci-senha')} fullWidth>
            Solicitar Novo Link
          </Button>
          <div style={{ marginTop: '15px' }}>
            <button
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
              Voltar para o login
            </button>
          </div>
        </div>
      </div>
    )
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
            🔐 Nova Senha
          </h1>
          <p style={{
            margin: 0,
            fontSize: '14px',
            color: '#666'
          }}>
            Olá, <strong>{usuarioNome}</strong>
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
              Senha Redefinida!
            </h2>
            <p style={{ margin: '0 0 10px 0', fontSize: '15px', color: '#333' }}>
              Sua senha foi alterada com sucesso.
            </p>
            <p style={{ margin: 0, fontSize: '14px', color: '#666' }}>
              Redirecionando para o login...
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
                💡 Escolha uma senha segura que você não usa em outros sites.
              </p>
            </div>

            <form onSubmit={handleSubmit}>
              <Input
                label="Nova Senha *"
                type="password"
                value={novaSenha}
                onChange={(e) => setNovaSenha(e.target.value)}
                placeholder="Mínimo 6 caracteres"
                required
                autoFocus
              />

              <Input
                label="Confirmar Nova Senha *"
                type="password"
                value={confirmaSenha}
                onChange={(e) => setConfirmaSenha(e.target.value)}
                placeholder="Digite a senha novamente"
                required
              />

              <div style={{
                backgroundColor: '#f8f9fa',
                border: '1px solid #e9ecef',
                borderRadius: '6px',
                padding: '12px',
                marginBottom: '20px',
                fontSize: '13px',
                color: '#666'
              }}>
                <p style={{ margin: '0 0 8px 0', fontWeight: 'bold', color: '#333' }}>
                  Dicas para uma senha segura:
                </p>
                <ul style={{ margin: 0, paddingLeft: '20px' }}>
                  <li>Use pelo menos 6 caracteres</li>
                  <li>Combine letras, números e símbolos</li>
                  <li>Evite informações pessoais óbvias</li>
                </ul>
              </div>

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

              <Button type="submit" disabled={redefinindo} fullWidth>
                {redefinindo ? 'Redefinindo...' : 'Redefinir Senha'}
              </Button>
            </form>
          </>
        )}
      </div>
    </div>
  )
}
