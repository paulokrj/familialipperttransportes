// Edge Function: Notificar admins/gerentes sobre nota fiscal enviada
// Deploy: supabase functions deploy enviar-email-nota-enviada

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY')
const FROM_EMAIL = 'noreply@lipperttransportes.com.br'
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SUPABASE_SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

interface NotaFiscalPayload {
  record: {
    id: string
    entregador_id: string
    competencia_id: string
    numero_nota: string
    valor: number
    data_emissao: string
    status: string
  }
}

serve(async (req) => {
  try {
    const payload: NotaFiscalPayload = await req.json()
    const { record } = payload

    // Só envia email se a nota acabou de ser enviada (aguardando_conferencia)
    if (record.status !== 'aguardando_conferencia') {
      return new Response(
        JSON.stringify({ success: true, message: 'Status não requer notificação' }),
        { headers: { 'Content-Type': 'application/json' } }
      )
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY)

    // Buscar dados
    const { data: entregador } = await supabase
      .from('usuarios')
      .select('nome, cpf')
      .eq('id', record.entregador_id)
      .single()

    const { data: competencia } = await supabase
      .from('competencias')
      .select('nome')
      .eq('id', record.competencia_id)
      .single()

    // Buscar emails de admins e gerentes
    const { data: admins } = await supabase
      .from('usuarios')
      .select('email')
      .in('tipo_usuario', ['admin', 'gerente'])
      .eq('ativo', true)

    if (!entregador || !competencia || !admins || admins.length === 0) {
      throw new Error('Dados não encontrados')
    }

    const emailsDestino = admins.map(a => a.email)

    // Template HTML
    const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: Arial, sans-serif; background-color: #f5f5f5; margin: 0; padding: 0; }
    .container { max-width: 600px; margin: 40px auto; background-color: white; border: 3px solid #A71C3A; }
    .header { background-color: #2196f3; padding: 30px; text-align: center; }
    .header h1 { color: white; margin: 0; font-size: 24px; }
    .content { padding: 40px 30px; }
    .info-box { background-color: #d1ecf1; border-left: 4px solid #17a2b8; padding: 20px; margin: 20px 0; }
    .info-box p { margin: 10px 0; font-size: 16px; }
    .footer { background-color: #1a1a1a; color: #ccc; padding: 20px; text-align: center; font-size: 12px; }
    .btn { display: inline-block; background-color: #A71C3A; color: white; padding: 15px 30px; text-decoration: none; border-radius: 4px; margin-top: 20px; font-weight: bold; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Nova Nota Fiscal para Conferência</h1>
    </div>

    <div class="content">
      <p>Uma nova nota fiscal foi enviada e aguarda conferência:</p>

      <div class="info-box">
        <p><strong>Entregador:</strong> ${entregador.nome}</p>
        <p><strong>CPF/CNPJ:</strong> ${formatCPFouCNPJ(entregador.cpf)}</p>
        <p><strong>Competência:</strong> ${competencia.nome}</p>
        <p><strong>Número da Nota:</strong> ${record.numero_nota}</p>
        <p><strong>Valor:</strong> ${formatMoeda(record.valor)}</p>
        <p><strong>Data de Emissão:</strong> ${formatData(record.data_emissao)}</p>
      </div>

      <p>⚠️ <strong>Ação necessária:</strong> Acesse o portal para conferir e aprovar/rejeitar a nota fiscal.</p>

      <a href="https://portal.lipperttransportes.com.br/admin/notas" class="btn">CONFERIR NOTA</a>
    </div>

    <div class="footer">
      <p>Lippert Transportes - Portal de Notas Fiscais</p>
      <p>Este é um email automático, não responda.</p>
    </div>
  </div>
</body>
</html>
    `

    // Enviar email para todos os admins/gerentes
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${RESEND_API_KEY}`
      },
      body: JSON.stringify({
        from: FROM_EMAIL,
        to: emailsDestino,
        subject: `Nova Nota Fiscal - ${entregador.nome} - NF ${record.numero_nota}`,
        html: htmlContent
      })
    })

    if (!response.ok) {
      throw new Error(`Resend API error: ${await response.text()}`)
    }

    return new Response(
      JSON.stringify({ success: true }),
      { headers: { 'Content-Type': 'application/json' } }
    )
  } catch (error) {
    console.error('Erro ao enviar email:', error)
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    )
  }
})

function formatCPFouCNPJ(cpf: string): string {
  const limpo = cpf.replace(/\D/g, '')
  if (limpo.length === 11) {
    return limpo.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4')
  } else if (limpo.length === 14) {
    return limpo.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5')
  }
  return cpf
}

function formatMoeda(valor: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(valor)
}

function formatData(data: string): string {
  return new Date(data + 'T00:00:00').toLocaleDateString('pt-BR')
}
