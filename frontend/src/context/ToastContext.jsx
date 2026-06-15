import React, { createContext, useState, useCallback } from 'react'

export const ToastContext = createContext(null)

export const ToastProvider = ({ children }) => {
    const [toasts, setToasts] = useState([])

    const addToast = useCallback((text, type = 'info', timeout = 4000) => {
        const id = Date.now() + Math.random()
        setToasts(t => [...t, { id, text, type }])
        setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), timeout)
    }, [])

    const removeToast = useCallback((id) => setToasts(t => t.filter(x => x.id !== id)), [])

    return (
        <ToastContext.Provider value={{ addToast }}>
            {children}
            <div className="toast-container">
                {toasts.map(t => (
                    <div key={t.id} className={`toast-item toast-${t.type}`} onClick={() => removeToast(t.id)}>
                        {t.text}
                    </div>
                ))}
            </div>
        </ToastContext.Provider>
    )
}

export default ToastContext
