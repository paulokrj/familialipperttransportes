import { supabase } from './supabase'

/**
 * Solicitar reset de senha
 */
export async function solicitarResetSenha(cpf: string, email: string): Promise<void> {
  // 1. Chamar função do banco para gerar token
  const { data, error } = await supabase.rpc('solicitar_reset_senha', {
    p_cpf: cpf,
    p_email: email
  })

  if (error) {
    console.error('Erro ao solicitar reset:', error)
    throw new Error(error.message || 'Erro ao solicitar recuperação de senha')
  }

  const resultado = data?.[0]

  if (!resultado?.sucesso) {
    throw new Error(resultado?.mensagem || 'Erro ao solicitar recuperação de senha')
  }

  const token = resultado.token

  // 2. Buscar dados do usuário para enviar email
  const { data: usuarioData, error: usuarioError } = await supabase
    .from('usuarios')
    .select('nome, email')
    .eq('email', email)
    .single()

  if (usuarioError || !usuarioData) {
    throw new Error('Erro ao buscar dados do usuário')
  }

  // 3. Chamar Edge Function para enviar email via Resend
  const { data: emailData, error: emailError } = await supabase.functions.invoke(
    'enviar-email-reset-senha',
    {
      body: {
        email: usuarioData.email,
        nome: usuarioData.nome,
        token: token
      }
    }
  )

  if (emailError) {
    console.error('Erro ao enviar email:', emailError)
    throw new Error('Erro ao enviar email de recuperação')
  }

  if (!emailData?.success) {
    throw new Error('Erro ao enviar email de recuperação')
  }
}

/**
 * Validar token de reset
 */
export async function validarToken(token: string): Promise<{
  valido: boolean
  mensagem: string
  usuario_id?: string
  usuario_nome: string
}> {
  const { data, error } = await supabase.rpc('validar_token_reset', {
    p_token: token
  })

  if (error) {
    console.error('Erro ao validar token:', error)
    return {
      valido: false,
      mensagem: 'Erro ao validar token',
      usuario_nome: ''
    }
  }

  const resultado = data?.[0]

  return {
    valido: resultado?.valido || false,
    mensagem: resultado?.mensagem || '',
    usuario_id: resultado?.usuario_id,
    usuario_nome: resultado?.usuario_nome || ''
  }
}

/**
 * Redefinir senha com token
 */
export async function redefinirSenha(token: string, novaSenha: string): Promise<void> {
  const { data, error } = await supabase.rpc('redefinir_senha_com_token', {
    p_token: token,
    p_nova_senha: novaSenha
  })

  if (error) {
    console.error('Erro ao redefinir senha:', error)
    throw new Error(error.message || 'Erro ao redefinir senha')
  }

  const resultado = data?.[0]

  if (!resultado?.sucesso) {
    throw new Error(resultado?.mensagem || 'Erro ao redefinir senha')
  }
}
