import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AlertProvider } from './hooks/useAlert'
import { Login } from './pages/Login'
import { TrocarSenha } from './pages/TrocarSenha'
import { AceitarTermos } from './pages/AceitarTermos'
import { VisualizarContrato } from './pages/VisualizarContrato'
import { EnviarContratoAssinado } from './pages/EnviarContratoAssinado'
import { EsqueciSenha } from './pages/EsqueciSenha'
import { RedefinirSenha } from './pages/RedefinirSenha'
import { AdminDashboard } from './pages/AdminDashboard'
import { EntregadorDashboard } from './pages/EntregadorDashboard'
import { EnviarNota } from './pages/entregador/EnviarNota'
import { HistoricoNotas } from './pages/entregador/HistoricoNotas'
import { DetalhesNota } from './pages/entregador/DetalhesNota'
import { DetalhesLancamento } from './pages/entregador/DetalhesLancamento'
import { MeusDados } from './pages/entregador/MeusDados'
import { GerenciarUsuarios } from './pages/admin/GerenciarUsuarios'
import { GerenciarNotas } from './pages/admin/GerenciarNotas'
import { GerenciarCompetencias } from './pages/admin/GerenciarCompetencias'
import { GerenciarLancamentos } from './pages/admin/GerenciarLancamentos'
import { EditarDadosEntregador } from './pages/admin/EditarDadosEntregador'
import { AprovarContratos } from './pages/admin/AprovarContratos'
import { ProtectedRoute } from './components/ProtectedRoute'

function App() {
  return (
    <AlertProvider>
      <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/trocar-senha" element={<TrocarSenha />} />
        <Route path="/aceitar-termos" element={<AceitarTermos />} />
        <Route path="/visualizar-contrato" element={<VisualizarContrato />} />
        <Route path="/esqueci-senha" element={<EsqueciSenha />} />
        <Route path="/redefinir-senha" element={<RedefinirSenha />} />

        {/* Rotas Entregador */}
        <Route
          path="/enviar-contrato-assinado"
          element={
            <ProtectedRoute requiredRole="entregador">
              <EnviarContratoAssinado />
            </ProtectedRoute>
          }
        />
        <Route
          path="/entregador/dashboard"
          element={
            <ProtectedRoute requiredRole="entregador">
              <EntregadorDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/entregador/enviar-nota"
          element={
            <ProtectedRoute requiredRole="entregador">
              <EnviarNota />
            </ProtectedRoute>
          }
        />
        <Route
          path="/entregador/historico"
          element={
            <ProtectedRoute requiredRole="entregador">
              <HistoricoNotas />
            </ProtectedRoute>
          }
        />
        <Route
          path="/entregador/nota/:id"
          element={
            <ProtectedRoute requiredRole="entregador">
              <DetalhesNota />
            </ProtectedRoute>
          }
        />
        <Route
          path="/entregador/lancamento/:id"
          element={
            <ProtectedRoute requiredRole="entregador">
              <DetalhesLancamento />
            </ProtectedRoute>
          }
        />
        <Route
          path="/entregador/meus-dados"
          element={
            <ProtectedRoute requiredRole="entregador">
              <MeusDados />
            </ProtectedRoute>
          }
        />

        {/* Rotas Admin */}
        <Route
          path="/admin/meus-dados"
          element={
            <ProtectedRoute requiredRole="admin">
              <MeusDados />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/dashboard"
          element={
            <ProtectedRoute requiredRole="admin">
              <AdminDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/usuarios"
          element={
            <ProtectedRoute requiredRole="admin">
              <GerenciarUsuarios />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/notas"
          element={
            <ProtectedRoute requiredRole="admin">
              <GerenciarNotas />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/competencias"
          element={
            <ProtectedRoute requiredRole="admin">
              <GerenciarCompetencias />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/lancamentos"
          element={
            <ProtectedRoute requiredRole="admin">
              <GerenciarLancamentos />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/aprovar-contratos"
          element={
            <ProtectedRoute requiredRole="admin">
              <AprovarContratos />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/entregador/:id/editar"
          element={
            <ProtectedRoute requiredRole="admin">
              <EditarDadosEntregador />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/gerente/:id/editar"
          element={
            <ProtectedRoute requiredRole="admin">
              <EditarDadosEntregador />
            </ProtectedRoute>
          }
        />

        {/* 404 */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
    </AlertProvider>
  )
}

export default App
