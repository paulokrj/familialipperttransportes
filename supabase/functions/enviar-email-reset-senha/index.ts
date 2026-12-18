// Edge Function: Enviar email de reset de senha
// Deploy: supabase functions deploy enviar-email-reset-senha

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'

const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY')
const FROM_EMAIL = Deno.env.get('FROM_EMAIL')
const FRONTEND_URL = Deno.env.get('FRONTEND_URL') || 'http://localhost:3000'

interface ResetEmailPayload {
  email: string
  nome: string
  token: string
}

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const payload: ResetEmailPayload = await req.json()
    const { email, nome, token } = payload

    const resetLink = `${FRONTEND_URL}/redefinir-senha?token=${token}`

    // Template HTML do email
    const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body {
      font-family: Arial, sans-serif;
      background-color: #f5f5f5;
      margin: 0;
      padding: 0;
    }
    .container {
      max-width: 600px;
      margin: 40px auto;
      background-color: white;
      border: 3px solid #A71C3A;
    }
    .header {
      background-color: #A71C3A;
      padding: 30px;
      text-align: center;
    }
    .header h1 {
      color: white;
      margin: 0;
      font-size: 24px;
    }
    .content {
      padding: 40px 30px;
    }
    .alert-box {
      background-color: #fff9e6;
      border-left: 4px solid #ff9800;
      padding: 20px;
      margin: 20px 0;
    }
    .alert-box p {
      margin: 5px 0;
      font-size: 14px;
      color: #ff9800;
    }
    .btn {
      display: inline-block;
      background-color: #A71C3A;
      color: white !important;
      padding: 15px 40px;
      text-decoration: none;
      border-radius: 6px;
      margin-top: 20px;
      font-weight: bold;
      text-align: center;
    }
    .btn:hover {
      background-color: #8A1630;
    }
    .footer {
      background-color: #1a1a1a;
      color: #ccc;
      padding: 20px;
      text-align: center;
      font-size: 12px;
    }
    .footer a {
      color: #A71C3A;
      text-decoration: none;
    }
    code {
      background-color: #f8f9fa;
      padding: 2px 6px;
      border-radius: 3px;
      font-family: 'Courier New', monospace;
      color: #A71C3A;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🔐 Recuperação de Senha</h1>
    </div>

    <div class="content">
      <p>Olá <strong>${nome}</strong>,</p>

      <p>Recebemos uma solicitação para redefinir a senha da sua conta no <strong>Portal de Notas Fiscais da Família Lippert Transportes</strong>.</p>

      <div class="alert-box">
        <p><strong>⚠️ IMPORTANTE:</strong></p>
        <p>• Este link é válido por <strong>24 horas</strong></p>
        <p>• Não compartilhe este link com ninguém</p>
        <p>• Se você não solicitou esta alteração, ignore este email</p>
      </div>

      <p>Clique no botão abaixo para criar uma nova senha:</p>

      <div style="text-align: center; margin: 30px 0;">
        <a href="${resetLink}" class="btn">REDEFINIR MINHA SENHA</a>
      </div>

      <p style="margin-top: 30px; font-size: 14px; color: #666;">
        Se o botão não funcionar, copie e cole este link no seu navegador:
      </p>
      <p style="font-size: 12px; word-break: break-all; color: #666;">
        <code>${resetLink}</code>
      </p>

      <p style="margin-top: 30px; font-size: 14px; color: #666;">
        Se você não solicitou a recuperação de senha, sua conta continua segura e você pode ignorar este email.
      </p>
    </div>

    <div class="footer">
      <p><strong>Família Lippert Transportes</strong></p>
      <p>Portal de Notas Fiscais</p>
      <p style="margin-top: 10px;">Este é um email automático, não responda.</p>
    </div>
  </div>
</body>
</html>
    `

    // Versão texto simples
    const textContent = `
Olá ${nome},

Recebemos uma solicitação para redefinir a senha da sua conta no Portal de Notas Fiscais da Família Lippert Transportes.

IMPORTANTE:
- Este link é válido por 24 horas
- Não compartilhe este link com ninguém
- Se você não solicitou esta alteração, ignore este email

Acesse o link abaixo para criar uma nova senha:
${resetLink}

Se você não solicitou a recuperação de senha, sua conta continua segura e você pode ignorar este email.

---
Família Lippert Transportes - Portal de Notas Fiscais
Este é um email automático, não responda.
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
        to: email,
        subject: '🔐 Recuperação de Senha - Lippert Transportes',
        html: htmlContent,
        text: textContent
      })
    })

    const responseData = await response.json()

    if (!response.ok) {
      console.error('Resend API error:', responseData)
      throw new Error(`Resend API error: ${JSON.stringify(responseData)}`)
    }

    console.log('Email enviado com sucesso:', responseData)

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Email de recuperação enviado com sucesso',
        emailId: responseData.id
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200
      }
    )

  } catch (error) {
    console.error('Erro ao enviar email:', error)

    return new Response(
      JSON.stringify({
        success: false,
        message: 'Erro ao enviar email',
        error: error.message
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500
      }
    )
  }
})
