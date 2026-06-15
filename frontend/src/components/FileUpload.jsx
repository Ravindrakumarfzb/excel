import React, { useState, useRef, useContext, useEffect } from 'react'
import api from '../api/axios'
import { ToastContext } from '../context/ToastContext'

export default function FileUpload({ onUploaded }) {
    const [file, setFile] = useState(null)
    const [status, setStatus] = useState(null)
    const inputRef = useRef(null)
    const esRef = useRef(null)
    const { addToast } = useContext(ToastContext)
    const [percent, setPercent] = useState(null)
    const [uploading, setUploading] = useState(false)

    const handleChange = (e) => setFile(e.target.files[0])

    const handleUpload = async (e) => {
        e.preventDefault(); setStatus(null)
        if (!file) return setStatus({ type: 'error', text: 'Select a file' })
        const form = new FormData(); form.append('file', file)
        try {
            setStatus({ type: 'info', text: 'Uploading...' })
            setUploading(true)
            const resp = await api.post('/files/upload', form, { headers: { 'Content-Type': 'multipart/form-data' } })
            const saved = resp.data
            // subscribe to SSE progress
            const token = localStorage.getItem('token')
            const base = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'
            const url = `${base}/files/${saved._id}/progress?token=${token}`
            const es = new EventSource(url)
            esRef.current = es
            es.addEventListener('progress', (ev) => {
                const d = JSON.parse(ev.data || '{}')
                setPercent(d.percent ?? null)
                setStatus({ type: 'info', text: `Processing ${d.processed}/${d.total} (${d.percent}%)` })
            })
            es.addEventListener('done', (ev) => {
                const d = JSON.parse(ev.data || '{}')
                setPercent(100)
                setStatus({ type: 'success', text: 'Uploaded and processed' })
                addToast('Uploaded successfully', 'success')
                es.close()
                esRef.current = null
                setFile(null)
                if (inputRef.current) inputRef.current.value = ''
                setUploading(false)
                onUploaded && onUploaded()
            })
            es.onerror = () => { try { es.close() } catch (e) { }; esRef.current = null; setUploading(false) }
        } catch (err) {
            const msg = err.response?.data?.message || 'Upload failed'
            setStatus({ type: 'error', text: msg })
            addToast(msg, 'error')
            setUploading(false)
        }
    }

    useEffect(() => {
        return () => {
            if (esRef.current) try { esRef.current.close() } catch (e) { }
        }
    }, [])
    return (
        <div className="mb-4">
            {status && <div style={{ display: 'none' }} />}
            <form onSubmit={handleUpload} className="d-flex gap-2 align-items-center file-upload-container">
                <input ref={inputRef} type="file" accept=".xls,.xlsx" onChange={handleChange} className="file-upload-input" style={{ display: 'none' }} />
                <button type="button" className="btn btn-outline-primary" onClick={() => inputRef.current && inputRef.current.click()} title="Choose file">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                        <path d="M19.35 10.04A7 7 0 0 0 5 11h1a4 4 0 1 1 7.9-1.2A5 5 0 0 1 20 15h-1a3 3 0 0 0 .35-4.96z" />
                        <path d="M12 12v5" stroke="#fff" strokeWidth="0" />
                    </svg>
                    <span className="ms-2">Choose file</span>
                </button>
                <div className="ms-2 text-truncate" style={{ maxWidth: '220px' }}>{file?.name}</div>
                <button className="btn btn-primary icon-btn" disabled={!file || uploading}>
                    {uploading ? (
                        <>
                            <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden></span>
                            Uploading...
                        </>
                    ) : 'Upload'}
                </button>
                {percent !== null && (
                    <div className="ms-3" style={{ width: 220 }}>
                        <div className="progress" style={{ height: 18 }}>
                            <div className="progress-bar" role="progressbar" style={{ width: `${percent}%` }} aria-valuenow={percent} aria-valuemin="0" aria-valuemax="100">{percent}%</div>
                        </div>
                    </div>
                )}
            </form>
            {uploading && (
                <div className="blocking-overlay">
                    <div className="overlay-content text-center text-white">
                        <div className="spinner-border text-light mb-3" style={{ width: 48, height: 48 }} role="status"></div>
                        <div>Uploading and processing... {percent ? `${percent}%` : ''}</div>
                    </div>
                </div>
            )}
        </div>
    )
}
