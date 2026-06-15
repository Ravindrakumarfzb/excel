import React, { useContext, useEffect, useState, useRef } from 'react'
import { AuthContext } from '../context/AuthContext'
import { ToastContext } from '../context/ToastContext'
import FileUpload from '../components/FileUpload'
import FileTable from '../components/FileTable'
import api from '../api/axios'
import TransactionsList from '../components/TransactionsList'

export default function Dashboard() {
    const { user, logout } = useContext(AuthContext)
    const { addToast } = useContext(ToastContext)
    const [files, setFiles] = useState([])
    const [loading, setLoading] = useState(false)
    const [page, setPage] = useState(1)
    const [limit] = useState(10)
    const [total, setTotal] = useState(0)
    const [dataVersion, setDataVersion] = useState(0)
    const replaceInputRef = useRef(null)
    const [replaceId, setReplaceId] = useState(null)

    const fetchFiles = async (p = page) => {
        setLoading(true)
        try {
            const res = await api.get('/files', { params: { page: p, limit } })
            setFiles(res.data.files)
            setTotal(res.data.total || 0)
            setPage(res.data.page || p)
        } catch (err) {
            console.error(err)
        } finally { setLoading(false) }
    }

    useEffect(() => { fetchFiles() }, [])

    const handleReplaceClick = (id) => {
        setReplaceId(id)
        if (replaceInputRef.current) {
            replaceInputRef.current.value = ''
            replaceInputRef.current.click()
        }
    }

    const handleReplaceChange = async (e) => {
        const f = e.target.files[0]
        if (!f || !replaceId) return
        const form = new FormData(); form.append('file', f)
        try {
            await api.put(`/files/${replaceId}`, form, { headers: { 'Content-Type': 'multipart/form-data' } })
            fetchFiles(1)
            addToast && addToast('File replaced', 'success')
        } catch (err) {
            console.error(err)
            addToast && addToast(err.response?.data?.message || 'Replace failed', 'error')
        } finally { setReplaceId(null) }
    }

    const handleDelete = async (id) => {
        if (!window.confirm('Delete this file?')) return
        try {
            await api.delete(`/files/${id}`)
            fetchFiles(1)
            addToast && addToast('File deleted', 'info')
        } catch (err) { console.error(err); addToast && addToast(err.response?.data?.message || 'Delete failed', 'error') }
    }

    const handleLogout = () => {
        if (window.confirm('Are you sure you want to log out?')) logout()
    }

    return (
        <div className="dashboard-container">
            <div className="dashboard-header d-flex align-items-center justify-content-between mb-4">
                <div>
                    <h2 className="mb-0">Files Dashboard</h2>
                    <small className="text-muted">Manage your uploaded Excel files</small>
                </div>
                <div className="d-flex align-items-center">
                    <div className="me-3 text-end">
                        <div className="user-name">{user?.name}</div>
                        <div className="text-muted small">{user?.email}</div>
                    </div>
                    <button title="Logout" className="btn btn-outline-secondary btn-sm icon-btn" onClick={handleLogout} style={{ padding: '8px' }}>
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16" aria-hidden>
                            <path d="M6 2a1 1 0 0 0-1 1v2h1V3h6v10H6v-2H5v2a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V3a1 1 0 0 0-1-1H6z" />
                            <path d="M.146 8.354a.5.5 0 0 1 0-.708L3.793 4H6v1H4.207L1.5 7.707 4.207 11H6V12H3.793L.146 8.354z" />
                        </svg>
                    </button>
                </div>
            </div>

            <div className="row">
                <div className="col-md-4">
                    <div className="card upload-card mb-3">
                        <div className="card-body">
                            <h5 className="card-title">Upload</h5>
                            <p className="text-muted small">Add a new Excel file (.xls, .xlsx). Duplicates are blocked.</p>
                            <FileUpload onUploaded={() => { fetchFiles(1); setDataVersion(v => v + 1) }} />
                        </div>
                    </div>

                    <div className="card stats-card">
                        <div className="card-body">
                            <h6 className="card-title">Stats</h6>
                            <div className="stats-grid">
                                <div className="stat-item">
                                    <div className="stat-value">{files.length}</div>
                                    <div className="stat-label">Files</div>
                                </div>
                                <div className="stat-item">
                                    <div className="stat-value">—</div>
                                    <div className="stat-label">Storage</div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="col-md-8">
                    <div className="card file-card">
                        <div className="card-body">
                            <h5 className="card-title">Uploaded Files</h5>
                            <FileTable files={files} loading={loading} onReplaceClick={handleReplaceClick} onDelete={handleDelete} />
                            <div className="d-flex justify-content-between align-items-center mt-3">
                                <div className="text-muted small">Showing {(page - 1) * limit + 1} - {Math.min(page * limit, total)} of {total}</div>
                                <div>
                                    <button className="btn btn-sm btn-outline-secondary me-2" onClick={() => fetchFiles(page - 1)} disabled={page <= 1}>Prev</button>
                                    <button className="btn btn-sm btn-outline-secondary" onClick={() => fetchFiles(page + 1)} disabled={page * limit >= total}>Next</button>
                                </div>
                            </div>
                        </div>
                    </div>
                    <TransactionsList refreshKey={dataVersion} />
                </div>
            </div>

            <input ref={replaceInputRef} type="file" accept=".xls,.xlsx" onChange={handleReplaceChange} style={{ display: 'none' }} />
        </div>
    )
}
