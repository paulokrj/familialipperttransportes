// Edge Function: Enviar email quando contrato é aprovado ou rejeitado
// Deploy: supabase functions deploy enviar-email-contrato-processado

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'

const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY')
const FROM_EMAIL = Deno.env.get('FROM_EMAIL')

interface EmailPayload {
  record: {
    id: string
    cpf: string
    nome: string
    email: string
    contrato_status: string
    contrato_aprovado_em: string
    contrato_justificativa_rejeicao: string | null
  }
}

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const payload: EmailPayload = await req.json()
    const { record } = payload

    const aprovado = record.contrato_status === 'aprovado'
    const dataProcessamento = new Date(record.contrato_aprovado_em).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })

    // Template HTML do email (varia se aprovado ou rejeitado)
    const htmlContent = aprovado ? `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: Arial, sans-serif; background-color: #f5f5f5; margin: 0; padding: 0; }
    .container { max-width: 600px; margin: 40px auto; background-color: white; border: 3px solid #28A745; }
    .header { background-color: #28A745; padding: 30px; text-align: center; }
    .header h1 { color: white; margin: 0; font-size: 24px; }
    .content { padding: 40px 30px; }
    .success-box { background-color: #d4edda; border-left: 4px solid #28A745; padding: 20px; margin: 20px 0; }
    .success-box p { margin: 10px 0; font-size: 16px; }
    .success-box strong { color: #155724; }
    .footer { background-color: #1a1a1a; color: #ccc; padding: 20px; text-align: center; font-size: 12px; }
    .btn { display: inline-block; background-color: #28A745; color: white; padding: 15px 30px; text-decoration: none; border-radius: 4px; margin-top: 20px; font-weight: bold; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>✅ Contrato Aprovado!</h1>
    </div>

    <div class="content">
      <p>Olá <strong>${record.nome}</strong>,</p>

      <p>Temos uma ótima notícia! Seu contrato foi <strong>aprovado</strong>.</p>

      <div class="success-box">
        <p><strong>Status:</strong> Aprovado</p>
        <p><strong>Data de Aprovação:</strong> ${dataProcessamento}</p>
      </div>

      <p>Agora você já pode começar a enviar suas notas fiscais através do portal.</p>

      <a href="https://portal.lipperttransportes.com.br" class="btn">ACESSAR PORTAL</a>

      <p style="margin-top: 30px; font-size: 14px; color: #666;">
        Se você tiver dúvidas, entre em contato com o suporte.
      </p>
    </div>

    <div class="footer">
      <p>Família Lippert Transportes - Portal de Notas Fiscais</p>
      <p>Este é um email automático, não responda.</p>
    </div>
  </div>
</body>
</html>
    ` : `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: Arial, sans-serif; background-color: #f5f5f5; margin: 0; padding: 0; }
    .container { max-width: 600px; margin: 40px auto; background-color: white; border: 3px solid #DC3545; }
    .header { background-color: #DC3545; padding: 30px; text-align: center; }
    .header h1 { color: white; margin: 0; font-size: 24px; }
    .content { padding: 40px 30px; }
    .error-box { background-color: #f8d7da; border-left: 4px solid #DC3545; padding: 20px; margin: 20px 0; }
    .error-box p { margin: 10px 0; font-size: 16px; }
    .error-box strong { color: #721c24; }
    .footer { background-color: #1a1a1a; color: #ccc; padding: 20px; text-align: center; font-size: 12px; }
    .btn { display: inline-block; background-color: #DC3545; color: white; padding: 15px 30px; text-decoration: none; border-radius: 4px; margin-top: 20px; font-weight: bold; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>❌ Contrato Rejeitado</h1>
    </div>

    <div class="content">
      <p>Olá <strong>${record.nome}</strong>,</p>

      <p>Infelizmente, seu contrato foi <strong>rejeitado</strong>.</p>

      <div class="error-box">
        <p><strong>Status:</strong> Rejeitado</p>
        <p><strong>Data:</strong> ${dataProcessamento}</p>
        <p><strong>Motivo:</strong></p>
        <p style="font-style: italic;">${record.contrato_justificativa_rejeicao || 'Não informado'}</p>
      </div>

      <p>Por favor, corrija os problemas apontados e envie o contrato novamente através do portal.</p>

      <a href="https://portal.lipperttransportes.com.br" class="btn">ACESSAR PORTAL</a>

      <p style="margin-top: 30px; font-size: 14px; color: #666;">
        Se você tiver dúvidas, entre em contato com o suporte.
      </p>
    </div>

    <div class="footer">
      <p>Família Lippert Transportes - Portal de Notas Fiscais</p>
      <p>Este é um email automático, não responda.</p>
    </div>
  </div>
</body>
</html>
    `

    // Enviar via Resend API
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${RESEND_API_KEY}`
      },
      body: JSON.stringify({
        from: FROM_EMAIL,
        to: record.email,
        subject: aprovado
          ? '✅ Contrato Aprovado - Lippert Transportes'
          : '❌ Contrato Rejeitado - Ação Necessária',
        html: htmlContent
      })
    })

    if (!response.ok) {
      throw new Error(`Resend API error: ${await response.text()}`)
    }

    return new Response(
      JSON.stringify({ success: true, message: 'Email enviado com sucesso' }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (error) {
    console.error('Erro ao enviar email:', error)
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
