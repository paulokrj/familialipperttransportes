import { supabase } from './supabase'
import type { Endereco } from '../types'

/**
 * Buscar endereços de um usuário
 */
export async function buscarEnderecos(usuarioId: string): Promise<Endereco[]> {
  const { data, error } = await supabase
    .from('enderecos')
    .select('*')
    .eq('usuario_id', usuarioId)
    .order('principal', { ascending: false })

  if (error) throw error
  return data || []
}

/**
 * Buscar endereço principal de um usuário
 */
export async function buscarEnderecoPrincipal(usuarioId: string): Promise<Endereco | null> {
  const { data, error } = await supabase
    .from('enderecos')
    .select('*')
    .eq('usuario_id', usuarioId)
    .eq('principal', true)
    .single()

  if (error && error.code !== 'PGRST116') throw error // PGRST116 = not found
  return data
}

/**
 * Criar endereço
 */
export async function criarEndereco(endereco: Omit<Endereco, 'id' | 'created_at' | 'updated_at'>) {
  // Se for principal, desmarcar outros endereços como principal
  if (endereco.principal) {
    await supabase
      .from('enderecos')
      .update({ principal: false })
      .eq('usuario_id', endereco.usuario_id)
  }

  const { data, error } = await supabase
    .from('enderecos')
    .insert(endereco)
    .select()
    .single()

  if (error) throw error
  return data as Endereco
}

/**
 * Atualizar endereço
 */
export async function atualizarEndereco(
  id: string,
  updates: Partial<Omit<Endereco, 'id' | 'usuario_id' | 'created_at' | 'updated_at'>>
) {
  // Se está marcando como principal, desmarcar outros
  if (updates.principal) {
    const { data: enderecoAtual } = await supabase
      .from('enderecos')
      .select('usuario_id')
      .eq('id', id)
      .single()

    if (enderecoAtual) {
      await supabase
        .from('enderecos')
        .update({ principal: false })
        .eq('usuario_id', enderecoAtual.usuario_id)
        .neq('id', id)
    }
  }

  const { data, error } = await supabase
    .from('enderecos')
    .update(updates)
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

/**
 * Buscar CEP via API ViaCEP
 */
export async function buscarCEP(cep: string) {
  const cepLimpo = cep.replace(/\D/g, '')

  if (cepLimpo.length !== 8) {
    throw new Error('CEP inválido')
  }

  const response = await fetch(`https://viacep.com.br/ws/${cepLimpo}/json/`)
  const data = await response.json()

  if (data.erro) {
    throw new Error('CEP não encontrado')
  }

  return {
    cep: cepLimpo,
    logradouro: data.logradouro,
    bairro: data.bairro,
    cidade: data.localidade,
    estado: data.uf
  }
}
