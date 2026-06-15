import React from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api/axios'

export default function FileTable({ files = [], loading, onReplaceClick, onDelete }) {
    if (loading) return <div>Loading...</div>
    if (!files.length) return <div>No files uploaded yet.</div>
    const navigate = useNavigate()

    const handleDownload = async (file) => {
        try {
            const resp = await api.get(`/files/${file._id}/download`, { responseType: 'blob' })
            const blob = new Blob([resp.data], { type: resp.data.type || 'application/octet-stream' })
            const url = window.URL.createObjectURL(blob)
            const a = document.createElement('a')
            a.href = url
            a.download = file.originalName || `${file._id}.xlsx`
            document.body.appendChild(a)
            a.click()
            a.remove()
            window.URL.revokeObjectURL(url)
        } catch (err) { console.error('Download failed', err) }
    }

    return (
        <div className="table-responsive">
            <table className="table table-striped">
                <thead>
                    <tr>
                        <th>File Name</th>
                        <th>Upload Date</th>
                        <th>Status</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    {files.map(f => (
                        <tr key={f._id}>
                            <td>{f.originalName}</td>
                            <td>{new Date(f.uploadedAt).toLocaleString()}</td>
                            <td>
                                {f.processing ? (
                                    <span className="badge bg-warning text-dark">Processing {f.processedCount || 0}</span>
                                ) : (
                                    <span className="badge bg-success">Ready</span>
                                )}
                            </td>
                            <td>
                                <button title="Download Excel" className="btn btn-sm btn-outline-primary me-2 icon-btn" style={{ padding: '6px 8px' }} onClick={() => handleDownload(f)}>
                                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16" aria-hidden>
                                        <path d="M.5 9.9a.5.5 0 0 1 .5-.4h3v-7a.5.5 0 0 1 1 0v7h3a.5.5 0 0 1 .4.8l-4 5.2a.5.5 0 0 1-.8 0l-4-5.2a.5.5 0 0 1-.1-.4z" />
                                        <path d="M7.646 11.854a.5.5 0 0 0 .708 0l3-3a.5.5 0 1 0-.708-.708L8.5 10.293V1.5a.5.5 0 0 0-1 0v8.793L5.354 8.146a.5.5 0 1 0-.708.708l3 3z" />
                                    </svg>
                                </button>
                                <button title="Replace" aria-label="Replace" className="btn btn-sm btn-outline-secondary me-2 icon-btn" onClick={() => onReplaceClick && onReplaceClick(f._id)} style={{ padding: '6px 8px' }}>
                                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16" aria-hidden>
                                        <path d="M12.146.854a.5.5 0 0 1 .708 0l2.292 2.292a.5.5 0 0 1 0 .708l-9.193 9.193a.5.5 0 0 1-.168.11l-4 1.5a.5.5 0 0 1-.65-.65l1.5-4a.5.5 0 0 1 .11-.168l9.193-9.193zM11.207 3L13 4.793 12.293 5.5 10.5 3.707 11.207 3zM9.5 4.207L11.793 6.5 4 14.293l-1.793-.646L9.5 4.207z" />
                                    </svg>
                                </button>
                                <button title="Delete" aria-label="Delete" className="btn btn-sm btn-outline-danger icon-btn" onClick={() => onDelete && onDelete(f._id)} style={{ padding: '6px 8px' }}>
                                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16" aria-hidden>
                                        <path d="M5.5 5.5A.5.5 0 0 1 6 5h4a.5.5 0 0 1 .5.5v8a1 1 0 0 1-1 1H6.5a1 1 0 0 1-1-1v-8zM14.5 3a1 1 0 0 1-1 1H13v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V4h-.5a1 1 0 0 1 0-2h3.5a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1H14.5a1 1 0 0 1 1 1zM6.5 1a.5.5 0 0 0-.5.5V2h4v-.5a.5.5 0 0 0-.5-.5h-3z" />
                                    </svg>
                                </button>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    )
}
