import { supabase } from './supabase'
import { uploadArquivo } from './storage.service'
import type { Lancamento } from '../types'

export interface LancamentoCompleto extends Lancamento {
  competencia_nome: string
  competencia_inicio: string
  competencia_fim: string
  entregador_nome: string
  entregador_cpf: string
  // Dados da nota fiscal (quando enviada)
  numero_nota: string | null
  nota_valor: number | null
  nota_data_emissao: string | null
  nota_pdf_url: string | null
  nota_xml_url: string | null
  nota_status: string | null
  nota_valor_pago: number | null
  nota_data_pagamento: string | null
}

/**
 * Listar todos os lançamentos (admin) ou apenas do entregador logado
 */
export async function listarLancamentos(filtros?: {
  status?: string
  entregador_id?: string
  competencia_id?: string
}) {
  let query = supabase
    .from('vw_lancamentos_completos')
    .select('*')
    .order('created_at', { ascending: false })

  if (filtros?.status) {
    query = query.eq('status', filtros.status)
  }

  if (filtros?.entregador_id) {
    query = query.eq('entregador_id', filtros.entregador_id)
  }

  if (filtros?.competencia_id) {
    query = query.eq('competencia_id', filtros.competencia_id)
  }

  const { data, error } = await query

  if (error) throw error
  return data as LancamentoCompleto[]
}

/**
 * Buscar lançamento por ID
 */
export async function buscarLancamentoPorId(id: string) {
  const { data, error } = await supabase
    .from('vw_lancamentos_completos')
    .select('*')
    .eq('id', id)
    .single()

  if (error) throw error
  return data as LancamentoCompleto
}

/**
 * Criar novo lançamento (admin)
 */
export async function criarLancamento(dados: {
  competencia_id: string
  entregador_id: string
  valor_entregas: number
  desconto?: number
  descricao?: string
  data_vencimento?: string
  arquivo_detalhes?: File
}) {
  const { data: userData } = await supabase.auth.getUser()

  // Upload arquivo de detalhes se fornecido
  let arquivo_detalhes_url: string | undefined
  let arquivo_detalhes_nome: string | undefined
  if (dados.arquivo_detalhes) {
    // Buscar CPF do entregador e nome da competência para organizar pastas
    const [entregadorData, competenciaData] = await Promise.all([
      supabase.from('usuarios').select('cpf').eq('id', dados.entregador_id).single(),
      supabase.from('competencias').select('nome').eq('id', dados.competencia_id).single()
    ])

    arquivo_detalhes_url = await uploadArquivo(
      'lancamentos-detalhes',
      dados.arquivo_detalhes,
      undefined,
      {
        cpf: entregadorData.data?.cpf,
        competencia: competenciaData.data?.nome?.toLowerCase().replace(/\s+/g, '-')
      }
    )
    arquivo_detalhes_nome = dados.arquivo_detalhes.name
  }

  const { data, error } = await supabase
    .from('lancamentos')
    .insert({
      competencia_id: dados.competencia_id,
      entregador_id: dados.entregador_id,
      valor_entregas: dados.valor_entregas,
      desconto: dados.desconto || 0,
      descricao: dados.descricao,
      data_vencimento: dados.data_vencimento,
      arquivo_detalhes_url,
      arquivo_detalhes_nome,
      created_by: userData.user?.id,
      status: 'aguardando_nota'
    })
    .select()
    .single()

  if (error) throw error
  return data as Lancamento
}

/**
 * Atualizar lançamento (admin)
 */
export async function atualizarLancamento(id: string, dados: Partial<Lancamento>) {
  const { data, error } = await supabase
    .from('lancamentos')
    .update(dados)
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data as Lancamento
}

/**
 * Deletar lançamento (admin)
 */
export async function deletarLancamento(id: string) {
  const { error } = await supabase
    .from('lancamentos')
    .delete()
    .eq('id', id)

  if (error) throw error
}

/**
 * Enviar nota fiscal para um lançamento (entregador)
 */
export async function enviarNotaParaLancamento(
  lancamentoId: string,
  dados: {
    numero_nota: string
    data_emissao: string
    valor: number
    pdf_url: string
    xml_url?: string
  }
) {
  const { data, error } = await supabase.rpc('enviar_nota_para_lancamento', {
    p_lancamento_id: lancamentoId,
    p_numero_nota: dados.numero_nota,
    p_data_emissao: dados.data_emissao,
    p_valor: dados.valor,
    p_pdf_url: dados.pdf_url,
    p_xml_url: dados.xml_url || null
  })

  if (error) throw error
  return data
}

/**
 * Aprovar lançamento (admin)
 */
export async function aprovarLancamento(id: string) {
  const { error } = await supabase
    .from('lancamentos')
    .update({ status: 'aprovado' })
    .eq('id', id)

  if (error) throw error
}

/**
 * Rejeitar lançamento (admin)
 */
export async function rejeitarLancamento(id: string) {
  const { error } = await supabase
    .from('lancamentos')
    .update({ status: 'rejeitado' })
    .eq('id', id)

  if (error) throw error
}

/**
 * Registrar pagamento do lançamento (admin)
 */
export async function registrarPagamentoLancamento(id: string) {
  const { error } = await supabase
    .from('lancamentos')
    .update({ status: 'pago' })
    .eq('id', id)

  if (error) throw error
}

/**
 * Buscar lançamentos pendentes (aguardando_nota) do entregador logado
 */
export async function getLancamentosPendentes(): Promise<LancamentoCompleto[]> {
  // Buscar o usuário logado
  const { data: userData } = await supabase.auth.getUser()
  if (!userData.user) throw new Error('Usuário não autenticado')

  const { data, error } = await supabase
    .from('vw_lancamentos_completos')
    .select('*')
    .eq('entregador_id', userData.user.id) // ← FILTRO PELO ENTREGADOR LOGADO
    .eq('status', 'aguardando_nota')
    .order('data_vencimento', { ascending: true, nullsFirst: false })

  if (error) throw error
  return data || []
}

/**
 * Estatísticas de lançamentos para o dashboard admin
 */
export async function getEstatisticasLancamentos() {
  const { data, error } = await supabase
    .from('lancamentos')
    .select('status, valor_receber')

  if (error) throw error

  const stats = {
    aguardando_nota: 0,
    nota_enviada: 0,
    aprovados: 0,
    pagos: 0,
    valor_aguardando: 0,
    valor_nota_enviada: 0,
    valor_aprovado: 0,
    valor_pago: 0
  }

  data?.forEach((lanc: any) => {
    if (lanc.status === 'aguardando_nota') {
      stats.aguardando_nota++
      stats.valor_aguardando += lanc.valor_receber || 0
    } else if (lanc.status === 'nota_enviada') {
      stats.nota_enviada++
      stats.valor_nota_enviada += lanc.valor_receber || 0
    } else if (lanc.status === 'aprovado') {
      stats.aprovados++
      stats.valor_aprovado += lanc.valor_receber || 0
    } else if (lanc.status === 'pago') {
      stats.pagos++
      stats.valor_pago += lanc.valor_receber || 0
    }
  })

  return stats
}
