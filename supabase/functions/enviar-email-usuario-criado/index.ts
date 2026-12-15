// Edge Function: Enviar email quando usuário é criado
// Deploy: supabase functions deploy enviar-email-usuario-criado

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'

const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY')
//const FROM_EMAIL = 'noreply@lipperttransportes.com.br' // Configurar domínio verificado no Resend
const FROM_EMAIL = 'onboarding@resend.dev'
interface EmailPayload {
  record: {
    id: string
    cpf: string
    nome: string
    email: string
    tipo_usuario: string
  }
}

serve(async (req) => {
  try {
    const payload: EmailPayload = await req.json()
    const { record } = payload

    // Template HTML do email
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
    .credentials { background-color: #f8f9fa; border-left: 4px solid #A71C3A; padding: 20px; margin: 20px 0; }
    .credentials p { margin: 10px 0; font-size: 16px; }
    .credentials strong { color: #A71C3A; }
    .footer { background-color: #1a1a1a; color: #ccc; padding: 20px; text-align: center; font-size: 12px; }
    .btn { display: inline-block; background-color: #A71C3A; color: white; padding: 15px 30px; text-decoration: none; border-radius: 4px; margin-top: 20px; font-weight: bold; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Bem-vindo à Família Lippert Transportes</h1>
    </div>

    <div class="content">
      <p>Olá <strong>${record.nome}</strong>,</p>

      <p>Sua conta foi criada com sucesso no Portal de Notas Fiscais da Família Lippert Transportes.</p>

      <div class="credentials">
        <p><strong>Tipo de Acesso:</strong> ${record.tipo_usuario === 'gerente' ? 'Gerente' : 'Entregador'}</p>
        <p><strong>CPF/CNPJ:</strong> ${formatCPFouCNPJ(record.cpf)}</p>
        <p><strong>Senha Temporária:</strong> 123456</p>
      </div>

      <p>⚠️ <strong>IMPORTANTE:</strong> No primeiro acesso, você será obrigado a trocar esta senha.</p>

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
        subject: 'Bem-vindo à Família Lippert Transportes - Suas Credenciais de Acesso',
        html: htmlContent
      })
    })

    if (!response.ok) {
      throw new Error(`Resend API error: ${await response.text()}`)
    }

    return new Response(
      JSON.stringify({ success: true, message: 'Email enviado com sucesso' }),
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
