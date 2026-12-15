import { supabase } from './supabase'

/**
 * Busca dados do dashboard admin
 */
export async function getDashboardAdmin() {
  const { data, error } = await supabase
    .from('vw_dashboard_admin')
    .select('*')
    .single()

  if (error) throw error

  return data || {
    total_entregadores_ativos: 0,
    total_notas_recebidas: 0,
    notas_aguardando: 0,
    notas_aprovadas: 0,
    notas_rejeitadas: 0,
    notas_pagas: 0,
    total_financeiro_recebido: 0,
    total_aprovado_pagamento: 0,
    total_pago: 0,
    total_pendente_pagamento: 0
  }
}

/**
 * Busca entregadores pendentes de envio
 */
export async function getEntregadoresPendentes(competenciaId?: string) {
  let query = supabase
    .from('vw_entregadores_pendentes')
    .select('*')
    .eq('pendente_envio', true)

  if (competenciaId) {
    query = query.eq('competencia_id', competenciaId)
  }

  const { data, error } = await query.order('nome')

  if (error) throw error
  return data || []
}
