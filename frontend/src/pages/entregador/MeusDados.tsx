import { useState, useEffect } from 'react'
import { Header } from '../../components/layout/Header'
import { Container } from '../../components/layout/Container'
import { Card } from '../../components/common/Card'
import { Input } from '../../components/common/Input'
import { Button } from '../../components/common/Button'
import { Loading } from '../../components/common/Loading'
import { getUsuarioLogado } from '../../services/auth.service'
import { buscarEnderecoPrincipal, criarEndereco, atualizarEndereco, buscarCEP } from '../../services/enderecos.service'
import { buscarContaPrincipal, criarContaBancaria, atualizarContaBancaria, BANCOS_COMUNS } from '../../services/contas-bancarias.service'
import { getURLContratoAssinado } from '../../services/contratos.service'
import { formatCPF, formatTelefone } from '../../utils/formatters'
import { useAlert } from '../../hooks/useAlert'
import type { Usuario, Endereco, ContaBancaria } from '../../types'

export function MeusDados() {
  const { showError } = useAlert()
  const [usuario, setUsuario] = useState<Usuario | null>(null)
  const [endereco, setEndereco] = useState<Endereco | null>(null)
  const [contaBancaria, setContaBancaria] = useState<ContaBancaria | null>(null)
  const [contratoUrl, setContratoUrl] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [salvandoEndereco, setSalvandoEndereco] = useState(false)
  const [salvandoConta, setSalvandoConta] = useState(false)
  const [buscandoCep, setBuscandoCep] = useState(false)

  // Form states - Endereço
  const [cep, setCep] = useState('')
  const [logradouro, setLogradouro] = useState('')
  const [numero, setNumero] = useState('')
  const [complemento, setComplemento] = useState('')
  const [bairro, setBairro] = useState('')
  const [cidade, setCidade] = useState('')
  const [estado, setEstado] = useState('')

  // Form states - Conta Bancária
  const [bancoCodigo, setBancoCodigo] = useState('')
  const [bancoNome, setBancoNome] = useState('')
  const [tipoConta, setTipoConta] = useState<'corrente' | 'poupanca' | 'pagamento'>('corrente')
  const [agencia, setAgencia] = useState('')
  const [agenciaDigito, setAgenciaDigito] = useState('')
  const [conta, setConta] = useState('')
  const [contaDigito, setContaDigito] = useState('')
  const [titularNome, setTitularNome] = useState('')
  const [titularCpf, setTitularCpf] = useState('')
  const [pixTipo, setPixTipo] = useState<'cpf' | 'cnpj' | 'email' | 'telefone' | 'aleatoria' | null>(null)
  const [pixChave, setPixChave] = useState('')

  useEffect(() => {
    carregarDados()
  }, [])

  async function carregarDados() {
    try {
      const user = await getUsuarioLogado()
      if (!user) return

      setUsuario(user)

      // Carregar endereço
      const end = await buscarEnderecoPrincipal(user.id)
      if (end) {
        setEndereco(end)
        preencherFormEndereco(end)
      }

      // Carregar conta bancária
      const conta = await buscarContaPrincipal(user.id)
      if (conta) {
        setContaBancaria(conta)
        preencherFormConta(conta)
      } else {
        // Preencher titular com dados do usuário
        setTitularNome(user.nome)
        setTitularCpf(user.cpf)
      }

      // Carregar URL do contrato assinado se aprovado
      if (user.tipo_usuario === 'entregador' && user.contrato_status === 'aprovado') {
        try {
          const url = await getURLContratoAssinado(user.cpf)
          setContratoUrl(url)
        } catch (error) {
          console.error('Erro ao carregar contrato:', error)
        }
      }
    } catch (error) {
      console.error('Erro ao carregar dados:', error)
    } finally {
      setLoading(false)
    }
  }

  function preencherFormEndereco(end: Endereco) {
    setCep(end.cep || '')
    setLogradouro(end.logradouro)
    setNumero(end.numero || '')
    setComplemento(end.complemento || '')
    setBairro(end.bairro)
    setCidade(end.cidade)
    setEstado(end.estado)
  }

  function preencherFormConta(conta: ContaBancaria) {
    setBancoCodigo(conta.banco_codigo)
    setBancoNome(conta.banco_nome)
    setTipoConta(conta.tipo_conta)
    setAgencia(conta.agencia)
    setAgenciaDigito(conta.agencia_digito || '')
    setConta(conta.conta)
    setContaDigito(conta.conta_digito)
    setTitularNome(conta.titular_nome)
    setTitularCpf(conta.titular_cpf)
    setPixTipo(conta.pix_tipo)
    setPixChave(conta.pix_chave || '')
  }

  async function handleBuscarCep() {
    if (!cep || cep.replace(/\D/g, '').length !== 8) {
      alert('Digite um CEP válido')
      return
    }

    setBuscandoCep(true)
    try {
      const dados = await buscarCEP(cep)
      setLogradouro(dados.logradouro)
      setBairro(dados.bairro)
      setCidade(dados.cidade)
      setEstado(dados.estado)
    } catch (error: any) {
      alert(error.message || 'Erro ao buscar CEP')
    } finally {
      setBuscandoCep(false)
    }
  }

  async function handleSalvarEndereco(e: React.FormEvent) {
    e.preventDefault()
    if (!usuario) return

    setSalvandoEndereco(true)
    try {
      const dadosEndereco = {
        usuario_id: usuario.id,
        cep: cep.replace(/\D/g, '') || null,
        logradouro,
        numero: numero || null,
        complemento: complemento || null,
        bairro,
        cidade,
        estado,
        principal: true
      }

      if (endereco) {
        await atualizarEndereco(endereco.id, dadosEndereco)
        alert('Endereço atualizado com sucesso!')
      } else {
        const novoEndereco = await criarEndereco(dadosEndereco)
        setEndereco(novoEndereco)
        alert('Endereço cadastrado com sucesso!')
      }
    } catch (error: any) {
      alert('Erro ao salvar endereço: ' + error.message)
    } finally {
      setSalvandoEndereco(false)
    }
  }

  async function handleSalvarConta(e: React.FormEvent) {
    e.preventDefault()
    if (!usuario) return

    setSalvandoConta(true)
    try {
      const dadosConta = {
        usuario_id: usuario.id,
        banco_codigo: bancoCodigo,
        banco_nome: bancoNome,
        tipo_conta: tipoConta,
        agencia,
        agencia_digito: agenciaDigito || null,
        conta,
        conta_digito: contaDigito,
        titular_nome: titularNome,
        titular_cpf: titularCpf.replace(/\D/g, ''),
        pix_tipo: pixTipo,
        pix_chave: pixChave || null,
        principal: true,
        ativo: true
      }

      if (contaBancaria) {
        await atualizarContaBancaria(contaBancaria.id, dadosConta)
        alert('Dados bancários atualizados com sucesso!')
      } else {
        const novaConta = await criarContaBancaria(dadosConta)
        setContaBancaria(novaConta)
        alert('Dados bancários cadastrados com sucesso!')
      }
    } catch (error: any) {
      alert('Erro ao salvar dados bancários: ' + error.message)
    } finally {
      setSalvandoConta(false)
    }
  }

  function handleBancoChange(codigo: string) {
    setBancoCodigo(codigo)
    const banco = BANCOS_COMUNS.find(b => b.codigo === codigo)
    if (banco) {
      setBancoNome(banco.nome)
    }
  }

  if (loading) return <Loading message="Carregando dados..." />

  return (
    <>
      <Header />
      <Container>
        <h2>👤 Meus Dados</h2>

        {/* Dados Pessoais (Somente Leitura) */}
        <Card title="📋 Dados Pessoais">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '20px' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold', color: '#666' }}>Nome</label>
              <p style={{ margin: 0, fontSize: '16px' }}>{usuario?.nome}</p>
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold', color: '#666' }}>CPF</label>
              <p style={{ margin: 0, fontSize: '16px' }}>{formatCPF(usuario?.cpf || '')}</p>
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold', color: '#666' }}>Telefone</label>
              <p style={{ margin: 0, fontSize: '16px' }}>{usuario?.telefone ? formatTelefone(usuario.telefone) : 'Não informado'}</p>
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold', color: '#666' }}>Email</label>
              <p style={{ margin: 0, fontSize: '16px' }}>{usuario?.email}</p>
            </div>
          </div>
          <p style={{ marginTop: '20px', fontSize: '14px', color: '#666', fontStyle: 'italic' }}>
            Para alterar seus dados pessoais, entre em contato com o administrador.
          </p>
        </Card>

        {/* Contrato de Trabalho (só para entregadores com contrato aprovado) */}
        {usuario?.tipo_usuario === 'entregador' && usuario?.contrato_status === 'aprovado' && contratoUrl && (
          <Card title="📄 Contrato de Trabalho">
            <div style={{
              backgroundColor: '#f8f9fa',
              padding: '20px',
              borderRadius: '8px',
              textAlign: 'center'
            }}>
              <div style={{ marginBottom: '15px' }}>
                <span style={{
                  display: 'inline-block',
                  padding: '6px 16px',
                  backgroundColor: '#28a745',
                  color: 'white',
                  borderRadius: '20px',
                  fontSize: '14px',
                  fontWeight: 'bold'
                }}>
                  ✓ Contrato Aprovado
                </span>
              </div>
              <p style={{ margin: '0 0 20px 0', color: '#666', fontSize: '14px' }}>
                Seu contrato foi aprovado em {usuario.contrato_aprovado_em ? new Date(usuario.contrato_aprovado_em).toLocaleDateString('pt-BR') : '-'}
              </p>
              <a
                href={contratoUrl}
                download="contrato_trabalho_assinado.pdf"
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: 'inline-block',
                  padding: '12px 30px',
                  backgroundColor: '#A71C3A',
                  color: 'white',
                  textDecoration: 'none',
                  borderRadius: '6px',
                  fontWeight: '600',
                  fontSize: '14px',
                  transition: 'background-color 0.2s'
                }}
                onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#8A1630'}
                onMouseOut={(e) => e.currentTarget.style.backgroundColor = '#A71C3A'}
              >
                📥 Baixar Contrato Assinado
              </a>
            </div>
          </Card>
        )}

        {/* Endereço */}
        <Card title="📍 Endereço">
          <form onSubmit={handleSalvarEndereco}>
            <div style={{ display: 'grid', gridTemplateColumns: '200px 1fr auto', gap: '15px', alignItems: 'end', marginBottom: '20px' }}>
              <Input
                label="CEP"
                type="text"
                value={cep}
                onChange={(e) => setCep(e.target.value.replace(/\D/g, '').slice(0, 8))}
                placeholder="00000000"
                maxLength={8}
              />
              <div></div>
              <Button type="button" onClick={handleBuscarCep} disabled={buscandoCep} variant="secondary">
                {buscandoCep ? 'Buscando...' : 'Buscar CEP'}
              </Button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '3fr 1fr', gap: '15px' }}>
              <Input
                label="Logradouro *"
                value={logradouro}
                onChange={(e) => setLogradouro(e.target.value)}
                required
              />
              <Input
                label="Número"
                value={numero}
                onChange={(e) => setNumero(e.target.value)}
              />
            </div>

            <Input
              label="Complemento"
              value={complemento}
              onChange={(e) => setComplemento(e.target.value)}
            />

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 100px', gap: '15px' }}>
              <Input
                label="Bairro *"
                value={bairro}
                onChange={(e) => setBairro(e.target.value)}
                required
              />
              <Input
                label="Cidade *"
                value={cidade}
                onChange={(e) => setCidade(e.target.value)}
                required
              />
              <Input
                label="Estado *"
                value={estado}
                onChange={(e) => setEstado(e.target.value.toUpperCase())}
                maxLength={2}
                required
              />
            </div>

            <Button type="submit" disabled={salvandoEndereco} fullWidth>
              {salvandoEndereco ? 'Salvando...' : endereco ? 'Atualizar Endereço' : 'Cadastrar Endereço'}
            </Button>
          </form>
        </Card>

        {/* Dados Bancários */}
        <Card title="💳 Dados Bancários">
          <form onSubmit={handleSalvarConta}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>Banco *</label>
                <select
                  value={bancoCodigo}
                  onChange={(e) => handleBancoChange(e.target.value)}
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
                  <option value="">Selecione o banco</option>
                  {BANCOS_COMUNS.map(b => (
                    <option key={b.codigo} value={b.codigo}>{b.codigo} - {b.nome}</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>Tipo de Conta *</label>
                <select
                  value={tipoConta}
                  onChange={(e) => setTipoConta(e.target.value as any)}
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
                  <option value="corrente">Conta Corrente</option>
                  <option value="poupanca">Conta Poupança</option>
                  <option value="pagamento">Conta Pagamento</option>
                </select>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 100px 1fr 100px', gap: '15px' }}>
              <Input
                label="Agência *"
                value={agencia}
                onChange={(e) => setAgencia(e.target.value.replace(/\D/g, ''))}
                required
              />
              <Input
                label="Dígito"
                value={agenciaDigito}
                onChange={(e) => setAgenciaDigito(e.target.value)}
                maxLength={1}
              />
              <Input
                label="Conta *"
                value={conta}
                onChange={(e) => setConta(e.target.value.replace(/\D/g, ''))}
                required
              />
              <Input
                label="Dígito *"
                value={contaDigito}
                onChange={(e) => setContaDigito(e.target.value)}
                maxLength={2}
                required
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
              <Input
                label="Nome do Titular *"
                value={titularNome}
                onChange={(e) => setTitularNome(e.target.value)}
                required
              />
              <Input
                label="CPF do Titular *"
                value={titularCpf}
                onChange={(e) => setTitularCpf(e.target.value.replace(/\D/g, '').slice(0, 11))}
                required
              />
            </div>

            <h4 style={{ marginTop: '30px', marginBottom: '15px' }}>Chave PIX (opcional)</h4>

            <div style={{ display: 'grid', gridTemplateColumns: '200px 1fr', gap: '15px' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>Tipo</label>
                <select
                  value={pixTipo || ''}
                  onChange={(e) => setPixTipo(e.target.value as any || null)}
                  style={{
                    width: '100%',
                    padding: '12px',
                    fontSize: '16px',
                    border: '1px solid #ddd',
                    borderRadius: '4px',
                    boxSizing: 'border-box'
                  }}
                >
                  <option value="">Sem PIX</option>
                  <option value="cpf">CPF</option>
                  <option value="cnpj">CNPJ</option>
                  <option value="email">E-mail</option>
                  <option value="telefone">Telefone</option>
                  <option value="aleatoria">Chave Aleatória</option>
                </select>
              </div>
              <Input
                label="Chave PIX"
                value={pixChave}
                onChange={(e) => setPixChave(e.target.value)}
                placeholder="Digite a chave PIX"
                disabled={!pixTipo}
              />
            </div>

            <Button type="submit" disabled={salvandoConta} fullWidth style={{ marginTop: '20px' }}>
              {salvandoConta ? 'Salvando...' : contaBancaria ? 'Atualizar Dados Bancários' : 'Cadastrar Dados Bancários'}
            </Button>
          </form>
        </Card>
      </Container>
    </>
  )
}
