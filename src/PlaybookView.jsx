import { useState } from 'react'
import { Plus, Trash2, Book, TrendingUp, Target } from 'lucide-react'
import { strategiesService } from './supabaseClient'

export default function PlaybookView({ strategies = [], setStrategies, trades = [], showToast, session }) {
    const [newStrategy, setNewStrategy] = useState('')
    const [isAdding, setIsAdding] = useState(false)

    const handleAddStrategy = async () => {
        if (!newStrategy.trim()) return

        setIsAdding(true)
        try {
            const data = await strategiesService.create({
                name: newStrategy.trim(),
                user_id: session?.user?.id
            })
            if (setStrategies) {
                setStrategies(prev => [...prev, data])
            }
            setNewStrategy('')
            if (showToast) showToast('Estrategia creada', 'success')
        } catch (err) {
            console.error('Error creating strategy:', err)
            // Local fallback
            const localStrat = {
                id: Date.now().toString(),
                name: newStrategy.trim(),
                created_at: new Date().toISOString()
            }
            if (setStrategies) {
                setStrategies(prev => [...prev, localStrat])
            }
            setNewStrategy('')
            if (showToast) showToast('Estrategia guardada (local)', 'success')
        }
        setIsAdding(false)
    }

    const handleDeleteStrategy = async (id) => {
        if (!confirm('¿Eliminar esta estrategia?')) return

        try {
            await strategiesService.delete(id)
            if (setStrategies) {
                setStrategies(prev => prev.filter(s => s.id !== id))
            }
            if (showToast) showToast('Estrategia eliminada', 'success')
        } catch (err) {
            console.error('Error deleting strategy:', err)
            if (setStrategies) {
                setStrategies(prev => prev.filter(s => s.id !== id))
            }
        }
    }

    // Calculate stats per strategy
    const getStrategyStats = (strategyId) => {
        const stratTrades = trades.filter(t => t.strategy_id === strategyId)
        const totalPnl = stratTrades.reduce((acc, t) => acc + (parseFloat(t.pnl) || 0), 0)
        const wins = stratTrades.filter(t => parseFloat(t.pnl) > 0).length
        const losses = stratTrades.filter(t => parseFloat(t.pnl) < 0).length
        const winRate = stratTrades.length > 0 ? Math.round((wins / stratTrades.length) * 100) : 0

        return { trades: stratTrades.length, pnl: totalPnl, wins, losses, winRate }
    }

    return (
        <div className="playbook-view" style={{ maxWidth: '1000px', margin: '0 auto' }}>

            {/* Add Strategy Section */}
            <div className="content-card">
                <div className="card-header" style={{ marginBottom: '1rem' }}>
                    <h2 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <Book size={24} /> Mis Estrategias (Playbooks)
                    </h2>
                    <p style={{ color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                        Define tus estrategias de trading y analiza su rendimiento
                    </p>
                </div>

                {/* Add new strategy input */}
                <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '2rem' }}>
                    <input
                        type="text"
                        value={newStrategy}
                        onChange={e => setNewStrategy(e.target.value)}
                        placeholder="Nueva estrategia (ej: Gap Fill, VWAP Bounce, Breakout)"
                        onKeyDown={e => e.key === 'Enter' && handleAddStrategy()}
                        style={{ flex: 1 }}
                    />
                    <button
                        className="btn-primary"
                        onClick={handleAddStrategy}
                        disabled={isAdding || !newStrategy.trim()}
                    >
                        <Plus size={18} />
                        Crear
                    </button>
                </div>

                {/* Strategies Grid */}
                {strategies.length > 0 ? (
                    <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
                        gap: '1rem'
                    }}>
                        {strategies.map(strat => {
                            const stats = getStrategyStats(strat.id)
                            return (
                                <div key={strat.id} style={{
                                    background: 'var(--bg-secondary)',
                                    borderRadius: 'var(--radius-lg)',
                                    border: '1px solid var(--border)',
                                    padding: '1.25rem',
                                    position: 'relative'
                                }}>
                                    {/* Delete button */}
                                    <button
                                        className="btn-icon"
                                        style={{
                                            position: 'absolute',
                                            top: '0.75rem',
                                            right: '0.75rem',
                                            color: 'var(--text-muted)',
                                            opacity: 0.5
                                        }}
                                        onClick={() => handleDeleteStrategy(strat.id)}
                                        title="Eliminar"
                                    >
                                        <Trash2 size={16} />
                                    </button>

                                    {/* Strategy Name */}
                                    <h3 style={{
                                        fontSize: '1.1rem',
                                        fontWeight: 600,
                                        marginBottom: '1rem',
                                        paddingRight: '2rem'
                                    }}>
                                        {strat.name}
                                    </h3>

                                    {/* Stats */}
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                                        <div>
                                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Trades</div>
                                            <div style={{ fontSize: '1.25rem', fontWeight: 700 }}>{stats.trades}</div>
                                        </div>
                                        <div>
                                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Win Rate</div>
                                            <div style={{ fontSize: '1.25rem', fontWeight: 700, color: stats.winRate >= 50 ? 'var(--win)' : 'var(--loss)' }}>
                                                {stats.winRate}%
                                            </div>
                                        </div>
                                        <div style={{ gridColumn: '1 / -1' }}>
                                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>P&L Total</div>
                                            <div style={{
                                                fontSize: '1.5rem',
                                                fontWeight: 800,
                                                color: stats.pnl >= 0 ? 'var(--win)' : 'var(--loss)'
                                            }}>
                                                {stats.pnl >= 0 ? '+' : ''}${stats.pnl.toFixed(2)}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                ) : (
                    <div style={{
                        padding: '3rem',
                        textAlign: 'center',
                        color: 'var(--text-muted)',
                        background: 'var(--bg-secondary)',
                        borderRadius: 'var(--radius-lg)',
                        border: '1px dashed var(--border)'
                    }}>
                        <Book size={48} style={{ opacity: 0.3, marginBottom: '1rem' }} />
                        <p style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>No tienes estrategias definidas</p>
                        <p style={{ fontSize: '0.875rem' }}>Crea tu primera estrategia arriba para empezar a trackear su rendimiento</p>
                    </div>
                )}
            </div>
        </div>
    )
}
