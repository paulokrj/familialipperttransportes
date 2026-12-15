import { createContext, useContext, useState, ReactNode } from 'react'
import { AlertModal } from '../components/common/AlertModal'

interface AlertOptions {
  title?: string
  message: string
  type?: 'success' | 'error' | 'warning' | 'info'
}

interface AlertContextType {
  showAlert: (options: AlertOptions) => void
  showSuccess: (message: string, title?: string) => void
  showError: (message: string, title?: string) => void
  showWarning: (message: string, title?: string) => void
  showInfo: (message: string, title?: string) => void
}

const AlertContext = createContext<AlertContextType | null>(null)

export function AlertProvider({ children }: { children: ReactNode }) {
  const [alertState, setAlertState] = useState<{
    isOpen: boolean
    title?: string
    message: string
    type: 'success' | 'error' | 'warning' | 'info'
  }>({
    isOpen: false,
    message: '',
    type: 'info'
  })

  const showAlert = ({ title, message, type = 'info' }: AlertOptions) => {
    setAlertState({
      isOpen: true,
      title,
      message,
      type
    })
  }

  const showSuccess = (message: string, title?: string) => {
    showAlert({ message, title, type: 'success' })
  }

  const showError = (message: string, title?: string) => {
    showAlert({ message, title, type: 'error' })
  }

  const showWarning = (message: string, title?: string) => {
    showAlert({ message, title, type: 'warning' })
  }

  const showInfo = (message: string, title?: string) => {
    showAlert({ message, title, type: 'info' })
  }

  const closeAlert = () => {
    setAlertState(prev => ({ ...prev, isOpen: false }))
  }

  return (
    <AlertContext.Provider value={{ showAlert, showSuccess, showError, showWarning, showInfo }}>
      {children}
      <AlertModal
        isOpen={alertState.isOpen}
        onClose={closeAlert}
        title={alertState.title}
        message={alertState.message}
        type={alertState.type}
      />
    </AlertContext.Provider>
  )
}

export function useAlert() {
  const context = useContext(AlertContext)
  if (!context) {
    throw new Error('useAlert deve ser usado dentro de AlertProvider')
  }
  return context
}
