/**
 * Converte CPF ou CNPJ para email interno usado no Supabase Auth
 * Ex: 12345678901 → 12345678901@lippert.app
 * Ex: 12345678000190 → 12345678000190@lippert.app
 */
export function cpfToEmail(cpfOuCnpj: string): string {
  // Remove caracteres não numéricos
  const limpo = cpfOuCnpj.replace(/\D/g, '')
  return `${limpo}@lippert.app`
}

/**
 * Extrai CPF/CNPJ do email interno
 * Ex: 12345678901@lippert.app → 12345678901
 */
export function emailToCpf(email: string): string {
  return email.split('@')[0]
}

/**
 * Formata CPF para exibição
 * Ex: 12345678901 → 123.456.789-01
 */
export function formatCPF(cpf: string): string {
  const cpfLimpo = cpf.replace(/\D/g, '')
  return cpfLimpo.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4')
}

/**
 * Remove formatação do CPF/CNPJ
 * Ex: 123.456.789-01 → 12345678901
 * Ex: 12.345.678/0001-90 → 12345678000190
 */
export function cleanCPF(cpfOuCnpj: string): string {
  return cpfOuCnpj.replace(/\D/g, '')
}
