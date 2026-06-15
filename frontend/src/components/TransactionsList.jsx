import React, { useEffect, useState } from 'react'
import api from '../api/axios'
import FileViewModal from './FileViewModal'

export default function TransactionsList({ refreshKey }) {
    const [rows, setRows] = useState([])
    const [loading, setLoading] = useState(false)
    const [page, setPage] = useState(1)
    const [limit, setLimit] = useState(10)
    const [total, setTotal] = useState(0)
    const [showModal, setShowModal] = useState(false)
    const [selected, setSelected] = useState(null)

    const fetch = async (p = 1, l = limit) => {
        setLoading(true)
        try {
            const res = await api.get('/transactions', { params: { page: p, limit: l } })
            setRows(res.data.rows || [])
            setTotal(res.data.total || 0)
            setPage(res.data.page || p)
        } catch (e) {
            console.error(e)
        } finally { setLoading(false) }
    }

    useEffect(() => { fetch(1, limit) }, [limit])
    useEffect(() => { if (typeof refreshKey !== 'undefined') fetch(1, limit) }, [refreshKey])

    const openDetails = (r) => { setSelected(r); setShowModal(true) }
    const [openFileView, setOpenFileView] = useState(false)

    if (loading) return <div>Loading transactions...</div>
    if (!rows.length) return <div>No transactions yet.</div>

    return (
        <div className="card mt-3">
            <div className="card-body">
                <div className="d-flex justify-content-between align-items-center mb-2">
                    <h5 className="card-title mb-0">Recent Transactions</h5>
                    <div className="d-flex align-items-center gap-2">
                        <label className="small text-muted mb-0">Rows:</label>
                        <select className="form-select form-select-sm" style={{ width: 90 }} value={limit} onChange={e => { const v = Number(e.target.value); setLimit(v); setPage(1) }}>
                            <option value={10}>10</option>
                            <option value={15}>15</option>
                            <option value={30}>30</option>
                        </select>
                    </div>
                </div>
                <div className="table-responsive">
                    <table className="table table-sm">
                        <thead>
                            <tr>
                                <th>TransactionId</th>
                                <th>File</th>
                                <th>Created</th>
                            </tr>
                        </thead>
                        <tbody>
                            {rows.map(r => (
                                <tr key={r._id}>
                                    <td>
                                        <a href="#" onClick={(e) => { e.preventDefault(); openDetails(r) }}>{r.transactionId || (r.ObjectData && r.ObjectData.transactionId) || '—'}</a>
                                    </td>
                                    <td>{r.fileId}</td>
                                    <td>{new Date(r.createdAt).toLocaleString()}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                <div className="d-flex justify-content-between">
                    <div className="text-muted small">Showing {(page - 1) * limit + 1} - {Math.min(page * limit, total)} of {total}</div>
                    <div>
                        <button className="btn btn-sm btn-outline-secondary me-2" onClick={() => { if (page > 1) { fetch(page - 1, limit) } }} disabled={page <= 1}>Prev</button>
                        <button className="btn btn-sm btn-outline-secondary" onClick={() => { if (page * limit < total) { fetch(page + 1, limit) } }} disabled={page * limit >= total}>Next</button>
                    </div>
                </div>

                {showModal && selected && (
                    <div className="modal-backdrop" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1060 }} onClick={() => setShowModal(false)}>
                        <div className="card" style={{ width: '720px', maxHeight: '80vh', overflow: 'auto' }} onClick={(e) => e.stopPropagation()}>
                            <div className="card-body">
                                <h5 className="card-title">Transaction Details</h5>
                                <div className="mb-3 small text-muted">TransactionId: {selected.transactionId || (selected.ObjectData && selected.ObjectData.transactionId)}</div>
                                <div>
                                    <pre style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{JSON.stringify(selected.ObjectData || selected.ObjectData, null, 2)}</pre>
                                </div>
                                <div className="text-end mt-3">
                                    <button className="btn btn-sm btn-secondary me-2" onClick={() => setShowModal(false)}>Close</button>
                                    <button className="btn btn-sm btn-primary" onClick={() => { setOpenFileView(true); setShowModal(false) }}>Open File View</button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
                {openFileView && selected && (
                    <FileViewModal fileId={selected.fileId} initialTransactionId={selected.transactionId || (selected.ObjectData && selected.ObjectData.transactionId)} onClose={() => setOpenFileView(false)} />
                )}

            </div>
        </div>
    )
}
