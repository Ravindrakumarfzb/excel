import React, { createContext, useState, useEffect } from 'react'
import api from '../api/axios'
import { useNavigate } from 'react-router-dom'

export const AuthContext = createContext(null)

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null)
    const [initialized, setInitialized] = useState(false)
    const navigate = useNavigate()

    useEffect(() => {
        const token = localStorage.getItem('token')
        const userJson = localStorage.getItem('user')
        if (token && userJson) {
            api.defaults.headers.common['Authorization'] = `Bearer ${token}`
            setUser(JSON.parse(userJson))
        }
        setInitialized(true)
    }, [])

    const login = (token, user) => {
        localStorage.setItem('token', token)
        localStorage.setItem('user', JSON.stringify(user))
        api.defaults.headers.common['Authorization'] = `Bearer ${token}`
        setUser(user)
        navigate('/dashboard')
    }

    const logout = () => {
        localStorage.removeItem('token')
        localStorage.removeItem('user')
        delete api.defaults.headers.common['Authorization']
        setUser(null)
        navigate('/login')
    }

    return <AuthContext.Provider value={{ user, login, logout, initialized }}>{children}</AuthContext.Provider>
}
