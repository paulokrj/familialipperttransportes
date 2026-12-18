import { supabase } from './supabase'
import { uploadArquivo } from './storage.service'
import type { Lancamento } from '../types'

export interface LancamentoCompleto extends Lancamento {
  competencia_nome: string
  competencia_inicio: string
  competencia_fim: string
  competencia_status: string
  entregador_nome: string
  entregador_cpf: string
  entregador_email: string
  // Dados da nota fiscal (integrada no lançamento)
  nota_pdf_url: string | null
  nota_pdf_nome: string | null
  nota_enviada_em: string | null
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
    // Buscar CPF do entregador para organizar pastas (usa ID da competência)
    const { data: entregadorData } = await supabase
      .from('usuarios')
      .select('cpf')
      .eq('id', dados.entregador_id)
      .single()

    arquivo_detalhes_url = await uploadArquivo(
      'lancamentos-detalhes',
      dados.arquivo_detalhes,
      undefined,
      {
        cpf: entregadorData?.cpf,
        competencia: dados.competencia_id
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
 * Simplificado: só upload de PDF
 */
export async function enviarNotaParaLancamento(
  lancamentoId: string,
  dados: {
    pdf_url: string
    pdf_nome: string
  }
) {
  const { data, error } = await supabase.rpc('enviar_nota_para_lancamento', {
    p_lancamento_id: lancamentoId,
    p_pdf_url: dados.pdf_url,
    p_pdf_nome: dados.pdf_nome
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
