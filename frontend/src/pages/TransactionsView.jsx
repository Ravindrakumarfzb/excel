import React, { useEffect, useState, useContext } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import api from '../api/axios'
import { ToastContext } from '../context/ToastContext'

export default function TransactionsView() {
    const { fileId } = useParams()
    const [searchParams, setSearchParams] = useSearchParams()
    const pageParam = parseInt(searchParams.get('page') || '1', 10)
    const [page, setPage] = useState(pageParam)
    const [limit] = useState(20)
    const [rows, setRows] = useState([])
    const [total, setTotal] = useState(0)
    const [loading, setLoading] = useState(false)
    const { addToast } = useContext(ToastContext)

    const fetchRows = async (p = page) => {
        setLoading(true)
        try {
            const res = await api.get(`/transactions/file/${fileId}`, { params: { page: p, limit } })
            setRows(res.data.rows || [])
            setTotal(res.data.total || 0)
            setPage(res.data.page || p)
            setSearchParams({ page: res.data.page || p })
        } catch (err) {
            console.error(err)
            addToast && addToast(err.response?.data?.message || 'Failed to load rows', 'error')
        } finally { setLoading(false) }
    }

    useEffect(() => { fetchRows(page) }, [fileId])

    if (loading) return <div>Loading...</div>

    if (!rows.length) return <div>No data parsed from this file yet.</div>

    // derive columns from first row's data keys
    const cols = Object.keys(rows[0].data || {})

    return (
        <div>
            <h4>Parsed Transactions</h4>
            <div className="table-responsive">
                <table className="table table-sm table-bordered">
                    <thead>
                        <tr>
                            {cols.map(c => <th key={c}>{c}</th>)}
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map(r => (
                            <tr key={r._id}>
                                {cols.map(c => <td key={c}>{r.data[c] != null ? String(r.data[c]) : ''}</td>)}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <div className="d-flex justify-content-between align-items-center mt-2">
                <div className="text-muted small">Showing {(page - 1) * limit + 1} - {Math.min(page * limit, total)} of {total}</div>
                <div>
                    <button className="btn btn-sm btn-outline-secondary me-2" onClick={() => fetchRows(page - 1)} disabled={page <= 1}>Prev</button>
                    <button className="btn btn-sm btn-outline-secondary" onClick={() => fetchRows(page + 1)} disabled={page * limit >= total}>Next</button>
                </div>
            </div>
        </div>
    )
}
