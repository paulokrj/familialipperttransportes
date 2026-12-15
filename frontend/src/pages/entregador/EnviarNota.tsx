import { useState, useEffect, FormEvent } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { Header } from '../../components/layout/Header'
import { Container } from '../../components/layout/Container'
import { Card } from '../../components/common/Card'
import { Input } from '../../components/common/Input'
import { InputMoeda } from '../../components/common/InputMoeda'
import { Button } from '../../components/common/Button'
import { Loading } from '../../components/common/Loading'
import { getLancamentosPendentes, enviarNotaParaLancamento, type LancamentoCompleto } from '../../services/lancamentos.service'
import { uploadArquivo, validarPDF } from '../../services/storage.service'
import { formatMoeda, formatData } from '../../utils/formatters'

export function EnviarNota() {
  const navigate = useNavigate()
  const location = useLocation()
  const [lancamentos, setLancamentos] = useState<LancamentoCompleto[]>([])
  const [loading, setLoading] = useState(true)
  const [enviando, setEnviando] = useState(false)

  const [lancamentoId, setLancamentoId] = useState('')
  const [numeroNota, setNumeroNota] = useState('')
  const [valor, setValor] = useState(0)
  const [dataEmissao, setDataEmissao] = useState('')
  const [pdfFile, setPdfFile] = useState<File | null>(null)
  const [erro, setErro] = useState('')

  useEffect(() => {
    carregarLancamentos()
  }, [])

  async function carregarLancamentos() {
    try {
      const data = await getLancamentosPendentes()
      setLancamentos(data)

      // Se veio do dashboard com um lançamento específico
      const preSelectedId = location.state?.lancamentoId
      if (preSelectedId && data.find(l => l.id === preSelectedId)) {
        setLancamentoId(preSelectedId)
        const lanc = data.find(l => l.id === preSelectedId)
        if (lanc) {
          setValor(lanc.valor_receber)
        }
      } else if (data.length > 0) {
        setLancamentoId(data[0].id)
        setValor(data[0].valor_receber)
      }
    } catch (error: any) {
      setErro('Erro ao carregar lançamentos: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  function handleLancamentoChange(id: string) {
    setLancamentoId(id)
    const lanc = lancamentos.find(l => l.id === id)
    if (lanc) {
      setValor(lanc.valor_receber)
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
      if (!pdfFile) {
        throw new Error('PDF é obrigatório')
      }

      // Upload PDF
      const pdfPath = await uploadArquivo('notas-fiscais', pdfFile)

      // Enviar nota vinculada ao lançamento
      await enviarNotaParaLancamento(lancamentoId, {
        numero_nota: numeroNota,
        valor: valor,
        data_emissao: dataEmissao,
        pdf_url: pdfPath
      })

      alert('Nota enviada com sucesso!')
      navigate('/entregador/historico')
    } catch (error: any) {
      setErro(error.message || 'Erro ao enviar nota')
    } finally {
      setEnviando(false)
    }
  }

  if (loading) return <Loading message="Carregando lançamentos..." />

  if (lancamentos.length === 0) {
    return (
      <>
        <Header />
        <Container>
          <Card>
            <p style={{ textAlign: 'center', color: '#666', margin: 0 }}>
              Não há lançamentos aguardando nota fiscal no momento.
            </p>
          </Card>
        </Container>
      </>
    )
  }

  const lancamentoSelecionado = lancamentos.find(l => l.id === lancamentoId)

  return (
    <>
      <Header />
      <Container>
        <Card title="📤 Enviar Nota Fiscal">
          {/* Informações do Lançamento */}
          <div style={{
            backgroundColor: '#e3f2fd',
            padding: '15px',
            borderRadius: '4px',
            marginBottom: '20px',
            border: '1px solid #1a1a1a'
          }}>
            <h3 style={{ margin: '0 0 10px 0', color: '#1976d2' }}>
              📋 Lançamento Selecionado
            </h3>
            {lancamentoSelecionado && (
              <div>
                <p style={{ margin: '5px 0' }}>
                  <strong>Competência:</strong> {lancamentoSelecionado.competencia_nome}
                </p>
                <p style={{ margin: '5px 0' }}>
                  <strong>Período:</strong> {formatData(lancamentoSelecionado.competencia_inicio)} a {formatData(lancamentoSelecionado.competencia_fim)}
                </p>
                <p style={{ margin: '5px 0' }}>
                  <strong>Valor Entregas:</strong> {formatMoeda(lancamentoSelecionado.valor_entregas)}
                </p>
                <p style={{ margin: '5px 0' }}>
                  <strong>Desconto:</strong> -{formatMoeda(lancamentoSelecionado.desconto)}
                </p>
                <p style={{ margin: '5px 0' }}>
                  <strong>Valor a Receber:</strong> <span style={{ color: '#1a1a1a', fontWeight: 'bold' }}>{formatMoeda(lancamentoSelecionado.valor_receber)}</span>
                </p>
                {lancamentoSelecionado.data_vencimento && (
                  <p style={{ margin: '5px 0' }}>
                    <strong>Vencimento:</strong> {formatData(lancamentoSelecionado.data_vencimento)}
                  </p>
                )}
                {lancamentoSelecionado.descricao && (
                  <p style={{ margin: '5px 0' }}>
                    <strong>Observação:</strong> {lancamentoSelecionado.descricao}
                  </p>
                )}
              </div>
            )}
          </div>

          <form onSubmit={handleSubmit}>
            {/* Seleção de Lançamento */}
            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>
                Lançamento *
              </label>
              <select
                value={lancamentoId}
                onChange={(e) => handleLancamentoChange(e.target.value)}
                required
                style={{
                  width: '100%',
                  padding: '12px',
                  fontSize: '16px',
                  border: '1px solid #ddd',
                  borderRadius: '4px',
                  boxSizing: 'border-box'
                }}
              >
                {lancamentos.map(l => (
                  <option key={l.id} value={l.id}>
                    {l.competencia_nome} - {formatMoeda(l.valor_receber)}
                    {l.data_vencimento && ` - Venc: ${formatData(l.data_vencimento)}`}
                  </option>
                ))}
              </select>
            </div>

            <Input
              label="Número da Nota *"
              type="text"
              value={numeroNota}
              onChange={(e) => setNumeroNota(e.target.value)}
              placeholder="Ex: 12345"
              required
            />

            <InputMoeda
              label="Valor *"
              value={valor}
              onChange={setValor}
              placeholder="0,00"
              required
            />

            <Input
              label="Data de Emissão *"
              type="date"
              value={dataEmissao}
              onChange={(e) => setDataEmissao(e.target.value)}
              required
            />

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
        </Card>
      </Container>
    </>
  )
}
