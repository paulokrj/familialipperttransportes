import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Header } from '../../components/layout/Header'
import { Container } from '../../components/layout/Container'
import { Card } from '../../components/common/Card'
import { Input } from '../../components/common/Input'
import { Button } from '../../components/common/Button'
import { BackButton } from '../../components/common/BackButton'
import { Loading } from '../../components/common/Loading'
import { buscarUsuarioPorId } from '../../services/usuarios.service'
import { buscarEnderecoPrincipal, criarEndereco, atualizarEndereco, buscarCEP } from '../../services/enderecos.service'
import { buscarContaPrincipal, criarContaBancaria, atualizarContaBancaria, BANCOS_COMUNS } from '../../services/contas-bancarias.service'
import { formatCPFouCNPJ, formatTelefone } from '../../utils/formatters'
import { useAlert } from '../../hooks/useAlert'
import type { Usuario, Endereco, ContaBancaria } from '../../types'

export function EditarDadosEntregador() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { showSuccess, showError } = useAlert()
  const [entregador, setEntregador] = useState<Usuario | null>(null)
  const [endereco, setEndereco] = useState<Endereco | null>(null)
  const [contaBancaria, setContaBancaria] = useState<ContaBancaria | null>(null)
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
    if (!id) {
      navigate('/admin/usuarios')
      return
    }
    carregarDados()
  }, [id])

  async function carregarDados() {
    try {
      if (!id) return

      const user = await buscarUsuarioPorId(id)
      if (!user) {
        showError('Usuário não encontrado', 'Erro')
        navigate('/admin/usuarios')
        return
      }

      setEntregador(user)

      // Carregar endereço
      const end = await buscarEnderecoPrincipal(id)
      if (end) {
        setEndereco(end)
        preencherFormEndereco(end)
      }

      // Carregar conta bancária
      const conta = await buscarContaPrincipal(id)
      if (conta) {
        setContaBancaria(conta)
        preencherFormConta(conta)
      } else {
        // Preencher titular com dados do entregador
        setTitularNome(user.nome)
        setTitularCpf(user.cpf)
      }
    } catch (error) {
      console.error('Erro ao carregar dados:', error)
      showError('Erro ao carregar dados')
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
      showError('Digite um CEP válido', 'CEP Inválido')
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
      showError(error.message || 'Erro ao buscar CEP', 'Erro')
    } finally {
      setBuscandoCep(false)
    }
  }

  async function handleSalvarEndereco(e: React.FormEvent) {
    e.preventDefault()
    if (!entregador) return

    setSalvandoEndereco(true)
    try {
      const dadosEndereco = {
        usuario_id: entregador.id,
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
        showSuccess('Endereço atualizado com sucesso!', 'Sucesso')
      } else {
        const novoEndereco = await criarEndereco(dadosEndereco)
        setEndereco(novoEndereco)
        showSuccess('Endereço cadastrado com sucesso!', 'Sucesso')
      }
    } catch (error: any) {
      showError('Erro ao salvar endereço: ' + error.message, 'Erro')
    } finally {
      setSalvandoEndereco(false)
    }
  }

  async function handleSalvarConta(e: React.FormEvent) {
    e.preventDefault()
    if (!entregador) return

    setSalvandoConta(true)
    try {
      const dadosConta = {
        usuario_id: entregador.id,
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
        showSuccess('Dados bancários atualizados com sucesso!', 'Sucesso')
      } else {
        const novaConta = await criarContaBancaria(dadosConta)
        setContaBancaria(novaConta)
        showSuccess('Dados bancários cadastrados com sucesso!', 'Sucesso')
      }
    } catch (error: any) {
      showError('Erro ao salvar dados bancários: ' + error.message, 'Erro')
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

  if (!entregador) {
    return (
      <>
        <Header />
        <Container>
          <BackButton to="/admin/usuarios" />
          <Card>
            <p style={{ textAlign: 'center', color: '#666' }}>Usuário não encontrado</p>
          </Card>
        </Container>
      </>
    )
  }

  const tipoLabel = entregador.tipo_usuario === 'gerente' ? 'Gerente' : 'Entregador'

  return (
    <>
      <Header />
      <Container>
        <BackButton to="/admin/usuarios" />
        <h2>✏️ Editar Dados do {tipoLabel}</h2>

        {/* Dados Pessoais (Somente Leitura) */}
        <Card title="📋 Dados Pessoais">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '20px' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold', color: '#666' }}>Nome</label>
              <p style={{ margin: 0, fontSize: '16px' }}>{entregador.nome}</p>
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold', color: '#666' }}>CPF/CNPJ</label>
              <p style={{ margin: 0, fontSize: '16px' }}>{formatCPFouCNPJ(entregador.cpf)}</p>
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold', color: '#666' }}>Telefone</label>
              <p style={{ margin: 0, fontSize: '16px' }}>{entregador.telefone ? formatTelefone(entregador.telefone) : 'Não informado'}</p>
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold', color: '#666' }}>Email</label>
              <p style={{ margin: 0, fontSize: '16px' }}>{entregador.email}</p>
            </div>
          </div>
        </Card>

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
                label="CPF/CNPJ do Titular *"
                value={titularCpf}
                onChange={(e) => setTitularCpf(e.target.value.replace(/\D/g, '').slice(0, 14))}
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
