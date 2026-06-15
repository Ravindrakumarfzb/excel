import React, { useState } from 'react'
import api from '../api/axios'
import { Link } from 'react-router-dom'

export default function Register() {
    const [form, setForm] = useState({ name: '', email: '', password: '' })
    const [msg, setMsg] = useState(null)

    const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })
    const handleSubmit = async (e) => {
        e.preventDefault()
        setMsg(null)
        try {
            await api.post('/auth/register', form)
            setMsg({ type: 'success', text: 'Registered successfully. Please login.' })
        } catch (err) {
            setMsg({ type: 'error', text: err.response?.data?.message || 'Registration failed' })
        }
    }

    return (
        <div className="auth-bg d-flex justify-content-center align-items-center min-vh-100">
            <div className="card auth-card">
                <div className="card-body">
                    <h3 className="card-title mb-3">Create Account</h3>
                    {msg && <div className={`alert ${msg.type === 'success' ? 'alert-success' : 'alert-danger'}`}>{msg.text}</div>}
                    <form onSubmit={handleSubmit}>
                        <div className="mb-3">
                            <label className="form-label">Name</label>
                            <input name="name" value={form.name} onChange={handleChange} className="form-control" required />
                        </div>
                        <div className="mb-3">
                            <label className="form-label">Email</label>
                            <input type="email" name="email" value={form.email} onChange={handleChange} className="form-control" required />
                        </div>
                        <div className="mb-3">
                            <label className="form-label">Password</label>
                            <input type="password" name="password" value={form.password} onChange={handleChange} className="form-control" required minLength={6} />
                        </div>
                        <div className="d-flex justify-content-between align-items-center">
                            <button className="btn btn-primary">Register</button>
                            <Link to="/login">Already have an account?</Link>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    )
}
