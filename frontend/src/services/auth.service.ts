import { supabase } from './supabase'
import { cpfToEmail } from '../utils/auth-helpers'
import type { Usuario } from '../types'

/**
 * Faz login com CPF e senha
 */
export async function login(cpf: string, senha: string) {
  // 1. Converter CPF para email interno
  const emailInterno = cpfToEmail(cpf)
  console.log('📧 Email interno gerado:', emailInterno)

  // 2. Fazer login no Supabase Auth
  const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
    email: emailInterno,
    password: senha
  })

  if (authError) {
    console.error('❌ Erro no Supabase Auth:', authError)
    throw new Error('CPF ou senha inválidos')
  }

  console.log('✅ Autenticação OK no Supabase Auth')

  // 3. Buscar dados completos do usuário pelo CPF
  const { data: usuario, error: usuarioError } = await supabase
    .from('usuarios')
    .select('*')
    .eq('cpf', cpf.replace(/\D/g, ''))
    .single()

  if (usuarioError) {
    console.error('❌ Erro ao buscar usuário na tabela:', usuarioError)
    throw new Error('Usuário não encontrado')
  }

  console.log('✅ Usuário encontrado na tabela:', usuario)

  // 4. Verificar se está ativo
  if (!usuario.ativo) {
    await supabase.auth.signOut()
    throw new Error('Usuário desativado. Entre em contato com o administrador.')
  }

  return {
    user: authData.user,
    session: authData.session,
    usuario: usuario as Usuario
  }
}

/**
 * Faz logout
 */
export async function logout() {
  const { error } = await supabase.auth.signOut()
  if (error) throw error
}

/**
 * Verifica usuário logado
 */
export async function getUsuarioLogado() {
  // 1. Verificar sessão do Supabase Auth
  const { data: { user }, error } = await supabase.auth.getUser()

  if (error || !user) {
    return null
  }

  // 2. Buscar dados completos na tabela usuarios
  const { data: usuario } = await supabase
    .from('usuarios')
    .select('*')
    .eq('id', user.id)
    .single()

  return usuario as Usuario | null
}

/**
 * Recupera senha por CPF
 */
export async function recuperarSenha(cpf: string) {
  // 1. Buscar email REAL do usuário pelo CPF
  const { data: usuario, error } = await supabase
    .from('usuarios')
    .select('email')
    .eq('cpf', cpf.replace(/\D/g, ''))
    .single()

  if (error || !usuario) {
    throw new Error('CPF não encontrado')
  }

  // 2. Enviar email de recuperação para o email REAL
  const { error: resetError } = await supabase.auth.resetPasswordForEmail(
    usuario.email,
    {
      redirectTo: window.location.origin + '/resetar-senha'
    }
  )

  if (resetError) throw resetError

  return {
    message: `Email de recuperação enviado para ${usuario.email}`
  }
}

/**
 * Troca senha obrigatória no primeiro login
 */
export async function trocarSenhaObrigatoria(senhaAtual: string, novaSenha: string) {
  // 1. Verificar se usuário está logado
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    throw new Error('Usuário não autenticado')
  }

  // 2. Buscar dados do usuário
  const { data: usuario, error: usuarioError } = await supabase
    .from('usuarios')
    .select('*')
    .eq('id', user.id)
    .single()

  if (usuarioError || !usuario) {
    throw new Error('Usuário não encontrado')
  }

  // 3. Verificar senha atual fazendo um login
  const emailInterno = cpfToEmail(usuario.cpf)
  const { error: validacaoError } = await supabase.auth.signInWithPassword({
    email: emailInterno,
    password: senhaAtual
  })

  if (validacaoError) {
    throw new Error('Senha atual incorreta')
  }

  // 4. Atualizar senha no Supabase Auth
  const { error: updateError } = await supabase.auth.updateUser({
    password: novaSenha
  })

  if (updateError) {
    throw new Error('Erro ao atualizar senha: ' + updateError.message)
  }

  // 5. Marcar que não precisa mais trocar senha
  const { error: dbError } = await supabase
    .from('usuarios')
    .update({ precisa_trocar_senha: false })
    .eq('id', user.id)

  if (dbError) {
    console.error('Erro ao atualizar flag de troca de senha:', dbError)
    // Não bloqueia o fluxo se apenas este update falhar
  }

  return usuario as Usuario
}
