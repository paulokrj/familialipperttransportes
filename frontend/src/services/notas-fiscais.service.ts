import { supabase } from './supabase'
import type { NotaFiscal } from '../types'

/**
 * Lista notas fiscais do entregador logado
 */
export async function listarMinhasNotas() {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Não autenticado')

  const { data, error } = await supabase
    .from('notas_fiscais')
    .select(`
      *,
      competencia:competencias(*)
    `)
    .eq('entregador_id', user.id)
    .order('created_at', { ascending: false })

  if (error) throw error
  return data as NotaFiscal[]
}

/**
 * Lista todas as notas (admin)
 */
export async function listarTodasNotas(filtros?: {
  status?: string
  competencia_id?: string
  entregador_id?: string
}) {
  let query = supabase
    .from('notas_fiscais')
    .select(`
      *,
      entregador:usuarios!entregador_id(nome, cpf, email),
      competencia:competencias(nome, data_inicio, data_fim)
    `)

  if (filtros?.status) {
    query = query.eq('status', filtros.status)
  }
  if (filtros?.competencia_id) {
    query = query.eq('competencia_id', filtros.competencia_id)
  }
  if (filtros?.entregador_id) {
    query = query.eq('entregador_id', filtros.entregador_id)
  }

  const { data, error } = await query.order('created_at', { ascending: false })

  if (error) throw error
  return data
}

/**
 * Busca nota por ID
 */
export async function buscarNotaPorId(id: string) {
  const { data, error } = await supabase
    .from('notas_fiscais')
    .select(`
      *,
      entregador:usuarios!entregador_id(nome, cpf, email, telefone),
      competencia:competencias(*),
      aprovador:usuarios!aprovado_por(nome),
      pagador:usuarios!pago_por(nome)
    `)
    .eq('id', id)
    .single()

  if (error) throw error
  return data
}

/**
 * Cria nova nota fiscal
 */
export async function criarNotaFiscal(dados: {
  competencia_id: string
  numero_nota: string
  valor: number
  data_emissao: string
  pdf_url: string
  pdf_nome: string
  xml_url?: string
  xml_nome?: string
  protocolo: string
}) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Não autenticado')

  const { data, error } = await supabase
    .from('notas_fiscais')
    .insert({
      entregador_id: user.id,
      ...dados,
      status: 'aguardando_conferencia'
    })
    .select()
    .single()

  if (error) throw error
  return data as NotaFiscal
}

/**
 * Aprovar nota fiscal (admin)
 */
export async function aprovarNota(notaId: string) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Não autenticado')

  const { data, error } = await supabase
    .from('notas_fiscais')
    .update({
      status: 'aprovada',
      data_aprovacao: new Date().toISOString(),
      aprovado_por: user.id
    })
    .eq('id', notaId)
    .select()
    .single()

  if (error) throw error
  return data
}

/**
 * Rejeitar nota fiscal (admin)
 */
export async function rejeitarNota(notaId: string, justificativa: string) {
  const { data, error } = await supabase
    .from('notas_fiscais')
    .update({
      status: 'rejeitada',
      justificativa_rejeicao: justificativa
    })
    .eq('id', notaId)
    .select()
    .single()

  if (error) throw error
  return data
}

/**
 * Registrar pagamento (admin)
 */
export async function registrarPagamento(notaId: string, valorPago: number) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Não autenticado')

  const { data, error } = await supabase
    .from('notas_fiscais')
    .update({
      status: 'paga',
      data_pagamento: new Date().toISOString(),
      valor_pago: valorPago,
      pago_por: user.id
    })
    .eq('id', notaId)
    .select()
    .single()

  if (error) throw error
  return data
}

/**
 * Gerar protocolo único
 */
export function gerarProtocolo(): string {
  const data = new Date().toISOString().slice(0, 10).replace(/-/g, '')
  const random = Math.floor(Math.random() * 99999).toString().padStart(5, '0')
  return `NF${data}${random}`
}

/**
 * Buscar estatísticas do entregador
 */
export async function getEstatisticasEntregador(entregadorId: string) {
  const { data, error } = await supabase
    .rpc('get_estatisticas_entregador', { entregador_uuid: entregadorId })

  if (error) throw error
  return data?.[0] || {
    total_notas: 0,
    notas_aprovadas: 0,
    notas_rejeitadas: 0,
    notas_pagas: 0,
    valor_total: 0,
    valor_aprovado: 0,
    valor_pago: 0,
    valor_pendente: 0
  }
}
