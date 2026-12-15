/**
 * Formata valor monetário
 */
export function formatMoeda(valor: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(valor)
}

/**
 * Formata data para exibição
 * Fix: interpreta a data como local (não UTC) para evitar problemas de timezone
 */
export function formatData(data: string): string {
  // Se a data vem no formato YYYY-MM-DD, força interpretação local
  if (/^\d{4}-\d{2}-\d{2}/.test(data)) {
    const [year, month, day] = data.split('T')[0].split('-').map(Number)
    return new Date(year, month - 1, day).toLocaleDateString('pt-BR')
  }
  return new Date(data).toLocaleDateString('pt-BR')
}

/**
 * Formata data e hora
 * Fix: interpreta a data como local para timestamps completos
 */
export function formatDataHora(data: string): string {
  // Para timestamps completos (com hora), new Date() já interpreta corretamente
  // Mas garantimos que datas YYYY-MM-DD sejam tratadas como local
  if (/^\d{4}-\d{2}-\d{2}$/.test(data)) {
    const [year, month, day] = data.split('-').map(Number)
    return new Date(year, month - 1, day).toLocaleString('pt-BR')
  }
  return new Date(data).toLocaleString('pt-BR')
}

/**
 * Formata telefone
 */
export function formatTelefone(telefone: string): string {
  const limpo = telefone.replace(/\D/g, '')
  if (limpo.length === 11) {
    return limpo.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3')
  }
  if (limpo.length === 10) {
    return limpo.replace(/(\d{2})(\d{4})(\d{4})/, '($1) $2-$3')
  }
  return telefone
}

/**
 * Formata CPF
 */
export function formatCPF(cpf: string): string {
  const limpo = cpf.replace(/\D/g, '')
  if (limpo.length !== 11) return cpf
  return limpo.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4')
}

/**
 * Formata CNPJ
 */
export function formatCNPJ(cnpj: string): string {
  const limpo = cnpj.replace(/\D/g, '')
  if (limpo.length !== 14) return cnpj
  return limpo.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5')
}

/**
 * Formata CPF ou CNPJ automaticamente baseado no tamanho
 */
export function formatCPFouCNPJ(valor: string): string {
  const limpo = valor.replace(/\D/g, '')

  if (limpo.length <= 11) {
    // CPF
    if (limpo.length === 11) {
      return limpo.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4')
    }
    // Parcial
    if (limpo.length > 6) {
      return limpo.replace(/(\d{3})(\d{3})(\d{0,3})/, '$1.$2.$3')
    }
    if (limpo.length > 3) {
      return limpo.replace(/(\d{3})(\d{0,3})/, '$1.$2')
    }
    return limpo
  } else {
    // CNPJ
    if (limpo.length === 14) {
      return limpo.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5')
    }
    // Parcial
    if (limpo.length > 12) {
      return limpo.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{0,2})/, '$1.$2.$3/$4-$5')
    }
    if (limpo.length > 8) {
      return limpo.replace(/(\d{2})(\d{3})(\d{3})(\d{0,4})/, '$1.$2.$3/$4')
    }
    if (limpo.length > 5) {
      return limpo.replace(/(\d{2})(\d{3})(\d{0,3})/, '$1.$2.$3')
    }
    if (limpo.length > 2) {
      return limpo.replace(/(\d{2})(\d{0,3})/, '$1.$2')
    }
    return limpo
  }
}

/**
 * Formata CEP
 */
export function formatCEP(cep: string): string {
  const limpo = cep.replace(/\D/g, '')
  return limpo.replace(/(\d{5})(\d{3})/, '$1-$2')
}
