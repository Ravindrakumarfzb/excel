import React, { useState, useContext } from 'react'
import api from '../api/axios'
import { AuthContext } from '../context/AuthContext'
import { Link } from 'react-router-dom'

export default function Login() {
    const [form, setForm] = useState({ email: '', password: '' })
    const [msg, setMsg] = useState(null)
    const { login } = useContext(AuthContext)

    const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })
    const handleSubmit = async (e) => {
        e.preventDefault(); setMsg(null)
        try {
            const res = await api.post('/auth/login', form)
            login(res.data.token, res.data.user)
        } catch (err) {
            setMsg(err.response?.data?.message || 'Login failed')
        }
    }

    return (
        <div className="auth-bg d-flex justify-content-center align-items-center min-vh-100">
            <div className="card auth-card">
                <div className="card-body">
                    <h3 className="card-title mb-3">Login</h3>
                    {msg && <div className="alert alert-danger">{msg}</div>}
                    <form onSubmit={handleSubmit}>
                        <div className="mb-3">
                            <label className="form-label">Email</label>
                            <input type="email" name="email" value={form.email} onChange={handleChange} className="form-control" required />
                        </div>
                        <div className="mb-3">
                            <label className="form-label">Password</label>
                            <input type="password" name="password" value={form.password} onChange={handleChange} className="form-control" required />
                        </div>
                        <div className="d-flex justify-content-between align-items-center">
                            <button className="btn btn-primary">Login</button>
                            <Link to="/register">Create account</Link>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    )
}
