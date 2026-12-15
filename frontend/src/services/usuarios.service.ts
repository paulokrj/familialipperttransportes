import { supabase } from './supabase'
import { cpfToEmail } from '../utils/auth-helpers'
import type { Usuario, Endereco, ContaBancaria } from '../types'

/**
 * Lista todos os usuários (admin)
 */
export async function listarUsuarios(tipo?: 'entregador' | 'admin') {
  let query = supabase
    .from('usuarios')
    .select('*')
    .order('nome')

  if (tipo) {
    query = query.eq('tipo_usuario', tipo)
  }

  const { data, error } = await query

  if (error) throw error
  return data as Usuario[]
}

/**
 * Busca usuário por ID
 */
export async function buscarUsuarioPorId(id: string) {
  const { data, error } = await supabase
    .from('usuarios')
    .select('*')
    .eq('id', id)
    .single()

  if (error) throw error
  return data as Usuario
}

/**
 * Criar novo usuário - entregador ou gerente (admin)
 */
export async function criarEntregador(dados: {
  cpf: string
  nome: string
  email: string
  telefone: string
  senha: string
  tipo_usuario?: 'entregador' | 'gerente'
}) {
  // 0. SALVAR SESSÃO DO ADMIN antes de criar novo usuário
  const { data: { session: adminSession } } = await supabase.auth.getSession()

  if (!adminSession) {
    throw new Error('Você precisa estar logado como admin')
  }

  console.log('💾 Sessão do admin salva:', adminSession.user.id)

  // 1. Criar autenticação do entregador
  const emailInterno = cpfToEmail(dados.cpf)

  const { data: authData, error: authError } = await supabase.auth.signUp({
    email: emailInterno,
    password: dados.senha
  })

  if (authError) {
    throw authError
  }

  if (!authData.user) {
    throw new Error('Falha ao criar usuário')
  }

  console.log('✅ Usuário criado no Auth:', authData.user.id)

  // 2. RESTAURAR SESSÃO DO ADMIN (signUp fez login automático com o entregador!)
  const { error: setSessionError } = await supabase.auth.setSession({
    access_token: adminSession.access_token,
    refresh_token: adminSession.refresh_token
  })

  if (setSessionError) {
    console.error('❌ Erro ao restaurar sessão do admin:', setSessionError)
    throw new Error('Erro ao restaurar sessão do admin')
  }

  console.log('🔄 Sessão do admin restaurada')

  // 3. Criar registro em usuarios usando função SQL (agora como admin novamente)
  const { data, error } = await supabase.rpc('criar_entregador', {
    p_cpf: dados.cpf.replace(/\D/g, ''),
    p_nome: dados.nome,
    p_email: dados.email,
    p_telefone: dados.telefone,
    p_email_interno: emailInterno,
    p_user_id: authData.user.id,
    p_tipo_usuario: dados.tipo_usuario || 'entregador'
  })

  if (error) {
    console.error('❌ Erro ao inserir na tabela usuarios:', error)
    throw new Error(error.message)
  }

  console.log('✅ Usuário inserido na tabela usuarios')

  // 4. Buscar usuário criado
  const { data: usuario, error: usuarioError } = await supabase
    .from('usuarios')
    .select('*')
    .eq('id', authData.user.id)
    .single()

  if (usuarioError) throw usuarioError
  return usuario as Usuario
}

/**
 * Atualizar usuário
 */
export async function atualizarUsuario(id: string, dados: Partial<Usuario>) {
  const { data, error } = await supabase
    .from('usuarios')
    .update(dados)
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data as Usuario
}

/**
 * Desativar usuário
 */
export async function desativarUsuario(id: string) {
  return atualizarUsuario(id, { ativo: false })
}

/**
 * Reativar usuário
 */
export async function reativarUsuario(id: string) {
  return atualizarUsuario(id, { ativo: true })
}

// ==================== ENDEREÇOS ====================

/**
 * Lista endereços do usuário
 */
export async function listarEnderecos(usuarioId: string) {
  const { data, error } = await supabase
    .from('enderecos')
    .select('*')
    .eq('usuario_id', usuarioId)
    .order('principal', { ascending: false })

  if (error) throw error
  return data as Endereco[]
}

/**
 * Criar endereço
 */
export async function criarEndereco(dados: Omit<Endereco, 'id' | 'created_at' | 'updated_at'>) {
  const { data, error } = await supabase
    .from('enderecos')
    .insert(dados)
    .select()
    .single()

  if (error) throw error
  return data as Endereco
}

/**
 * Atualizar endereço
 */
export async function atualizarEndereco(id: string, dados: Partial<Endereco>) {
  const { data, error } = await supabase
    .from('enderecos')
    .update(dados)
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data as Endereco
}

/**
 * Deletar endereço
 */
export async function deletarEndereco(id: string) {
  const { error } = await supabase
    .from('enderecos')
    .delete()
    .eq('id', id)

  if (error) throw error
}

// ==================== CONTAS BANCÁRIAS ====================

/**
 * Lista contas bancárias do usuário
 */
export async function listarContasBancarias(usuarioId: string) {
  const { data, error } = await supabase
    .from('contas_bancarias')
    .select('*')
    .eq('usuario_id', usuarioId)
    .eq('ativo', true)
    .order('principal', { ascending: false })

  if (error) throw error
  return data as ContaBancaria[]
}

/**
 * Criar conta bancária
 */
export async function criarContaBancaria(dados: Omit<ContaBancaria, 'id' | 'created_at' | 'updated_at'>) {
  const { data, error } = await supabase
    .from('contas_bancarias')
    .insert(dados)
    .select()
    .single()

  if (error) throw error
  return data as ContaBancaria
}

/**
 * Atualizar conta bancária
 */
export async function atualizarContaBancaria(id: string, dados: Partial<ContaBancaria>) {
  const { data, error } = await supabase
    .from('contas_bancarias')
    .update(dados)
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data as ContaBancaria
}

/**
 * Desativar conta bancária
 */
export async function desativarContaBancaria(id: string) {
  return atualizarContaBancaria(id, { ativo: false })
}
