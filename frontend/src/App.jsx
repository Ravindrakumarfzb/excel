import React, { useContext } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import Register from './pages/Register'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import ProtectedRoute from './components/ProtectedRoute'
import { AuthContext } from './context/AuthContext'
import TransactionsView from './pages/TransactionsView'

export default function App() {
    const { user, initialized } = useContext(AuthContext)
    const HomeRedirect = () => {
        if (!initialized) return null
        return user ? <Navigate to="/dashboard" replace /> : <Navigate to="/login" replace />
    }

    return (
        <div className="container mt-4">
            <Routes>
                <Route path="/" element={<HomeRedirect />} />
                <Route path="/register" element={<Register />} />
                <Route path="/login" element={<Login />} />
                <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
                <Route path="/files/:fileId/view" element={<ProtectedRoute><TransactionsView /></ProtectedRoute>} />
            </Routes>
        </div>
    )
}
