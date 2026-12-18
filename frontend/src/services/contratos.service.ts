import { supabase } from './supabase'
import { uploadArquivo, getURLAssinada, deletarArquivo } from './storage.service'

export interface ContratoInfo {
  contrato_assinado_em: string | null
  contrato_status: 'pendente_assinatura' | 'aguardando_aprovacao' | 'aprovado' | 'rejeitado'
  contrato_aprovado_por: string | null
  contrato_aprovado_em: string | null
  contrato_justificativa_rejeicao: string | null
}

export interface EntregadorComContrato {
  id: string
  nome: string
  cpf: string
  email: string
  contrato_assinado_em: string
  contrato_status: string
  contrato_aprovado_em: string | null
  contrato_justificativa_rejeicao: string | null
}

/**
 * Constrói path do contrato original: {cpf}/contrato.pdf
 */
function getPathContratoOriginal(cpf: string): string {
  const cpfLimpo = cpf.replace(/\D/g, '')
  return `${cpfLimpo}/contrato.pdf`
}

/**
 * Constrói path do contrato assinado: {cpf}/contrato_assinado.pdf
 */
function getPathContratoAssinado(cpf: string): string {
  const cpfLimpo = cpf.replace(/\D/g, '')
  return `${cpfLimpo}/contrato_assinado.pdf`
}

/**
 * Upload de contrato original (gerente ao criar entregador)
 */
export async function uploadContratoOriginal(
  cpf: string,
  file: File
): Promise<void> {
  const path = getPathContratoOriginal(cpf)
  await uploadArquivo('contratos', file, path)
}

/**
 * Upload de contrato assinado (entregador)
 */
export async function uploadContratoAssinado(
  file: File
): Promise<void> {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Não autenticado')

  // Buscar CPF do usuário
  const { data: usuario } = await supabase
    .from('usuarios')
    .select('cpf')
    .eq('id', user.id)
    .single()

  if (!usuario) throw new Error('Usuário não encontrado')

  const path = getPathContratoAssinado(usuario.cpf)

  // Upload do arquivo
  await uploadArquivo('contratos', file, path)

  // Registrar no banco usando função SQL
  const { error } = await supabase.rpc('enviar_contrato_assinado', {
    p_usuario_id: user.id
  })

  if (error) throw error
}

/**
 * Buscar informações de contrato do usuário logado
 */
export async function getContratoUsuarioLogado(): Promise<ContratoInfo | null> {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data, error } = await supabase
    .from('usuarios')
    .select('contrato_assinado_em, contrato_status, contrato_aprovado_por, contrato_aprovado_em, contrato_justificativa_rejeicao')
    .eq('id', user.id)
    .single()

  if (error) throw error
  return data as ContratoInfo
}

/**
 * Buscar URL assinada do contrato original (para visualização/download)
 */
export async function getURLContratoOriginal(cpf: string): Promise<string> {
  const path = getPathContratoOriginal(cpf)
  return await getURLAssinada('contratos', path)
}

/**
 * Buscar URL assinada do contrato assinado (para visualização/download)
 */
export async function getURLContratoAssinado(cpf: string): Promise<string> {
  const path = getPathContratoAssinado(cpf)
  return await getURLAssinada('contratos', path)
}

/**
 * Listar todos os contratos (gerente)
 * @param statusFiltro - Filtrar por status específico (opcional)
 */
export async function listarContratos(statusFiltro?: string): Promise<EntregadorComContrato[]> {
  let query = supabase
    .from('usuarios')
    .select('id, nome, cpf, email, contrato_assinado_em, contrato_status, contrato_aprovado_em, contrato_justificativa_rejeicao')
    .eq('tipo_usuario', 'entregador')
    .not('contrato_status', 'is', null) // Só entregadores que tem contrato
    .neq('contrato_status', 'pendente_assinatura') // Exclui pendentes (ainda não enviaram)

  if (statusFiltro) {
    query = query.eq('contrato_status', statusFiltro)
  }

  query = query.order('contrato_assinado_em', { ascending: false })

  const { data, error } = await query

  if (error) throw error
  return data as EntregadorComContrato[]
}

/**
 * Listar contratos aguardando aprovação (gerente)
 * @deprecated Use listarContratos('aguardando_aprovacao') ao invés
 */
export async function listarContratosAguardandoAprovacao(): Promise<EntregadorComContrato[]> {
  return listarContratos('aguardando_aprovacao')
}

/**
 * Aprovar contrato
 */
export async function aprovarContrato(entregadorId: string, cpf: string): Promise<void> {
  // Aprovar via função SQL
  const { error } = await supabase.rpc('processar_aprovacao_contrato', {
    p_entregador_id: entregadorId,
    p_aprovado: true
  })

  if (error) throw error

  // Deletar contrato original do storage
  try {
    const path = getPathContratoOriginal(cpf)
    await deletarArquivo('contratos', path)
  } catch (err) {
    console.warn('Aviso: não foi possível deletar contrato original:', err)
    // Não falhar a operação se não conseguir deletar
  }
}

/**
 * Rejeitar contrato
 */
export async function rejeitarContrato(
  entregadorId: string,
  cpf: string,
  justificativa: string
): Promise<void> {
  const { error } = await supabase.rpc('processar_aprovacao_contrato', {
    p_entregador_id: entregadorId,
    p_aprovado: false,
    p_justificativa: justificativa
  })

  if (error) throw error

  // Deletar contrato assinado rejeitado do storage
  try {
    const path = getPathContratoAssinado(cpf)
    await deletarArquivo('contratos', path)
  } catch (err) {
    console.warn('Aviso: não foi possível deletar contrato assinado:', err)
    // Não falhar a operação se não conseguir deletar
  }
}

/**
 * Verificar se entregador pode enviar notas (contrato aprovado)
 */
export async function verificarPodeEnviarNotas(): Promise<{
  podeEnviar: boolean
  motivoBloqueio?: string
}> {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { podeEnviar: false, motivoBloqueio: 'Não autenticado' }

  const { data: usuario } = await supabase
    .from('usuarios')
    .select('tipo_usuario, contrato_status, contrato_justificativa_rejeicao')
    .eq('id', user.id)
    .single()

  if (!usuario) return { podeEnviar: false, motivoBloqueio: 'Usuário não encontrado' }

  // Gerentes e admins sempre podem
  if (usuario.tipo_usuario !== 'entregador') {
    return { podeEnviar: true }
  }

  // Entregador precisa ter contrato aprovado
  if (usuario.contrato_status !== 'aprovado') {
    let motivoBloqueio = 'Você precisa enviar o contrato assinado'

    switch (usuario.contrato_status) {
      case 'aguardando_aprovacao':
        motivoBloqueio = 'Seu contrato está aguardando aprovação pelo gerente'
        break
      case 'rejeitado':
        motivoBloqueio = `Seu contrato foi rejeitado: ${usuario.contrato_justificativa_rejeicao || 'Motivo não informado'}`
        break
      case 'pendente_assinatura':
        motivoBloqueio = 'Você precisa enviar o contrato assinado'
        break
    }

    return { podeEnviar: false, motivoBloqueio }
  }

  return { podeEnviar: true }
}
