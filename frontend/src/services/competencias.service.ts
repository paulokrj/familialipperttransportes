import { supabase } from './supabase'
import type { Competencia } from '../types'

/**
 * Lista todas as competências
 */
export async function listarCompetencias() {
  const { data, error } = await supabase
    .from('competencias')
    .select('*')
    .order('data_inicio', { ascending: false })

  if (error) throw error
  return data as Competencia[]
}

/**
 * Lista apenas competências abertas
 */
export async function listarCompetenciasAbertas() {
  const { data, error } = await supabase
    .from('competencias')
    .select('*')
    .eq('status', 'aberta')
    .order('data_fim', { ascending: true })

  if (error) throw error
  return data as Competencia[]
}

/**
 * Busca competência por ID
 */
export async function buscarCompetenciaPorId(id: string) {
  const { data, error } = await supabase
    .from('competencias')
    .select('*')
    .eq('id', id)
    .single()

  if (error) throw error
  return data as Competencia
}

/**
 * Busca competência atual (primeira aberta)
 */
export async function getCompetenciaAtual() {
  const { data, error } = await supabase
    .from('competencias')
    .select('*')
    .eq('status', 'aberta')
    .gte('data_fim', new Date().toISOString().split('T')[0])
    .order('data_fim', { ascending: true })
    .limit(1)
    .single()

  if (error) throw error
  return data as Competencia
}

/**
 * Cria nova competência (admin)
 */
export async function criarCompetencia(dados: {
  nome: string
  descricao?: string
  data_inicio: string
  data_fim: string
  observacoes?: string
}) {
  const { data, error } = await supabase
    .from('competencias')
    .insert({
      ...dados,
      status: 'aberta'
    })
    .select()
    .single()

  if (error) throw error
  return data as Competencia
}

/**
 * Atualizar competência (admin)
 */
export async function atualizarCompetencia(id: string, dados: Partial<Competencia>) {
  const { data, error } = await supabase
    .from('competencias')
    .update(dados)
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data as Competencia
}

/**
 * Fechar competência (admin)
 */
export async function fecharCompetencia(id: string) {
  const { data, error } = await supabase
    .from('competencias')
    .update({ status: 'fechada' })
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data as Competencia
}

/**
 * Reabrir competência (admin)
 */
export async function reabrirCompetencia(id: string) {
  const { data, error } = await supabase
    .from('competencias')
    .update({ status: 'aberta' })
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data as Competencia
}
