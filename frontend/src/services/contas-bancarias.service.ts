import { supabase } from './supabase'
import type { ContaBancaria } from '../types'

/**
 * Buscar contas bancárias de um usuário
 */
export async function buscarContasBancarias(usuarioId: string): Promise<ContaBancaria[]> {
  const { data, error } = await supabase
    .from('contas_bancarias')
    .select('*')
    .eq('usuario_id', usuarioId)
    .eq('ativo', true)
    .order('principal', { ascending: false })

  if (error) throw error
  return data || []
}

/**
 * Buscar conta bancária principal de um usuário
 */
export async function buscarContaPrincipal(usuarioId: string): Promise<ContaBancaria | null> {
  const { data, error } = await supabase
    .from('contas_bancarias')
    .select('*')
    .eq('usuario_id', usuarioId)
    .eq('principal', true)
    .eq('ativo', true)
    .single()

  if (error && error.code !== 'PGRST116') throw error // PGRST116 = not found
  return data
}

/**
 * Criar conta bancária
 */
export async function criarContaBancaria(conta: Omit<ContaBancaria, 'id' | 'created_at' | 'updated_at'>) {
  // Se for principal, desmarcar outras contas como principal
  if (conta.principal) {
    await supabase
      .from('contas_bancarias')
      .update({ principal: false })
      .eq('usuario_id', conta.usuario_id)
  }

  const { data, error } = await supabase
    .from('contas_bancarias')
    .insert(conta)
    .select()
    .single()

  if (error) throw error
  return data as ContaBancaria
}

/**
 * Atualizar conta bancária
 */
export async function atualizarContaBancaria(
  id: string,
  updates: Partial<Omit<ContaBancaria, 'id' | 'usuario_id' | 'created_at' | 'updated_at'>>
) {
  // Se está marcando como principal, desmarcar outras
  if (updates.principal) {
    const { data: contaAtual } = await supabase
      .from('contas_bancarias')
      .select('usuario_id')
      .eq('id', id)
      .single()

    if (contaAtual) {
      await supabase
        .from('contas_bancarias')
        .update({ principal: false })
        .eq('usuario_id', contaAtual.usuario_id)
        .neq('id', id)
    }
  }

  const { data, error } = await supabase
    .from('contas_bancarias')
    .update(updates)
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data as ContaBancaria
}

/**
 * Deletar conta bancária (soft delete - marca como inativa)
 */
export async function deletarContaBancaria(id: string) {
  const { error } = await supabase
    .from('contas_bancarias')
    .update({ ativo: false })
    .eq('id', id)

  if (error) throw error
}

/**
 * Lista de bancos brasileiros mais comuns
 */
export const BANCOS_COMUNS = [
  { codigo: '001', nome: 'Banco do Brasil' },
  { codigo: '033', nome: 'Santander' },
  { codigo: '104', nome: 'Caixa Econômica Federal' },
  { codigo: '237', nome: 'Bradesco' },
  { codigo: '341', nome: 'Itaú' },
  { codigo: '756', nome: 'Sicoob' },
  { codigo: '748', nome: 'Sicredi' },
  { codigo: '077', nome: 'Banco Inter' },
  { codigo: '260', nome: 'Nubank' },
  { codigo: '290', nome: 'PagSeguro' },
  { codigo: '323', nome: 'Mercado Pago' },
  { codigo: '336', nome: 'C6 Bank' },
  { codigo: '380', nome: 'PicPay' },
  { codigo: '422', nome: 'Safra' },
  { codigo: '070', nome: 'BRB' }
]
