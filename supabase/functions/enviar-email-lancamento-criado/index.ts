// Edge Function: Notificar entregador sobre novo lançamento
// Deploy: supabase functions deploy enviar-email-lancamento-criado

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY')
const FROM_EMAIL = 'noreply@lipperttransportes.com.br'
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SUPABASE_SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

interface LancamentoPayload {
  record: {
    id: string
    competencia_id: string
    entregador_id: string
    valor_entregas: number
    desconto: number
    valor_receber: number
    data_vencimento: string | null
  }
}

serve(async (req) => {
  try {
    const payload: LancamentoPayload = await req.json()
    const { record } = payload

    // Buscar dados do entregador e competência
    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY)

    const { data: entregador } = await supabase
      .from('usuarios')
      .select('nome, email')
      .eq('id', record.entregador_id)
      .single()

    const { data: competencia } = await supabase
      .from('competencias')
      .select('nome, data_inicio, data_fim')
      .eq('id', record.competencia_id)
      .single()

    if (!entregador || !competencia) {
      throw new Error('Dados não encontrados')
    }

    // Template HTML
    const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: Arial, sans-serif; background-color: #f5f5f5; margin: 0; padding: 0; }
    .container { max-width: 600px; margin: 40px auto; background-color: white; border: 3px solid #A71C3A; }
    .header { background-color: #A71C3A; padding: 30px; text-align: center; }
    .header h1 { color: white; margin: 0; font-size: 24px; }
    .content { padding: 40px 30px; }
    .info-box { background-color: #fff3cd; border-left: 4px solid #ffc107; padding: 20px; margin: 20px 0; }
    .valores { background-color: #f8f9fa; padding: 20px; margin: 20px 0; border-radius: 8px; }
    .valores p { margin: 10px 0; font-size: 16px; display: flex; justify-content: space-between; }
    .valor-destaque { font-size: 24px; font-weight: bold; color: #A71C3A; }
    .footer { background-color: #1a1a1a; color: #ccc; padding: 20px; text-align: center; font-size: 12px; }
    .btn { display: inline-block; background-color: #A71C3A; color: white; padding: 15px 30px; text-decoration: none; border-radius: 4px; margin-top: 20px; font-weight: bold; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Novo Lançamento Disponível</h1>
    </div>

    <div class="content">
      <p>Olá <strong>${entregador.nome}</strong>,</p>

      <p>Um novo lançamento foi criado para você:</p>

      <div class="info-box">
        <p><strong>Competência:</strong> ${competencia.nome}</p>
        <p><strong>Período:</strong> ${formatData(competencia.data_inicio)} a ${formatData(competencia.data_fim)}</p>
        ${record.data_vencimento ? `<p><strong>Vencimento:</strong> ${formatData(record.data_vencimento)}</p>` : ''}
      </div>

      <div class="valores">
        <p><span>Valor das Entregas:</span> <span>${formatMoeda(record.valor_entregas)}</span></p>
        <p><span>Desconto:</span> <span style="color: #dc3545;">-${formatMoeda(record.desconto)}</span></p>
        <hr style="border: none; border-top: 2px solid #dee2e6; margin: 15px 0;">
        <p><span>Valor a Receber:</span> <span class="valor-destaque">${formatMoeda(record.valor_receber)}</span></p>
      </div>

      <p>⚠️ <strong>Ação necessária:</strong> Você precisa enviar a nota fiscal para este lançamento.</p>

      <a href="https://portal.lipperttransportes.com.br/entregador/lancamento/${record.id}" class="btn">VER LANÇAMENTO</a>
    </div>

    <div class="footer">
      <p>Lippert Transportes - Portal de Notas Fiscais</p>
      <p>Este é um email automático, não responda.</p>
    </div>
  </div>
</body>
</html>
    `

    // Enviar email
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${RESEND_API_KEY}`
      },
      body: JSON.stringify({
        from: FROM_EMAIL,
        to: entregador.email,
        subject: `Novo Lançamento - ${competencia.nome}`,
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

function formatMoeda(valor: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(valor)
}

function formatData(data: string): string {
  return new Date(data + 'T00:00:00').toLocaleDateString('pt-BR')
}
