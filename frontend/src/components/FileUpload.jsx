import React, { useState, useRef, useContext } from 'react'
import api from '../api/axios'
import { ToastContext } from '../context/ToastContext'

export default function FileUpload({ onUploaded }) {
    const [file, setFile] = useState(null)
    const [status, setStatus] = useState(null)
    const inputRef = useRef(null)
    const { addToast } = useContext(ToastContext)

    const handleChange = (e) => setFile(e.target.files[0])

    const handleUpload = async (e) => {
        e.preventDefault(); setStatus(null)
        if (!file) return setStatus({ type: 'error', text: 'Select a file' })
        const form = new FormData(); form.append('file', file)
        try {
            setStatus({ type: 'info', text: 'Uploading...' })
            await api.post('/files/upload', form, { headers: { 'Content-Type': 'multipart/form-data' } })
            setStatus({ type: 'success', text: 'Uploaded successfully' })
            addToast('Uploaded successfully', 'success')
            // clear controlled state and the underlying file input so it appears empty
            setFile(null)
            if (inputRef.current) inputRef.current.value = ''
            onUploaded && onUploaded()
        } catch (err) {
            const msg = err.response?.data?.message || 'Upload failed'
            setStatus({ type: 'error', text: msg })
            addToast(msg, 'error')
        }
    }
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
                <button className="btn btn-primary icon-btn" disabled={!file}>Upload</button>
            </form>
        </div>
    )
}
