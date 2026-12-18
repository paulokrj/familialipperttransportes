export interface Usuario {
  id: string
  cpf: string // Pode ser CPF (11) ou CNPJ (14)
  nome: string
  email: string
  telefone: string | null
  tipo_usuario: 'entregador' | 'gerente' | 'admin'
  ativo: boolean
  precisa_trocar_senha: boolean
  termos_aceito_em: string | null
  contrato_assinado_em: string | null
  contrato_status: 'pendente_assinatura' | 'aguardando_aprovacao' | 'aprovado' | 'rejeitado'
  contrato_aprovado_por: string | null
  contrato_aprovado_em: string | null
  contrato_justificativa_rejeicao: string | null
  created_at: string
  updated_at: string
}

export interface Competencia {
  id: string
  nome: string
  descricao: string | null
  data_inicio: string
  data_fim: string
  status: 'aberta' | 'fechada'
  observacoes: string | null
  created_at: string
  updated_at: string
}

export interface NotaFiscal {
  id: string
  entregador_id: string
  competencia_id: string
  numero_nota: string
  valor: number
  data_emissao: string
  pdf_url: string
  pdf_nome: string
  xml_url: string | null
  xml_nome: string | null
  protocolo: string
  status: 'aguardando_conferencia' | 'aprovada' | 'rejeitada' | 'paga'
  justificativa_rejeicao: string | null
  data_aprovacao: string | null
  data_pagamento: string | null
  valor_pago: number | null
  aprovado_por: string | null
  pago_por: string | null
  observacoes: string | null
  created_at: string
  updated_at: string
}

export interface Endereco {
  id: string
  usuario_id: string
  cep: string | null
  logradouro: string
  numero: string | null
  complemento: string | null
  bairro: string
  cidade: string
  estado: string
  principal: boolean
  created_at: string
  updated_at: string
}

export interface ContaBancaria {
  id: string
  usuario_id: string
  banco_codigo: string
  banco_nome: string
  tipo_conta: 'corrente' | 'poupanca' | 'pagamento'
  agencia: string
  agencia_digito: string | null
  conta: string
  conta_digito: string
  titular_nome: string
  titular_cpf: string
  pix_tipo: 'cpf' | 'cnpj' | 'email' | 'telefone' | 'aleatoria' | null
  pix_chave: string | null
  principal: boolean
  ativo: boolean
  created_at: string
  updated_at: string
}

export interface Lancamento {
  id: string
  competencia_id: string
  entregador_id: string
  valor_entregas: number
  desconto: number
  valor_receber: number
  descricao: string | null
  status: 'aguardando_nota' | 'nota_enviada' | 'aprovado' | 'rejeitado' | 'pago'
  nota_fiscal_id: string | null
  data_vencimento: string | null
  arquivo_detalhes_url: string | null
  arquivo_detalhes_nome: string | null
  created_at: string
  updated_at: string
  created_by: string | null
}
