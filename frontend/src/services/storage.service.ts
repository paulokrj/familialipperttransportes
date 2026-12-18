import { supabase } from './supabase'

/**
 * Sanitiza nome do arquivo removendo caracteres especiais
 */
function sanitizarNomeArquivo(nome: string): string {
  // Remove acentos
  const semAcentos = nome.normalize('NFD').replace(/[̀-ͯ]/g, '')

  // Separa nome e extensão
  const ultimoPonto = semAcentos.lastIndexOf('.')
  const nomeBase = ultimoPonto > 0 ? semAcentos.substring(0, ultimoPonto) : semAcentos
  const extensao = ultimoPonto > 0 ? semAcentos.substring(ultimoPonto) : ''

  // Remove tudo que não for letra, número, underscore ou hífen
  const nomeLimpo = nomeBase.replace(/[^a-zA-Z0-9_-]/g, '_').replace(/_+/g, '_')

  return nomeLimpo + extensao
}

/**
 * Faz upload de arquivo para o Supabase Storage
 * Organiza em pastas: cpf-do-usuario/competencia/arquivo
 */
export async function uploadArquivo(
  bucket: 'notas-fiscais' | 'lancamentos-detalhes' | 'contratos',
  file: File,
  path?: string,
  metadata?: { cpf?: string; competencia?: string }
): Promise<string> {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Não autenticado')

  // Se path customizado foi fornecido, usa ele
  if (path) {
    const { data, error } = await supabase.storage
      .from(bucket)
      .upload(path, file, {
        cacheControl: '3600',
        upsert: false
      })

    if (error) throw error
    return data.path
  }

  // Buscar CPF do usuário se não foi fornecido
  let cpfLimpo = metadata?.cpf?.replace(/\D/g, '') || ''

  if (!cpfLimpo) {
    const { data: userData } = await supabase
      .from('usuarios')
      .select('cpf')
      .eq('id', user.id)
      .single()

    cpfLimpo = userData?.cpf?.replace(/\D/g, '') || user.id
  }

  // Estrutura: cpf/competencia/timestamp_arquivo
  const timestamp = Date.now()
  const competencia = metadata?.competencia || 'sem-competencia'
  const nomeArquivoLimpo = sanitizarNomeArquivo(file.name)
  const fileName = `${cpfLimpo}/${competencia}/${timestamp}_${nomeArquivoLimpo}`

  const { data, error } = await supabase.storage
    .from(bucket)
    .upload(fileName, file, {
      cacheControl: '3600',
      upsert: false
    })

  if (error) throw error

  return data.path
}

/**
 * Gera URL assinada para download (válida por 1 hora)
 */
export async function getURLAssinada(
  bucket: 'notas-fiscais' | 'lancamentos-detalhes' | 'contratos',
  path: string
): Promise<string> {
  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(path, 3600) // 1 hora

  if (error) throw error

  return data.signedUrl
}

/**
 * Download direto do arquivo
 */
export async function downloadArquivo(
  bucket: 'notas-fiscais' | 'lancamentos-detalhes' | 'contratos',
  path: string
) {
  const url = await getURLAssinada(bucket, path)
  window.open(url, '_blank')
}

/**
 * Deletar arquivo
 */
export async function deletarArquivo(
  bucket: 'notas-fiscais' | 'lancamentos-detalhes' | 'contratos',
  path: string
) {
  const { error } = await supabase.storage
    .from(bucket)
    .remove([path])

  if (error) throw error
}

/**
 * Validar arquivo PDF
 */
export function validarPDF(file: File): { valido: boolean; erro?: string } {
  if (file.type !== 'application/pdf') {
    return { valido: false, erro: 'Arquivo deve ser PDF' }
  }

  const maxSize = 10 * 1024 * 1024 // 10MB
  if (file.size > maxSize) {
    return { valido: false, erro: 'Arquivo deve ter no máximo 10MB' }
  }

  return { valido: true }
}
