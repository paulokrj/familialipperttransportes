import { useState, useEffect, FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Header } from '../../components/layout/Header'
import { Container } from '../../components/layout/Container'
import { Card } from '../../components/common/Card'
import { Input } from '../../components/common/Input'
import { InputMoeda } from '../../components/common/InputMoeda'
import { Button } from '../../components/common/Button'
import { Loading } from '../../components/common/Loading'
import { StatusBadge } from '../../components/common/StatusBadge'
import { listarLancamentos, enviarNotaParaLancamento, type LancamentoCompleto } from '../../services/lancamentos.service'
import { uploadArquivo, validarPDF, downloadArquivo } from '../../services/storage.service'
import { formatMoeda, formatData } from '../../utils/formatters'

export function DetalhesLancamento() {
  const navigate = useNavigate()
  const { id } = useParams<{ id: string }>()
  const [lancamento, setLancamento] = useState<LancamentoCompleto | null>(null)
  const [loading, setLoading] = useState(true)
  const [enviando, setEnviando] = useState(false)

  const [pdfFile, setPdfFile] = useState<File | null>(null)
  const [erro, setErro] = useState('')

  useEffect(() => {
    carregarLancamento()
  }, [id])

  async function carregarLancamento() {
    try {
      if (!id) {
        navigate('/entregador/dashboard')
        return
      }

      const lancamentos = await listarLancamentos()
      const lanc = lancamentos.find(l => l.id === id)

      if (!lanc) {
        alert('Lançamento não encontrado')
        navigate('/entregador/dashboard')
        return
      }

      setLancamento(lanc)
    } catch (error: any) {
      setErro('Erro ao carregar lançamento: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  function handlePdfChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (file) {
      const validacao = validarPDF(file)
      if (!validacao.valido) {
        setErro(validacao.erro!)
        setPdfFile(null)
        return
      }
      setPdfFile(file)
      setErro('')
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setErro('')
    setEnviando(true)

    try {
      if (!lancamento) return
      if (!pdfFile) {
        throw new Error('PDF é obrigatório')
      }

      // Upload PDF com organização por CPF/competência
      const pdfPath = await uploadArquivo(
        'notas-fiscais',
        pdfFile,
        undefined,
        {
          cpf: lancamento.entregador_cpf,
          competencia: lancamento.competencia_nome?.toLowerCase().replace(/\s+/g, '-')
        }
      )

      // Gerar número da nota automaticamente (timestamp + ID curto)
      const numeroNota = `NF-${Date.now()}-${lancamento.id.substring(0, 8).toUpperCase()}`

      // Data de emissão = hoje
      const dataEmissao = new Date().toISOString().split('T')[0]

      // Enviar nota vinculada ao lançamento
      await enviarNotaParaLancamento(lancamento.id, {
        numero_nota: numeroNota,
        valor: lancamento.valor_receber, // Usa o valor do lançamento
        data_emissao: dataEmissao,
        pdf_url: pdfPath
      })

      alert('Nota enviada com sucesso!')
      navigate('/entregador/dashboard')
    } catch (error: any) {
      setErro(error.message || 'Erro ao enviar nota')
    } finally {
      setEnviando(false)
    }
  }

  if (loading) return <Loading message="Carregando lançamento..." />

  if (!lancamento) {
    return (
      <>
        <Header />
        <Container>
          <Card>
            <p style={{ textAlign: 'center', color: '#666', margin: 0 }}>
              Lançamento não encontrado.
            </p>
          </Card>
        </Container>
      </>
    )
  }

  return (
    <>
      <Header />
      <Container>
        {/* Informações do Lançamento */}
        <Card title={`📋 ${lancamento.competencia_nome}`}>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
            gap: '20px',
            marginBottom: '30px'
          }}>
            <div>
              <p style={{ margin: '0 0 5px 0', fontSize: '14px', color: '#666' }}>Período da Competência</p>
              <p style={{ margin: 0, fontSize: '16px', fontWeight: 'bold' }}>
                {formatData(lancamento.competencia_inicio)} a {formatData(lancamento.competencia_fim)}
              </p>
            </div>
            <div>
              <p style={{ margin: '0 0 5px 0', fontSize: '14px', color: '#666' }}>Valor das Entregas</p>
              <p style={{ margin: 0, fontSize: '18px', fontWeight: '600', color: '#333' }}>
                {formatMoeda(lancamento.valor_entregas)}
              </p>
            </div>
            <div>
              <p style={{ margin: '0 0 5px 0', fontSize: '14px', color: '#666' }}>Desconto</p>
              <p style={{ margin: 0, fontSize: '18px', fontWeight: '600', color: '#dc3545' }}>
                -{formatMoeda(lancamento.desconto)}
              </p>
            </div>
            <div>
              <p style={{ margin: '0 0 5px 0', fontSize: '14px', color: '#666' }}>Valor a Receber</p>
              <p style={{ margin: 0, fontSize: '20px', fontWeight: 'bold', color: '#1a1a1a' }}>
                {formatMoeda(lancamento.valor_receber)}
              </p>
            </div>
            {lancamento.data_vencimento && (
              <div>
                <p style={{ margin: '0 0 5px 0', fontSize: '14px', color: '#666' }}>Vencimento</p>
                <p style={{ margin: 0, fontSize: '16px', fontWeight: 'bold' }}>
                  {formatData(lancamento.data_vencimento)}
                </p>
              </div>
            )}
            <div>
              <p style={{ margin: '0 0 5px 0', fontSize: '14px', color: '#666' }}>Status</p>
              <StatusBadge status={lancamento.status} />
            </div>
          </div>

          {lancamento.descricao && (
            <div style={{
              backgroundColor: '#f8f9fa',
              padding: '15px',
              borderRadius: '6px',
              marginBottom: '20px',
              border: '1px solid #e9ecef'
            }}>
              <p style={{ margin: '0 0 5px 0', fontSize: '14px', color: '#666', fontWeight: 'bold' }}>
                Observação do Admin:
              </p>
              <p style={{ margin: 0, fontSize: '14px', color: '#333' }}>
                {lancamento.descricao}
              </p>
            </div>
          )}

          {lancamento.arquivo_detalhes_url && (
            <div style={{
              backgroundColor: '#e3f2fd',
              padding: '15px',
              borderRadius: '6px',
              marginBottom: '30px',
              border: '1px solid #1a1a1a'
            }}>
              <p style={{ margin: '0 0 10px 0', fontSize: '14px', color: '#1976d2', fontWeight: 'bold' }}>
                📎 Arquivo com Detalhes do Lançamento:
              </p>
              <button
                onClick={() => downloadArquivo('lancamentos-detalhes', lancamento.arquivo_detalhes_url)}
                style={{
                  padding: '10px 20px',
                  backgroundColor: '#1a1a1a',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  fontSize: '14px',
                  fontWeight: '600',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  transition: 'background-color 0.2s'
                }}
                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#000'}
                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#1a1a1a'}
              >
                📥 {lancamento.arquivo_detalhes_nome || 'Baixar arquivo'}
              </button>
              <p style={{ margin: '10px 0 0 0', fontSize: '12px', color: '#666', fontStyle: 'italic' }}>
                💡 Use este arquivo como base para gerar sua nota fiscal
              </p>
            </div>
          )}

          {/* Formulário de Envio (apenas se aguardando nota) */}
          {lancamento.status === 'aguardando_nota' ? (
            <>
              <h3 style={{ marginTop: 0, marginBottom: '20px', color: '#333' }}>
                📤 Enviar Nota Fiscal
              </h3>
              <div style={{
                backgroundColor: '#f8f9fa',
                padding: '20px',
                borderRadius: '8px',
                marginBottom: '20px',
                border: '1px solid #e9ecef'
              }}>
                <p style={{ margin: '0 0 10px 0', fontSize: '14px', color: '#666' }}>
                  💡 <strong>Instruções:</strong>
                </p>
                <ul style={{ margin: '5px 0 0 20px', fontSize: '14px', color: '#666' }}>
                  <li>Gere sua nota fiscal com o <strong>valor de R$ {formatMoeda(lancamento.valor_receber)}</strong></li>
                  <li>Faça upload apenas do arquivo <strong>PDF da nota</strong></li>
                  <li>Os dados serão registrados automaticamente no sistema</li>
                </ul>
              </div>
              <form onSubmit={handleSubmit}>
                <div style={{ marginBottom: '20px' }}>
                  <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>
                    PDF da Nota Fiscal *
                  </label>
                  <input
                    type="file"
                    accept=".pdf,application/pdf"
                    onChange={handlePdfChange}
                    required
                    style={{
                      width: '100%',
                      padding: '12px',
                      fontSize: '16px',
                      border: '1px solid #ddd',
                      borderRadius: '4px',
                      boxSizing: 'border-box'
                    }}
                  />
                  {pdfFile && (
                    <p style={{ margin: '5px 0 0 0', fontSize: '14px', color: '#4caf50' }}>
                      ✓ {pdfFile.name}
                    </p>
                  )}
                </div>

                {erro && (
                  <div style={{
                    padding: '12px',
                    marginBottom: '20px',
                    backgroundColor: '#fee',
                    border: '1px solid #fcc',
                    borderRadius: '4px',
                    color: '#c00'
                  }}>
                    {erro}
                  </div>
                )}

                <Button type="submit" disabled={enviando} fullWidth>
                  {enviando ? 'Enviando...' : 'Enviar Nota Fiscal'}
                </Button>
              </form>
            </>
          ) : (
            <div style={{
              padding: '30px',
              textAlign: 'center',
              backgroundColor: '#f8f9fa',
              borderRadius: '6px'
            }}>
              <p style={{ margin: 0, fontSize: '16px', color: '#666' }}>
                Este lançamento já teve a nota enviada e está em análise.
              </p>
            </div>
          )}
        </Card>
      </Container>
    </>
  )
}
