import React, { useEffect, useState } from 'react'
import api from '../api/axios'

export default function FileViewModal({ fileId, initialTransactionId, onClose }) {
    const [rows, setRows] = useState([])
    const [loading, setLoading] = useState(false)
    const [selected, setSelected] = useState(null)
    const [page, setPage] = useState(1)
    const [limit] = useState(50)

    const fetch = async (p = 1) => {
        setLoading(true)
        try {
            const res = await api.get(`/transactions/file/${fileId}`, { params: { page: p, limit } })
            setRows(res.data.rows || [])
            setPage(res.data.page || p)
            if (initialTransactionId) {
                const found = (res.data.rows || []).find(r => r.transactionId === initialTransactionId || (r.ObjectData && r.ObjectData.transactionId === initialTransactionId))
                if (found) setSelected(found)
            }
        } catch (e) { console.error(e) } finally { setLoading(false) }
    }

    useEffect(() => { if (fileId) fetch(1) }, [fileId])

    return (
        <div className="modal-backdrop" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1070 }} onClick={onClose}>
            <div className="card file-view-modal" style={{ width: '90%', maxWidth: 1100, height: '80vh', overflow: 'hidden' }} onClick={e => e.stopPropagation()}>
                <div className="card-body d-flex p-0" style={{ height: '100%' }}>
                    <div style={{ width: '40%', borderRight: '1px solid rgba(0,0,0,0.06)', overflow: 'auto', padding: '1rem' }}>
                        <div className="d-flex justify-content-between align-items-center mb-2">
                            <h6 className="mb-0">Rows</h6>
                            <div className="small text-muted">{rows.length} rows</div>
                        </div>
                        {loading ? <div>Loading...</div> : (
                            <div className="list-group">
                                {rows.map(r => (
                                    <button key={r._id} className={`list-group-item list-group-item-action ${selected && selected._id === r._id ? 'active' : ''}`} onClick={() => setSelected(r)}>
                                        {r.transactionId || (r.ObjectData && r.ObjectData.transactionId) || r._id}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                    <div style={{ flex: 1, padding: '1rem', overflow: 'auto' }}>
                        <div className="d-flex justify-content-between align-items-start">
                            <h5>Details</h5>
                            <div>
                                <button className="btn btn-sm btn-secondary me-2" onClick={onClose}>Close</button>
                            </div>
                        </div>
                        {!selected && <div className="text-muted mt-3">Select a row to view details.</div>}
                        {selected && (
                            <div className="kv-grid mt-3">
                                {Object.entries(selected.ObjectData || {}).map(([k, v]) => (
                                    <div className="kv-row" key={k}>
                                        <div className="kv-key text-muted">{k}</div>
                                        <div className="kv-val">{v === null || v === undefined ? '—' : String(v)}</div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    )
}
