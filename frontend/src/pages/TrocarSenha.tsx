import { useState, FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Card } from '../components/common/Card'
import { Input } from '../components/common/Input'
import { Button } from '../components/common/Button'
import { trocarSenhaObrigatoria } from '../services/auth.service'
import { useAlert } from '../hooks/useAlert'

export function TrocarSenha() {
  const navigate = useNavigate()
  const { showSuccess } = useAlert()
  const [senhaAtual, setSenhaAtual] = useState('')
  const [novaSenha, setNovaSenha] = useState('')
  const [confirmaSenha, setConfirmaSenha] = useState('')
  const [erro, setErro] = useState('')
  const [trocando, setTrocando] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setErro('')

    // Validações
    if (novaSenha.length < 6) {
      setErro('A nova senha deve ter pelo menos 6 caracteres')
      return
    }

    if (novaSenha !== confirmaSenha) {
      setErro('As senhas não coincidem')
      return
    }

    if (novaSenha === senhaAtual) {
      setErro('A nova senha deve ser diferente da senha atual')
      return
    }

    setTrocando(true)

    try {
      const resultado = await trocarSenhaObrigatoria(senhaAtual, novaSenha)

      showSuccess('Senha alterada com sucesso!', 'Sucesso')

      // Redirecionar baseado no tipo de usuário
      setTimeout(() => {
        if (resultado.tipo_usuario === 'admin' || resultado.tipo_usuario === 'gerente') {
          navigate('/admin/dashboard')
        } else {
          // Entregador: verificar se precisa visualizar e aceitar contrato
          if (!resultado.termos_aceito_em) {
            navigate('/visualizar-contrato')
          } else {
            navigate('/entregador/dashboard')
          }
        }
      }, 1500)
    } catch (error: any) {
      setErro(error.message || 'Erro ao trocar senha')
    } finally {
      setTrocando(false)
    }
  }

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'linear-gradient(135deg, #1a1a1a 0%, #3a3a3a 100%)',
      padding: '20px'
    }}>
      <div style={{ width: '100%', maxWidth: '480px' }}>
        {/* Logo/Marca */}
        <div style={{
          textAlign: 'center',
          marginBottom: '20px'
        }}>
          <div style={{
            backgroundColor: '#A71C3A',
            color: 'white',
            padding: '15px',
            borderRadius: '8px 8px 0 0',
            fontSize: '14px',
            fontWeight: '600',
            letterSpacing: '1px'
          }}>
            FAMÍLIA LIPPERT TRANSPORTES
          </div>
        </div>

        <div style={{
          textAlign: 'center',
          marginBottom: '30px',
          color: 'white'
        }}>
          <h1 style={{ margin: '0 0 10px 0', fontSize: '28px', fontWeight: '700' }}>🔐 Troca de Senha Obrigatória</h1>
          <p style={{ margin: 0, fontSize: '15px', opacity: 0.9 }}>
            Por segurança, você precisa criar uma nova senha antes de continuar
          </p>
        </div>

        <Card>
          <form onSubmit={handleSubmit}>
            <div style={{
              backgroundColor: '#fff9e6',
              border: '2px solid #ff9800',
              borderRadius: '6px',
              padding: '15px',
              marginBottom: '25px'
            }}>
              <p style={{ margin: 0, fontSize: '14px', color: '#ff9800', fontWeight: '600' }}>
                <strong>⚠️ Importante:</strong> Sua senha atual foi definida pelo administrador.
                Por favor, escolha uma nova senha segura que apenas você conheça.
              </p>
            </div>

            <Input
              label="Senha Atual *"
              type="password"
              value={senhaAtual}
              onChange={(e) => setSenhaAtual(e.target.value)}
              placeholder="Digite a senha fornecida pelo admin"
              required
              autoFocus
            />

            <Input
              label="Nova Senha *"
              type="password"
              value={novaSenha}
              onChange={(e) => setNovaSenha(e.target.value)}
              placeholder="Mínimo 6 caracteres"
              required
            />

            <Input
              label="Confirmar Nova Senha *"
              type="password"
              value={confirmaSenha}
              onChange={(e) => setConfirmaSenha(e.target.value)}
              placeholder="Digite a nova senha novamente"
              required
            />

            {erro && (
              <div style={{
                padding: '15px',
                marginBottom: '20px',
                backgroundColor: '#fff0f0',
                border: '2px solid #A71C3A',
                borderRadius: '6px',
                color: '#A71C3A',
                fontSize: '14px',
                fontWeight: '600'
              }}>
                ✕ {erro}
              </div>
            )}

            <div style={{
              backgroundColor: '#f8f9fa',
              border: '1px solid #e9ecef',
              borderRadius: '6px',
              padding: '12px',
              marginBottom: '20px',
              fontSize: '13px',
              color: '#666'
            }}>
              <p style={{ margin: '0 0 8px 0', fontWeight: 'bold', color: '#333' }}>Dicas para uma senha segura:</p>
              <ul style={{ margin: 0, paddingLeft: '20px' }}>
                <li>Use pelo menos 6 caracteres</li>
                <li>Combine letras, números e símbolos</li>
                <li>Evite informações pessoais óbvias</li>
                <li>Não reutilize senhas de outros sites</li>
              </ul>
            </div>

            <Button type="submit" disabled={trocando} fullWidth>
              {trocando ? 'Alterando senha...' : 'Alterar Senha e Continuar'}
            </Button>
          </form>
        </Card>
      </div>
    </div>
  )
}
