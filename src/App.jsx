import { useState, useEffect, useCallback } from 'react'
import {
    LayoutDashboard,
    Calendar,
    BarChart3,
    ScrollText,
    Plus,
    Minus,
    TrendingUp,
    Target,
    Award,
    DollarSign,
    ChevronLeft,
    ChevronRight,
    X,
    ArrowUpRight,
    ArrowDownRight,
    Trash2,
    Download,
    Upload,
    Image,
    Eye,
    Settings,
    Database,
    Cloud,
    CloudOff,
    RefreshCw,
    Wallet,
    ArrowDownToLine,
    ArrowUpFromLine,
    Focus,
    Book,
    Edit2,
    Globe,
    LogOut,
    User
} from 'lucide-react'
import Auth from './Auth'
import PreSessionChecklist from './PreSessionChecklist'
import GalleryView from './GalleryView'
import SettingsView from './SettingsView'
import NewsView from './NewsView'
import PlaybookView from './PlaybookView'
import {
    AreaChart,
    Area,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell,
    BarChart,
    Bar,
    Legend
} from 'recharts'
import { supabase, tradesService, rulesService, storageService, transactionsService, strategiesService } from './supabaseClient'

// Storage key for local fallback
const STORAGE_KEY = 'tj_trades_v2'
const RULES_KEY = 'tj_rules'
const TRANSACTIONS_KEY = 'tj_transactions'
const STRATEGIES_KEY = 'tj_strategies'

// Supabase URL for image uploads
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY

// Custom hook for localStorage
function useLocalStorage(key, initialValue) {
    const [value, setValue] = useState(() => {
        try {
            const item = localStorage.getItem(key)
            return item ? JSON.parse(item) : initialValue
        } catch {
            return initialValue
        }
    })

    useEffect(() => {
        localStorage.setItem(key, JSON.stringify(value))
    }, [key, value])

    return [value, setValue]
}

// Calculate trade result based on PnL (±$50 margin for BE)
function calculateResult(pnl) {
    const num = parseFloat(pnl) || 0
    if (num > 50) return 'Win'
    if (num < -50) return 'Loss'
    return 'BE'
}

// Check if a date is before today (ignoring time)
function isBeforeToday(date, today) {
    const d1 = new Date(date)
    d1.setHours(0, 0, 0, 0)
    const d2 = new Date(today)
    d2.setHours(0, 0, 0, 0)
    return d1 < d2
}

// Toast notification component
function Toast({ message, type, onClose }) {
    useEffect(() => {
        const timer = setTimeout(onClose, 3000)
        return () => clearTimeout(timer)
    }, [onClose])

    return <div className={`toast ${type}`}>{message}</div>
}

// Main App Component
export default function App() {
    const [session, setSession] = useState(null)
    const [currentView, setCurrentView] = useState('dashboard')
    const [trades, setTrades] = useState([])
    const [rules, setRules] = useState([])
    const [transactions, setTransactions] = useState([])
    const [strategies, setStrategies] = useState([])
    const [currentMonth, setCurrentMonth] = useState(new Date())
    const [showTradeModal, setShowTradeModal] = useState(false)
    const [showBalanceModal, setShowBalanceModal] = useState(false)
    const [showRiskModal, setShowRiskModal] = useState(false)
    const [showDayModal, setShowDayModal] = useState(false)
    const [selectedDate, setSelectedDate] = useState(null)
    const [selectedTrade, setSelectedTrade] = useState(null)
    const [showDisciplineModal, setShowDisciplineModal] = useState(false)
    const [lastSavedTradeId, setLastSavedTradeId] = useState(null)
    const [toasts, setToasts] = useState([])
    const [isOnline, setIsOnline] = useState(true)
    const [isLoading, setIsLoading] = useState(true)
    const [isSyncing, setIsSyncing] = useState(false)
    const [checklistCompleted, setChecklistCompleted] = useState(() => {
        const today = new Date().toISOString().split('T')[0]
        return localStorage.getItem('tj_checklist_date') === today
    })

    // Initialize Session
    useEffect(() => {
        supabase.auth.getSession().then(({ data: { session } }) => {
            setSession(session)
        })

        const {
            data: { subscription },
        } = supabase.auth.onAuthStateChange((_event, session) => {
            setSession(session)
        })

        return () => subscription.unsubscribe()
    }, [])

    // Load data from Supabase on mount
    const loadData = useCallback(async () => {
        console.log('loadData called, session:', session?.user?.id)
        if (!session) {
            console.log('No session, skipping load')
            return
        }

        setIsLoading(true)
        try {
            // Try to load from Supabase - FILTER BY USER
            const { data: { user } } = await supabase.auth.getUser()
            console.log('User from getUser:', user?.id)

            const { data: tradesData, error: tradesError } = await supabase
                .from('trades')
                .select('*')
                .eq('user_id', user.id)
                .order('created_at', { ascending: false })

            console.log('Trades loaded:', tradesData?.length, 'error:', tradesError)

            if (tradesError) throw tradesError

            // Transform Supabase data to match local format
            const formattedTrades = tradesData.map(t => ({
                id: t.id,
                date: t.date,
                instrument: t.instrument,
                direction: t.direction,
                pnl: t.pnl,
                contracts: t.contracts,
                reason: t.reason,
                corrections: t.corrections,
                confluences: t.confluences || [],
                emotions: t.emotions || [],
                notes: t.notes,
                images: t.images || [],
                createdAt: t.created_at,
                strategy_id: t.strategy_id
            }))

            setTrades(formattedTrades)
            setIsOnline(true)

            // Load rules
            const { data: rulesData, error: rulesError } = await supabase
                .from('rules')
                .select('*')
                .eq('user_id', user.id)
                .order('created_at', { ascending: true })

            console.log('Rules loaded:', rulesData?.length, 'error:', rulesError)

            if (!rulesError && rulesData && rulesData.length > 0) {
                setRules(rulesData.map(r => ({ id: r.id, content: r.content })))
            } else {
                // Default rules if none in DB
                setRules([
                    { id: '1', content: 'Máximo 3 trades por día' },
                    { id: '2', content: 'Solo trades A+' },
                    { id: '3', content: 'Stop loss obligatorio' }
                ])
            }

            // Load transactions
            const { data: transactionsData, error: transactionsError } = await supabase
                .from('account_transactions')
                .select('*')
                .eq('user_id', user.id)
                .order('created_at', { ascending: false })

            console.log('Transactions loaded:', transactionsData?.length, 'error:', transactionsError)

            if (!transactionsError && transactionsData) {
                setTransactions(transactionsData)
            }

        } catch (err) {
            console.error('Error loading from Supabase:', err)
            setIsOnline(false)
            // Fallback to localStorage
            try {
                const localTrades = localStorage.getItem(STORAGE_KEY)
                const localRules = localStorage.getItem(RULES_KEY)
                const localTransactions = localStorage.getItem(TRANSACTIONS_KEY)
                if (localTrades) setTrades(JSON.parse(localTrades))
                if (localRules) setRules(JSON.parse(localRules))
                if (localTransactions) setTransactions(JSON.parse(localTransactions))
                const localStrategies = localStorage.getItem(STRATEGIES_KEY)
                if (localStrategies) setStrategies(JSON.parse(localStrategies))
            } catch { }
        }
        setIsLoading(false)
    }, [session])

    // Load strategies
    useEffect(() => {
        const loadStrategies = async () => {
            console.log('Loading strategies, session:', session?.user?.id)
            try {
                if (session?.user?.id) {
                    const data = await strategiesService.getAll(session.user.id)
                    console.log('Strategies loaded:', data)
                    setStrategies(data)
                }
            } catch (err) {
                console.error('Error loading strategies:', err)
            }
        }
        if (session) {
            loadStrategies()
        }
    }, [session])

    useEffect(() => {
        console.log('Session changed, loading data:', session?.user?.id)
        if (session) {
            loadData()
        }
    }, [session, loadData])

    // Save to localStorage as backup
    useEffect(() => {
        if (trades.length > 0) {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(trades))
        }
    }, [trades])

    useEffect(() => {
        if (transactions.length > 0) {
            localStorage.setItem(TRANSACTIONS_KEY, JSON.stringify(transactions))
        }
    }, [transactions])

    useEffect(() => {
        if (strategies.length > 0) {
            localStorage.setItem(STRATEGIES_KEY, JSON.stringify(strategies))
        }
    }, [strategies])


    const showToast = (message, type = '') => {
        const id = Date.now()
        setToasts(prev => [...prev, { id, message, type }])
    }

    const removeToast = (id) => {
        setToasts(prev => prev.filter(t => t.id !== id))
    }

    const formatDate = (date) => {
        return new Intl.DateTimeFormat('es', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            year: 'numeric'
        }).format(date)
    }

    // Get trades for a specific date
    const getTradesForDate = (dateStr) => {
        return trades.filter(t => t.date === dateStr)
    }

    // Get today's trades
    const todayStr = new Date().toISOString().split('T')[0]
    const todayTrades = getTradesForDate(todayStr)

    // Calculate stats
    const wins = trades.filter(t => calculateResult(t.pnl) === 'Win').length
    const losses = trades.filter(t => calculateResult(t.pnl) === 'Loss').length
    const winrate = trades.length > 0
        ? Math.round((wins / trades.length) * 100)
        : null

    const totalPnl = trades.reduce((sum, t) => sum + (parseFloat(t.pnl) || 0), 0)

    // Calculate account balance (deposits - withdrawals + trading profit)
    const depositsTotal = transactions.reduce((sum, t) => {
        if (t.type === 'deposit' || t.type === 'initial') {
            return sum + parseFloat(t.amount || 0)
        }
        return sum
    }, 0)

    const withdrawalsTotal = transactions.reduce((sum, t) => {
        if (t.type === 'withdrawal') {
            return sum + parseFloat(t.amount || 0)
        }
        return sum
    }, 0)

    const accountBalance = depositsTotal - withdrawalsTotal + totalPnl

    // Transaction handler
    const handleAddTransaction = async (type, amount, description) => {
        setIsSyncing(true)
        try {
            const { data, error } = await supabase
                .from('account_transactions')
                .insert([{ ...{ type, amount, description }, user_id: session.user.id }])
                .select()
                .single()

            if (error) throw error
            setTransactions(prev => [data, ...prev])
            showToast(type === 'deposit' ? 'Depósito registrado ☁️' : 'Retiro registrado ☁️', 'success')
        } catch (err) {
            console.error('Error saving transaction:', err)
            const localTx = {
                id: Date.now().toString(),
                type,
                amount,
                description,
                created_at: new Date().toISOString()
            }
            setTransactions(prev => [localTx, ...prev])
            showToast('Transacción guardada localmente', 'warning')
        }
        setIsSyncing(false)
        setShowBalanceModal(false)
    }

    // Trade handlers with Supabase sync
    const handleAddTrade = async (tradeData) => {
        setIsSyncing(true)
        const newTrade = {
            date: new Date().toISOString().split('T')[0],
            instrument: tradeData.instrument,
            direction: tradeData.direction,
            pnl: tradeData.pnl,
            contracts: tradeData.contracts,
            reason: tradeData.reason || '',
            corrections: tradeData.corrections || '',
            confluences: tradeData.confluences || [],
            emotions: tradeData.emotions || [],
            notes: tradeData.notes || '',
            images: tradeData.images || [],
            strategy_id: tradeData.strategy_id || null,
            created_at: new Date().toISOString(),
            user_id: session.user.id
        }

        try {
            const { data, error } = await supabase
                .from('trades')
                .insert([newTrade])
                .select()
                .single()

            if (error) throw error

            // Add to local state with returned ID
            const formattedTrade = {
                id: data.id,
                date: data.date,
                ...tradeData,
                createdAt: data.created_at
            }
            setTrades(prev => [formattedTrade, ...prev])
            setLastSavedTradeId(data.id)
            setIsOnline(true)
            showToast('Trade guardado en la nube ☁️', 'success')
        } catch (err) {
            console.error('Error saving to Supabase:', err)
            // Save locally as fallback
            const localTrade = {
                id: Date.now().toString(36) + Math.random().toString(36).substr(2),
                date: new Date().toISOString().split('T')[0],
                ...tradeData,
                createdAt: new Date().toISOString()
            }
            setTrades(prev => [localTrade, ...prev])
            setLastSavedTradeId(localTrade.id)
            setIsOnline(false)
            showToast('Trade guardado localmente (sin conexión)', 'warning')
        }

        setShowTradeModal(false)
        setIsSyncing(false)

        // Open Discipline Modal
        setTimeout(() => {
            setShowDisciplineModal(true)
        }, 500)
    }

    const handleDeleteTrade = async (tradeId) => {
        setIsSyncing(true)
        try {
            const { error } = await supabase
                .from('trades')
                .delete()
                .eq('id', tradeId)

            if (error) throw error
            showToast('Trade eliminado de la nube', 'success')
        } catch (err) {
            console.error('Error deleting from Supabase:', err)
            showToast('Trade eliminado localmente')
        }

        setTrades(prev => prev.filter(t => t.id !== tradeId))
        setSelectedTrade(null)
        setIsSyncing(false)
    }

    const navigateMonth = (dir) => {
        setCurrentMonth(prev => {
            const newDate = new Date(prev)
            newDate.setMonth(newDate.getMonth() + dir)
            return newDate
        })
    }

    const openDayDetails = (dateStr) => {
        setSelectedDate(dateStr)
        setShowDayModal(true)
    }

    const exportData = () => {
        const data = {
            trades,
            rules,
            exportedAt: new Date().toISOString()
        }
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `trading-journal-${new Date().toISOString().split('T')[0]}.json`
        a.click()
        URL.revokeObjectURL(url)
        showToast('Datos exportados')
    }

    if (!session) {
        return <Auth />
    }

    if (!checklistCompleted) {
        return <PreSessionChecklist onComplete={() => {
            setChecklistCompleted(true)
            localStorage.setItem('tj_checklist_date', new Date().toISOString().split('T')[0])
        }} />
    }

    return (
        <div className="app">
            {/* Sidebar */}
            <aside className="sidebar">
                <div className="logo">
                    <TrendingUp size={24} />
                </div>

                <nav className="nav">
                    {[
                        { id: 'dashboard', icon: LayoutDashboard },
                        { id: 'playbook', icon: Book },
                        { id: 'gallery', icon: Image },
                        { id: 'news', icon: Globe },
                        { id: 'stats', icon: BarChart3 },
                        { id: 'rules', icon: ScrollText },
                        { id: 'settings', icon: Settings },
                        { id: 'zen', icon: Focus }
                    ].map(({ id, icon: Icon }) => (
                        <button
                            key={id}
                            className={`nav-item ${currentView === id ? 'active' : ''}`}
                            onClick={() => setCurrentView(id)}
                        >
                            <Icon size={22} />
                        </button>
                    ))}

                    <button
                        className="nav-item"
                        onClick={() => supabase.auth.signOut()}
                        style={{ marginTop: 'auto', color: 'var(--loss)' }}
                        title="Cerrar Sesión"
                    >
                        <LogOut size={22} />
                    </button>
                </nav>

                <button className="nav-item" onClick={exportData} style={{ marginTop: 'auto' }}>
                    <Download size={20} />
                </button>
            </aside>

            {/* Main Content */}
            <main className="main">
                <header className="header">
                    <div className="header-title">
                        <h1>
                            {currentView === 'dashboard' && 'Dashboard'}
                            {currentView === 'playbook' && 'Playbook'}
                            {currentView === 'gallery' && 'Galería de Setups'}
                            {currentView === 'news' && 'Noticias'}
                            {currentView === 'stats' && 'Estadísticas'}
                            {currentView === 'settings' && 'Configuración'}
                            {currentView === 'rules' && 'Mis Reglas'}
                            {currentView === 'zen' && 'Modo Zen'}
                        </h1>
                        <p className="header-date">{formatDate(new Date())}</p>
                    </div>

                    {(currentView === 'dashboard' || currentView === 'playbook' || currentView === 'zen') && (
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                            <button
                                className="btn-secondary"
                                onClick={() => setShowRiskModal(true)}
                            >
                                <Target size={18} />
                                Calc. Riesgo
                            </button>
                            <button
                                className="btn-primary"
                                onClick={() => setShowTradeModal(true)}
                            >
                                <Plus size={18} />
                                Nuevo Trade
                            </button>
                        </div>
                    )}
                </header>

                {/* Dashboard View - TradePath Style */}
                {currentView === 'dashboard' && (
                    <div className="dashboard-tradepath">
                        {/* Main Content Area */}
                        <div className="dashboard-main">
                            {/* Large Calendar */}
                            <div className="calendar-panel">
                                <DashboardCalendar
                                    currentMonth={currentMonth}
                                    trades={trades}
                                    onNavigate={navigateMonth}
                                    onDayClick={openDayDetails}
                                />
                            </div>        {/* Bottom Stats Row */}
                            <div className="stats-row" style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '1.5rem', marginBottom: '2rem' }}>
                                {/* Equity Curve Chart */}
                                <div className="stat-card" style={{ gridColumn: '1 / -1', minHeight: '350px' }}>
                                    <div className="card-header">
                                        <h3><TrendingUp size={20} /> Curva de Equidad</h3>
                                    </div>
                                    <div style={{ width: '100%', height: '300px', minHeight: '300px' }}>
                                        <ResponsiveContainer width="100%" height="100%">
                                            <AreaChart data={trades.slice().reverse().map((t, i, arr) => {
                                                const cumulative = arr.slice(0, i + 1).reduce((acc, curr) => acc + (parseFloat(curr.pnl) || 0), 0);
                                                return { date: t.date, balance: cumulative };
                                            })}>
                                                <defs>
                                                    <linearGradient id="colorPnl" x1="0" y1="0" x2="0" y2="1">
                                                        <stop offset="5%" stopColor="var(--accent-primary)" stopOpacity={0.3} />
                                                        <stop offset="95%" stopColor="var(--accent-primary)" stopOpacity={0} />
                                                    </linearGradient>
                                                </defs>
                                                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                                                <XAxis
                                                    dataKey="date"
                                                    stroke="var(--text-muted)"
                                                    fontSize={12}
                                                    tickLine={false}
                                                    axisLine={false}
                                                />
                                                <YAxis
                                                    stroke="var(--text-muted)"
                                                    fontSize={12}
                                                    tickLine={false}
                                                    axisLine={false}
                                                    tickFormatter={(value) => `$${value}`}
                                                />
                                                <Tooltip
                                                    contentStyle={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)', borderRadius: 'var(--radius-md)' }}
                                                    itemStyle={{ color: 'var(--text-primary)' }}
                                                    formatter={(value) => [`$${value.toFixed(2)}`, 'Equity']}
                                                />
                                                <Area
                                                    type="monotone"
                                                    dataKey="balance"
                                                    stroke="var(--accent-primary)"
                                                    strokeWidth={3}
                                                    fillOpacity={1}
                                                    fill="url(#colorPnl)"
                                                />
                                            </AreaChart>
                                        </ResponsiveContainer>
                                    </div>
                                </div>
                            </div>

                            <div className="stats-row">
                                {/* Win Rate Card (Donut Chart) */}
                                <div className="stat-card-tp">
                                    <div className="stat-header">
                                        <span className="stat-title">Win Rate Ratio</span>
                                    </div>
                                    <div style={{ height: '160px', position: 'relative' }}>
                                        <ResponsiveContainer width="100%" height="100%">
                                            <PieChart>
                                                <Pie
                                                    data={[
                                                        { name: 'Wins', value: wins },
                                                        { name: 'Losses', value: losses },
                                                        { name: 'BE', value: trades.filter(t => calculateResult(t.pnl) === 'BE').length }
                                                    ]}
                                                    cx="50%"
                                                    cy="50%"
                                                    innerRadius={60}
                                                    outerRadius={75}
                                                    paddingAngle={5}
                                                    dataKey="value"
                                                >
                                                    <Cell fill="var(--win)" />
                                                    <Cell fill="var(--loss)" />
                                                    <Cell fill="var(--text-muted)" />
                                                </Pie>
                                                <Tooltip />
                                            </PieChart>
                                        </ResponsiveContainer>
                                        <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', textAlign: 'center' }}>
                                            <span style={{ fontSize: '1.5rem', fontWeight: '800', color: 'var(--text-primary)' }}>{winrate}%</span>
                                            <span style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)' }}>Win Rate</span>
                                        </div>
                                    </div>
                                </div>


                                {/* Avg Win/Loss Card */}
                                <div className="stat-card-tp">
                                    <div className="stat-header">
                                        <span className="stat-title">Avg Win/Loss</span>
                                        <span className="stat-indicator neutral"></span>
                                    </div>
                                    <div className="stat-main">
                                        <span className="stat-big-value neutral">
                                            {(() => {
                                                const avgWin = wins > 0
                                                    ? trades.filter(t => calculateResult(t.pnl) === 'Win').reduce((s, t) => s + parseFloat(t.pnl), 0) / wins
                                                    : 0
                                                const avgLoss = losses > 0
                                                    ? Math.abs(trades.filter(t => calculateResult(t.pnl) === 'Loss').reduce((s, t) => s + parseFloat(t.pnl), 0) / losses)
                                                    : 0
                                                const ratio = avgLoss > 0 ? (avgWin / avgLoss).toFixed(1) : '0.0'
                                                return ratio
                                            })()}
                                        </span>
                                    </div>
                                    <div className="win-loss-bars">
                                        <div className="bar-container">
                                            <span className="bar-label">${(() => {
                                                const avgWin = wins > 0
                                                    ? trades.filter(t => calculateResult(t.pnl) === 'Win').reduce((s, t) => s + parseFloat(t.pnl), 0) / wins
                                                    : 0
                                                return avgWin.toFixed(0)
                                            })()}</span>
                                            <div className="bar win"></div>
                                        </div>
                                        <div className="bar-container">
                                            <span className="bar-label loss">-${(() => {
                                                const avgLoss = losses > 0
                                                    ? Math.abs(trades.filter(t => calculateResult(t.pnl) === 'Loss').reduce((s, t) => s + parseFloat(t.pnl), 0) / losses)
                                                    : 0
                                                return avgLoss.toFixed(0)
                                            })()}</span>
                                            <div className="bar loss"></div>
                                        </div>
                                    </div>
                                </div>

                                {/* Total PnL Card */}
                                <div className="stat-card-tp">
                                    <div className="stat-header">
                                        <span className="stat-title">Total P&L</span>
                                        <span className={`stat-indicator ${totalPnl >= 0 ? 'win' : 'loss'}`}></span>
                                    </div>
                                    <div className="stat-main">
                                        <span className={`stat-big-value ${totalPnl >= 0 ? 'win' : 'loss'}`}>
                                            {totalPnl >= 0 ? '+' : ''}${totalPnl.toFixed(0)}
                                        </span>
                                    </div>
                                    <div className="pnl-details">
                                        <div className="pnl-row">
                                            <span>Total Trades</span>
                                            <span>{trades.length}</span>
                                        </div>
                                        <div className={`pnl-bar ${totalPnl >= 0 ? 'positive' : 'negative'}`}></div>
                                    </div>
                                </div>

                                {/* Profit Factor Card */}
                                <div className="stat-card-tp">
                                    <div className="stat-header">
                                        <span className="stat-title">Profit Factor</span>
                                        <span className="stat-indicator neutral"></span>
                                    </div>
                                    <div className="stat-main">
                                        <span className="stat-big-value neutral">
                                            {(() => {
                                                const grossProfit = trades.filter(t => parseFloat(t.pnl) > 0).reduce((s, t) => s + parseFloat(t.pnl), 0)
                                                const grossLoss = Math.abs(trades.filter(t => parseFloat(t.pnl) < 0).reduce((s, t) => s + parseFloat(t.pnl), 0))
                                                return grossLoss > 0 ? (grossProfit / grossLoss).toFixed(2) : '--'
                                            })()}
                                        </span>
                                    </div>
                                    <div className="factor-info">
                                        <span className="factor-label">&gt; 1.0 = Profitable</span>
                                    </div>
                                    <div className="factor-info">
                                        <span className="factor-label">&gt; 1.0 = Profitable</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Sidebar: Balance + Recent Trades */}
                        <div className="dashboard-sidebar">
                            {/* Account Balance Card */}
                            <div className="account-balance-card">
                                <div className="balance-header">
                                    <Wallet size={20} />
                                    <span>Account Balance</span>
                                </div>
                                <div className={`balance-amount ${accountBalance >= 0 ? 'positive' : 'negative'}`}>
                                    ${accountBalance.toFixed(2)}
                                </div>
                                <div className="balance-details">
                                    <div className="balance-row">
                                        <span>Deposited:</span>
                                        <span className="positive">+${depositsTotal.toFixed(0)}</span>
                                    </div>
                                    <div className="balance-row">
                                        <span>Withdrawn:</span>
                                        <span className="negative">-${withdrawalsTotal.toFixed(0)}</span>
                                    </div>
                                    <div className="balance-row">
                                        <span>Trading P&L:</span>
                                        <span className={totalPnl >= 0 ? 'positive' : 'negative'}>
                                            {totalPnl >= 0 ? '+' : ''}${totalPnl.toFixed(0)}
                                        </span>
                                    </div>
                                </div>
                                <div className="balance-actions">
                                    <button
                                        className="balance-btn deposit"
                                        onClick={() => setShowBalanceModal('deposit')}
                                    >
                                        <ArrowDownToLine size={14} /> Depositar
                                    </button>
                                    <button
                                        className="balance-btn withdraw"
                                        onClick={() => setShowBalanceModal('withdrawal')}
                                    >
                                        <ArrowUpFromLine size={14} /> Retirar
                                    </button>
                                </div>
                            </div>

                            {/* Recent Trades Panel */}
                            <div className="recent-trades-panel">
                                <div className="panel-header">
                                    <h3>Recent Trades</h3>
                                    <button className="btn-icon" onClick={() => setShowTradeModal(true)}>
                                        <Plus size={16} />
                                    </button>
                                </div>
                                <div className="recent-trades-list">
                                    {trades.slice(0, 8).map((trade) => {
                                        const pnl = parseFloat(trade.pnl) || 0
                                        return (
                                            <div
                                                key={trade.id}
                                                className={`recent-trade-item ${pnl >= 0 ? 'profit' : 'loss'}`}
                                                onClick={() => setSelectedTrade(trade)}
                                            >
                                                <span className="trade-pnl-badge">
                                                    {pnl >= 0 ? '+' : ''}${pnl.toFixed(0)}
                                                </span>
                                                <span className="trade-instrument">{trade.instrument}</span>
                                                <span className="trade-date">{trade.date}</span>
                                            </div>
                                        )
                                    })}
                                    {trades.length > 8 && (
                                        <button
                                            className="view-more-btn"
                                            onClick={() => setCurrentView('calendar')}
                                        >
                                            View More
                                        </button>
                                    )}
                                    {trades.length === 0 && (
                                        <div className="empty-recent">
                                            <p>No trades yet</p>
                                            <button className="btn-secondary" onClick={() => setShowTradeModal(true)}>
                                                <Plus size={14} /> Add Trade
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Playbook View */}
                {
                    currentView === 'playbook' && (
                        <PlaybookView
                            strategies={strategies}
                            setStrategies={setStrategies}
                            trades={trades}
                            showToast={showToast}
                            session={session}
                        />
                    )
                }

                {/* Stats View */}
                {
                    currentView === 'stats' && (
                        <StatsView trades={trades} transactions={transactions} strategies={strategies} />
                    )
                }

                {/* Rules View */}
                {
                    currentView === 'rules' && (
                        <RulesView
                            rules={rules}
                            setRules={setRules}
                            showToast={showToast}
                        />
                    )
                }

                {/* Settings View */}
                {currentView === 'settings' && (
                    <SettingsView
                        strategies={strategies}
                        setStrategies={setStrategies}
                        showToast={showToast}
                        session={session}
                    />
                )}

                {/* Zen Mode View */}
                {
                    currentView === 'zen' && (
                        <ZenModeView
                            trades={trades}
                            accountBalance={accountBalance}
                            dailyPnl={trades.filter(t => t.date === new Date().toISOString().split('T')[0]).reduce((acc, t) => acc + (parseFloat(t.pnl) || 0), 0)}
                            rules={rules}
                            onOpenTradeModal={() => setShowTradeModal(true)}
                        />
                    )
                }

                {/* News View */}
                {currentView === 'news' && <NewsView />}

                {/* Gallery View */}
                {currentView === 'gallery' && <GalleryView trades={trades} />}

            </main >

            {/* Trade Modal */}
            {
                showTradeModal && (
                    <TradeModal
                        onClose={() => setShowTradeModal(false)}
                        onSubmit={handleAddTrade}
                        strategies={strategies}
                    />
                )
            }

            {/* Balance Modal */}
            {
                showBalanceModal && (
                    <BalanceModal
                        type={showBalanceModal}
                        onClose={() => setShowBalanceModal(false)}
                        onSubmit={handleAddTransaction}
                    />
                )
            }

            {/* Day Details Modal */}
            {
                showDayModal && selectedDate && (
                    <DayDetailsModal
                        date={selectedDate}
                        trades={getTradesForDate(selectedDate)}
                        onClose={() => {
                            setShowDayModal(false)
                            setSelectedDate(null)
                        }}
                        onTradeClick={setSelectedTrade}
                    />
                )
            }

            {/* Trade Details Modal */}
            {
                selectedTrade && (
                    <TradeDetailsModal
                        trade={selectedTrade}
                        onClose={() => setSelectedTrade(null)}
                        onDelete={handleDeleteTrade}
                    />
                )
            }

            {/* Toasts */}
            <div className="toast-container">
                {toasts.map(toast => (
                    <Toast
                        key={toast.id}
                        message={toast.message}
                        type={toast.type}
                        onClose={() => removeToast(toast.id)}
                    />
                ))}
            </div>

            {/* Risk Calculator Modal */}
            {
                showRiskModal && (
                    <RiskCalculator
                        onClose={() => setShowRiskModal(false)}
                        accountBalance={accountBalance}
                    />
                )
            }

            {/* Discipline Modal */}
            {
                showDisciplineModal && (
                    <DisciplineModal
                        onClose={() => setShowDisciplineModal(false)}
                        onSubmit={async (data) => {
                            // Update the last trade with discipline data
                            const tradeId = lastSavedTradeId
                            if (!tradeId) return

                            const trade = trades.find(t => t.id === tradeId)
                            if (!trade) return

                            const updatedNotes = `${trade.notes || ''}\n\n[Auto-Reflection]\nPlan Followed: ${data.followedPlan ? 'Yes' : 'No'}\nDiscipline Rating: ${data.rating}/5\nComments: ${data.comments}`.trim()

                            // Optimistic update
                            const updatedTrade = { ...trade, notes: updatedNotes }
                            setTrades(prev => prev.map(t => t.id === tradeId ? updatedTrade : t))

                            // Save to Supabase
                            try {
                                const { error } = await supabase
                                    .from('trades')
                                    .update({ notes: updatedNotes })
                                    .eq('id', tradeId)

                                if (error) throw error
                                showToast('Reflexión guardada', 'success')
                            } catch (err) {
                                console.error('Error updating trade discipline:', err)
                                // Local update already happened via optimistic update
                            }

                            setShowDisciplineModal(false)
                            setLastSavedTradeId(null)
                        }}
                    />
                )
            }
        </div>
    )
}

// Trade Item Component
function TradeItem({ trade, index, onClick }) {
    const result = calculateResult(trade.pnl)
    const pnl = parseFloat(trade.pnl) || 0

    return (
        <div className="trade-item" onClick={onClick}>
            <div className={`trade-indicator ${result.toLowerCase()}`}>
                {index + 1}
            </div>
            <div className="trade-info">
                <strong>
                    {trade.direction === 'Long' ? <ArrowUpRight size={16} /> : <ArrowDownRight size={16} />}
                    {trade.direction} · {trade.instrument}
                </strong>
                <small>
                    {trade.contracts} contrato{trade.contracts > 1 ? 's' : ''}
                    {trade.reason && ` · ${trade.reason.slice(0, 30)}${trade.reason.length > 30 ? '...' : ''}`}
                </small>
            </div>
            {trade.images?.length > 0 && (
                <div className="trade-images">
                    <Image size={16} style={{ color: 'var(--accent-primary)' }} />
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{trade.images.length}</span>
                </div>
            )}
            <div className={`trade-pnl ${pnl >= 0 ? 'positive' : 'negative'}`}>
                {pnl >= 0 ? '+' : ''}${pnl.toFixed(2)}
            </div>
            <Eye size={16} className="trade-view-icon" />
        </div>
    )
}

// Trade Modal Component (Updated with reason and corrections)
function TradeModal({ onClose, onSubmit, strategies = [] }) {
    const [instrument, setInstrument] = useState('MNQ')
    const [direction, setDirection] = useState('')
    const [pnl, setPnl] = useState('')
    const [contracts, setContracts] = useState(1)
    const [reason, setReason] = useState('')
    const [corrections, setCorrections] = useState('')
    const [confluences, setConfluences] = useState([])
    const [emotions, setEmotions] = useState([])
    const [notes, setNotes] = useState('')
    const [images, setImages] = useState([])
    const [strategyId, setStrategyId] = useState('')

    const toggleItem = (arr, setArr, item) => {
        if (arr.includes(item)) {
            setArr(arr.filter(i => i !== item))
        } else {
            setArr([...arr, item])
        }
    }

    const handleImageUpload = async (e) => {
        const files = Array.from(e.target.files)
        if (images.length + files.length > 5) {
            alert('Máximo 5 imágenes')
            return
        }

        for (const file of files) {
            try {
                // Try to upload to Supabase Storage
                const publicUrl = await storageService.uploadImage(file)
                setImages(prev => [...prev, publicUrl])
            } catch (err) {
                console.error('Error uploading to Supabase Storage:', err)
                // Fallback to base64 if Supabase Storage fails
                compressAndAddImage(file)
            }
        }
    }

    const compressAndAddImage = (file) => {
        const reader = new FileReader()
        reader.onload = (event) => {
            const img = document.createElement('img')
            img.onload = () => {
                const canvas = document.createElement('canvas')
                const maxSize = 600
                let { width, height } = img

                if (width > height) {
                    if (width > maxSize) {
                        height = (height * maxSize) / width
                        width = maxSize
                    }
                } else {
                    if (height > maxSize) {
                        width = (width * maxSize) / height
                        height = maxSize
                    }
                }

                canvas.width = width
                canvas.height = height
                const ctx = canvas.getContext('2d')
                ctx.drawImage(img, 0, 0, width, height)
                const compressed = canvas.toDataURL('image/jpeg', 0.7)
                setImages(prev => [...prev, compressed])
            }
            img.src = event.target.result
        }
        reader.readAsDataURL(file)
    }

    const removeImage = (index) => {
        setImages(prev => prev.filter((_, i) => i !== index))
    }

    const handleSubmit = (e) => {
        e.preventDefault()
        if (!direction || !pnl) return

        onSubmit({
            instrument,
            direction,
            pnl: parseFloat(pnl) || 0,
            contracts,
            reason,
            corrections,
            confluences,
            emotions,
            notes,
            images,
            strategy_id: strategyId || null
        })
    }

    // Auto-calculated result preview
    const previewResult = pnl ? calculateResult(pnl) : null

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal modal-lg" onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <h3>Registrar Trade</h3>
                    <button className="modal-close" onClick={onClose}><X size={18} /></button>
                </div>
                <form className="modal-body" onSubmit={handleSubmit}>
                    {/* Instrument */}
                    <div className="form-group">
                        <label>Instrumento</label>
                        <div className="toggle-group">
                            {['MNQ', 'MES'].map(inst => (
                                <button
                                    key={inst}
                                    type="button"
                                    className={`toggle-btn ${instrument === inst ? 'active' : ''}`}
                                    onClick={() => setInstrument(inst)}
                                >
                                    {inst}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Direction */}
                    <div className="form-group">
                        <label>Dirección</label>
                        <div className="toggle-group">
                            <button
                                type="button"
                                className={`toggle-btn long ${direction === 'Long' ? 'active' : ''}`}
                                onClick={() => setDirection('Long')}
                            >
                                <ArrowUpRight size={24} />
                                Long
                            </button>
                            <button
                                type="button"
                                className={`toggle-btn short ${direction === 'Short' ? 'active' : ''}`}
                                onClick={() => setDirection('Short')}
                            >
                                <ArrowDownRight size={24} />
                                Short
                            </button>
                        </div>
                    </div>

                    {/* PnL and Contracts */}
                    <div className="form-row">
                        <div className="form-group">
                            <label>PnL ($) {previewResult && (
                                <span className={`result-badge ${previewResult.toLowerCase()}`}>
                                    → {previewResult}
                                </span>
                            )}</label>
                            <input
                                type="number"
                                step="0.01"
                                placeholder="0.00"
                                value={pnl}
                                onChange={e => setPnl(e.target.value)}
                                required
                            />
                            <small className="form-hint">
                                Win: &gt; $50 · Breakeven: -$50 a $50 · Loss: &lt; -$50
                            </small>
                        </div>
                        <div className="form-group">
                            <label>Contratos</label>
                            <input
                                type="number"
                                min="1"
                                value={contracts}
                                onChange={e => setContracts(parseInt(e.target.value) || 1)}
                            />
                        </div>
                    </div>

                    {/* Reason for Trade */}
                    <div className="form-group">
                        <label>¿Por qué tomé este trade?</label>
                        <textarea
                            placeholder="Describe la razón del trade: setup visto, confluencias, condiciones del mercado..."
                            value={reason}
                            onChange={e => setReason(e.target.value)}
                            rows={3}
                        />
                    </div>

                    {/* Corrections / Improvements */}
                    <div className="form-group">
                        <label>Correcciones / ¿Qué mejoraría?</label>
                        <textarea
                            placeholder="Qué harías diferente, errores cometidos, lecciones aprendidas..."
                            value={corrections}
                            onChange={e => setCorrections(e.target.value)}
                            rows={3}
                        />
                    </div>

                    {/* Strategy Selector (Playbook) */}
                    <div className="form-group">
                        <label>Estrategia (Playbook)</label>
                        <select
                            value={strategyId}
                            onChange={e => setStrategyId(e.target.value)}
                            style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-md)', background: 'var(--bg-card)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}
                        >
                            <option value="">-- Seleccionar Estrategia --</option>
                            {strategies.map(s => (
                                <option key={s.id} value={s.id}>{s.name}</option>
                            ))}
                        </select>
                        {strategies.length === 0 && (
                            <small className="form-hint" style={{ marginTop: '0.25rem' }}>
                                Ve a Configuración para agregar tus estrategias.
                            </small>
                        )}
                    </div>

                    {/* Confluences */}
                    <div className="form-group">
                        <label>Confluencias Usadas</label>
                        <div className="chips-group">
                            {['Liquidity Sweep', 'CISD', 'IFVG', 'Reacciona 5M', 'Reacciona 15M'].map(conf => (
                                <button
                                    key={conf}
                                    type="button"
                                    className={`chip ${confluences.includes(conf) ? 'active' : ''}`}
                                    onClick={() => toggleItem(confluences, setConfluences, conf)}
                                >
                                    {conf}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Emotions */}
                    <div className="form-group">
                        <label>Estado Emocional</label>
                        <div className="chips-group">
                            {['FOMO', 'Miedo', 'Ansiedad', 'Calma', 'Disciplina', 'Confianza', 'Frustración'].map(emo => (
                                <button
                                    key={emo}
                                    type="button"
                                    className={`chip ${emotions.includes(emo) ? 'active' : ''}`}
                                    onClick={() => toggleItem(emotions, setEmotions, emo)}
                                >
                                    {emo}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Image Upload */}
                    <div className="form-group">
                        <label>Screenshots del Trade</label>
                        <label className="image-uploader">
                            <input
                                type="file"
                                accept="image/*"
                                multiple
                                onChange={handleImageUpload}
                                style={{ display: 'none' }}
                            />
                            <div className="image-uploader-icon">
                                <Image size={32} />
                            </div>
                            <p>Arrastra o <span>selecciona fotos</span></p>
                            <small style={{ color: 'var(--text-muted)' }}>Máximo 5 imágenes</small>
                        </label>
                        {images.length > 0 && (
                            <div className="image-previews">
                                {images.map((img, i) => (
                                    <div key={i} className="image-preview">
                                        <img src={img} alt="" />
                                        <button
                                            type="button"
                                            className="image-preview-remove"
                                            onClick={() => removeImage(i)}
                                        >
                                            ×
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Additional Notes */}
                    <div className="form-group">
                        <label>Notas Adicionales (opcional)</label>
                        <textarea
                            placeholder="Otras observaciones..."
                            value={notes}
                            onChange={e => setNotes(e.target.value)}
                            rows={2}
                        />
                    </div>

                    <button type="submit" className="btn-primary" style={{ width: '100%' }}>
                        Guardar Trade
                    </button>
                </form>
            </div>
        </div>
    )
}

// Balance Modal (Deposit/Withdraw)
function BalanceModal({ type, onClose, onSubmit }) {
    const [amount, setAmount] = useState('')
    const [description, setDescription] = useState('')

    const handleSubmit = (e) => {
        e.preventDefault()
        if (!amount || parseFloat(amount) <= 0) return
        onSubmit(type, parseFloat(amount), description)
    }

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal modal-sm" onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <h3>{type === 'deposit' ? '💰 Depositar Fondos' : '💸 Retirar Fondos'}</h3>
                    <button className="modal-close" onClick={onClose}><X size={18} /></button>
                </div>
                <form onSubmit={handleSubmit}>
                    <div className="modal-body">
                        <div className="form-group">
                            <label>Monto ($)</label>
                            <input
                                type="number"
                                step="0.01"
                                min="0"
                                placeholder="0.00"
                                value={amount}
                                onChange={e => setAmount(e.target.value)}
                                autoFocus
                                required
                            />
                        </div>
                        <div className="form-group">
                            <label>Descripción (opcional)</label>
                            <input
                                type="text"
                                placeholder={type === 'deposit' ? 'Ej: Depósito inicial' : 'Ej: Retiro de ganancias'}
                                value={description}
                                onChange={e => setDescription(e.target.value)}
                            />
                        </div>
                    </div>
                    <div className="modal-footer">
                        <button type="button" className="btn-secondary" onClick={onClose}>
                            Cancelar
                        </button>
                        <button
                            type="submit"
                            className={`btn-primary ${type === 'withdrawal' ? 'withdraw' : ''}`}
                        >
                            {type === 'deposit' ? 'Depositar' : 'Retirar'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    )
}

// Day Details Modal
function DayDetailsModal({ date, trades, onClose, onTradeClick }) {
    const dateObj = new Date(date + 'T12:00:00')
    const dayPnl = trades.reduce((sum, t) => sum + (parseFloat(t.pnl) || 0), 0)

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal modal-lg" onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <div>
                        <h3>{new Intl.DateTimeFormat('es', {
                            weekday: 'long',
                            day: 'numeric',
                            month: 'long'
                        }).format(dateObj)}</h3>
                        <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                            {trades.length} trade{trades.length !== 1 ? 's' : ''} ·
                            <span className={dayPnl >= 0 ? 'positive' : 'negative'} style={{ marginLeft: '0.5rem' }}>
                                {dayPnl >= 0 ? '+' : ''}${dayPnl.toFixed(2)}
                            </span>
                        </p>
                    </div>
                    <button className="modal-close" onClick={onClose}><X size={18} /></button>
                </div>
                <div className="modal-body">
                    {trades.length > 0 ? (
                        <div className="trades-list">
                            {trades.map((trade, i) => (
                                <TradeItem
                                    key={trade.id}
                                    trade={trade}
                                    index={i}
                                    onClick={() => onTradeClick(trade)}
                                />
                            ))}
                        </div>
                    ) : (
                        <div className="empty-state">
                            <p>No hay trades registrados este día</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}

// Trade Details Modal (Full view)
function TradeDetailsModal({ trade, onClose, onDelete }) {
    const result = calculateResult(trade.pnl)
    const pnl = parseFloat(trade.pnl) || 0

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal modal-lg" onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                        <div className={`trade-indicator-large ${result.toLowerCase()}`}>
                            {trade.direction === 'Long' ? <ArrowUpRight size={24} /> : <ArrowDownRight size={24} />}
                        </div>
                        <div>
                            <h3>{trade.direction} · {trade.instrument}</h3>
                            <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>
                                {new Date(trade.createdAt).toLocaleString('es')}
                            </p>
                        </div>
                    </div>
                    <button className="modal-close" onClick={onClose}><X size={18} /></button>
                </div>
                <div className="modal-body">
                    {/* PnL and Result */}
                    <div className="detail-row highlight">
                        <div className="detail-item">
                            <span className="detail-label">PnL</span>
                            <span className={`detail-value ${pnl >= 0 ? 'win' : 'loss'}`}>
                                {pnl >= 0 ? '+' : ''}${pnl.toFixed(2)}
                            </span>
                        </div>
                        <div className="detail-item">
                            <span className="detail-label">Resultado</span>
                            <span className={`result-pill ${result.toLowerCase()}`}>{result}</span>
                        </div>
                        <div className="detail-item">
                            <span className="detail-label">Contratos</span>
                            <span className="detail-value">{trade.contracts}</span>
                        </div>
                    </div>

                    {/* Reason */}
                    {trade.reason && (
                        <div className="detail-section">
                            <h4>¿Por qué tomé este trade?</h4>
                            <p>{trade.reason}</p>
                        </div>
                    )}

                    {/* Corrections */}
                    {trade.corrections && (
                        <div className="detail-section">
                            <h4>Correcciones / Mejoras</h4>
                            <p>{trade.corrections}</p>
                        </div>
                    )}

                    {/* Confluences */}
                    {trade.confluences?.length > 0 && (
                        <div className="detail-section">
                            <h4>Confluencias</h4>
                            <div className="chips-group">
                                {trade.confluences.map(c => (
                                    <span key={c} className="chip active">{c}</span>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Emotions */}
                    {trade.emotions?.length > 0 && (
                        <div className="detail-section">
                            <h4>Estado Emocional</h4>
                            <div className="chips-group">
                                {trade.emotions.map(e => (
                                    <span key={e} className="chip active">{e}</span>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Images */}
                    {trade.images?.length > 0 && (
                        <div className="detail-section">
                            <h4>Screenshots</h4>
                            <div className="image-gallery">
                                {trade.images.map((img, i) => (
                                    <a key={i} href={img} target="_blank" rel="noopener noreferrer" className="gallery-item">
                                        <img src={img} alt={`Screenshot ${i + 1}`} />
                                    </a>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Notes */}
                    {trade.notes && (
                        <div className="detail-section">
                            <h4>Notas Adicionales</h4>
                            <p>{trade.notes}</p>
                        </div>
                    )}

                    {/* Delete button */}
                    <button
                        className="btn-danger"
                        onClick={() => {
                            if (confirm('¿Eliminar este trade?')) {
                                onDelete(trade.id)
                            }
                        }}
                        style={{ width: '100%', marginTop: '1.5rem' }}
                    >
                        <Trash2 size={16} /> Eliminar Trade
                    </button>
                </div>
            </div>
        </div>
    )
}

// Dashboard Calendar Component (TradePath Style)
function DashboardCalendar({ currentMonth, trades, onNavigate, onDayClick }) {
    const year = currentMonth.getFullYear()
    const month = currentMonth.getMonth()
    const firstDay = new Date(year, month, 1).getDay()
    const totalDays = new Date(year, month + 1, 0).getDate()
    const today = new Date()

    const days = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']
    // Adjust first day for Monday start
    const adjustedFirstDay = firstDay === 0 ? 6 : firstDay - 1
    const emptyCells = Array(adjustedFirstDay).fill(null)
    const dayCells = Array.from({ length: totalDays }, (_, i) => i + 1)

    const getDayData = (dateStr) => {
        const dayTrades = trades.filter(t => t.date === dateStr)
        if (dayTrades.length === 0) return { result: null, pnl: 0, count: 0 }

        const dayPnl = dayTrades.reduce((sum, t) => sum + (parseFloat(t.pnl) || 0), 0)
        return {
            result: calculateResult(dayPnl),
            pnl: dayPnl,
            count: dayTrades.length
        }
    }

    const monthName = new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric' }).format(currentMonth)

    return (
        <div className="dashboard-calendar">
            <div className="calendar-header-tp">
                <h2>{monthName}</h2>
                <div className="calendar-nav-tp">
                    <button onClick={() => onNavigate(-1)}><ChevronLeft size={18} /></button>
                    <button onClick={() => onNavigate(1)}><ChevronRight size={18} /></button>
                </div>
            </div>
            <div className="calendar-grid-tp">
                {days.map((d, i) => (
                    <div key={i} className="calendar-header-cell">{d}</div>
                ))}
                {emptyCells.map((_, i) => (
                    <div key={`empty-${i}`} className="calendar-cell empty"></div>
                ))}
                {dayCells.map(day => {
                    const date = new Date(year, month, day)
                    const dateStr = date.toISOString().split('T')[0]
                    const isToday = date.toDateString() === today.toDateString()
                    const dayData = getDayData(dateStr)
                    const isWeekend = date.getDay() === 0 || date.getDay() === 6

                    let cellClass = 'calendar-cell'
                    if (isToday) cellClass += ' today'
                    if (isWeekend && dayData.count === 0) cellClass += ' weekend'
                    if (dayData.result === 'Win') cellClass += ' profit'
                    else if (dayData.result === 'Loss') cellClass += ' loss'
                    else if (dayData.result === 'BE') cellClass += ' breakeven'

                    return (
                        <div
                            key={day}
                            className={cellClass}
                            onClick={() => onDayClick(dateStr)}
                        >
                            <span className="cell-day">{day}</span>
                            {dayData.count > 0 && (
                                <span className="cell-pnl">
                                    {dayData.pnl >= 0 ? '+' : ''}${dayData.pnl.toFixed(0)}
                                </span>
                            )}
                            {dayData.count === 0 && !isWeekend && isBeforeToday(date, today) && (
                                <span className="cell-no-trade">No Trade</span>
                            )}
                        </div>
                    )
                })}
            </div>
        </div>
    )
}


// Stats View
function StatsView({ trades, transactions = [], strategies = [] }) {
    const [selectedMonth, setSelectedMonth] = useState(() => {
        const now = new Date()
        return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
    })

    // --- Equity Curve Calculation ---
    const calculateEquityCurve = () => {
        // 1. Combine trades and transactions
        const history = []

        // Add transactions (Deposits/Withdrawals)
        transactions.forEach(tx => {
            history.push({
                date: new Date(tx.created_at),
                amount: tx.type === 'withdrawal' ? -parseFloat(tx.amount) : parseFloat(tx.amount),
                type: 'transaction'
            })
        })

        // Add trades PnL
        trades.forEach(t => {
            if (t.date) {
                // Use date + a fixed time to not mess up sorting too much
                const tradeDate = new Date(t.date)
                tradeDate.setHours(18, 0, 0) // End of day
                history.push({
                    date: tradeDate,
                    amount: parseFloat(t.pnl) || 0,
                    type: 'trade'
                })
            }
        })

        // 2. Sort by date
        history.sort((a, b) => a.date - b.date)

        // 3. Calculate cumulative balance
        let runningBalance = 0
        const equityData = history.map(item => {
            runningBalance += item.amount
            return {
                date: item.date.toLocaleDateString(),
                balance: runningBalance,
                rawDate: item.date
            }
        })

        // Filter to not show too much history if empty (optional, keeping all for now)
        return equityData
    }

    const equityData = calculateEquityCurve()

    // --- End Equity Curve ---

    // Get unique months from trades
    const getAvailableMonths = () => {
        const months = new Set()
        trades.forEach(t => {
            if (t.date) {
                const monthKey = t.date.substring(0, 7) // YYYY-MM
                months.add(monthKey)
            }
        })
        // Add current month if not present
        const now = new Date()
        months.add(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`)
        return Array.from(months).sort().reverse()
    }

    const availableMonths = getAvailableMonths()

    // Filter trades by selected month
    const monthTrades = trades.filter(t => t.date?.startsWith(selectedMonth))

    // Monthly stats calculations
    const monthlyWins = monthTrades.filter(t => calculateResult(t.pnl) === 'Win')
    const monthlyLosses = monthTrades.filter(t => calculateResult(t.pnl) === 'Loss')
    const monthlyBE = monthTrades.filter(t => calculateResult(t.pnl) === 'BE')

    const monthlyWinRate = monthTrades.length > 0
        ? Math.round((monthlyWins.length / monthTrades.length) * 100)
        : null

    const monthlyTotalPnl = monthTrades.reduce((sum, t) => sum + (parseFloat(t.pnl) || 0), 0)

    // Best trade of the month (highest PnL)
    const bestTrade = monthTrades.length > 0
        ? monthTrades.reduce((best, t) => {
            const pnl = parseFloat(t.pnl) || 0
            return pnl > (parseFloat(best?.pnl) || -Infinity) ? t : best
        }, null)
        : null

    // Worst trade of the month (lowest PnL)
    const worstTrade = monthTrades.length > 0
        ? monthTrades.reduce((worst, t) => {
            const pnl = parseFloat(t.pnl) || 0
            return pnl < (parseFloat(worst?.pnl) || Infinity) ? t : worst
        }, null)
        : null

    // Average win and average loss
    const avgWin = monthlyWins.length > 0
        ? monthlyWins.reduce((sum, t) => sum + (parseFloat(t.pnl) || 0), 0) / monthlyWins.length
        : 0

    const avgLoss = monthlyLosses.length > 0
        ? monthlyLosses.reduce((sum, t) => sum + (parseFloat(t.pnl) || 0), 0) / monthlyLosses.length
        : 0

    // Profit Factor
    const totalWins = monthlyWins.reduce((sum, t) => sum + (parseFloat(t.pnl) || 0), 0)
    const totalLosses = Math.abs(monthlyLosses.reduce((sum, t) => sum + (parseFloat(t.pnl) || 0), 0))
    const profitFactor = totalLosses > 0 ? (totalWins / totalLosses).toFixed(2) : '∞'

    // Format month for display
    const formatMonth = (monthKey) => {
        const [year, month] = monthKey.split('-')
        const date = new Date(year, month - 1)
        return new Intl.DateTimeFormat('es', { month: 'long', year: 'numeric' }).format(date)
    }

    // By Instrument (all time)
    const byInstrument = {}
    trades.forEach(t => {
        if (!byInstrument[t.instrument]) byInstrument[t.instrument] = { wins: 0, total: 0, pnl: 0 }
        byInstrument[t.instrument].total++
        byInstrument[t.instrument].pnl += parseFloat(t.pnl) || 0
        if (calculateResult(t.pnl) === 'Win') byInstrument[t.instrument].wins++
    })

    // By Direction (all time)
    const byDirection = { Long: { wins: 0, total: 0, pnl: 0 }, Short: { wins: 0, total: 0, pnl: 0 } }
    trades.forEach(t => {
        if (byDirection[t.direction]) {
            byDirection[t.direction].total++
            byDirection[t.direction].pnl += parseFloat(t.pnl) || 0
            if (calculateResult(t.pnl) === 'Win') byDirection[t.direction].wins++
        }
    })

    // By Confluence
    const byConf = {}
    trades.forEach(t => {
        t.confluences?.forEach(c => {
            if (!byConf[c]) byConf[c] = { wins: 0, total: 0 }
            byConf[c].total++
            if (calculateResult(t.pnl) === 'Win') byConf[c].wins++
        })
    })

    const sortedConf = Object.entries(byConf)
        .sort((a, b) => (b[1].wins / b[1].total) - (a[1].wins / a[1].total))
        .slice(0, 6)

    // Day of Week Analysis
    const byDay = { 0: { name: 'Dom', wins: 0, total: 0 }, 1: { name: 'Lun', wins: 0, total: 0 }, 2: { name: 'Mar', wins: 0, total: 0 }, 3: { name: 'Mié', wins: 0, total: 0 }, 4: { name: 'Jue', wins: 0, total: 0 }, 5: { name: 'Vie', wins: 0, total: 0 }, 6: { name: 'Sáb', wins: 0, total: 0 } }

    trades.forEach(t => {
        if (!t.date) return
        // Create date object (append T12:00:00 to avoid timezone shifts affecting day)
        const date = new Date(t.date + 'T12:00:00')
        const day = date.getDay()

        byDay[day].total++
        if (calculateResult(t.pnl) === 'Win') byDay[day].wins++
    })

    const dayStats = Object.values(byDay).filter(d => d.total > 0)

    // Strategy Performance Analysis
    const byStrategy = {}
    strategies.forEach(s => {
        byStrategy[s.id] = { name: s.name, wins: 0, total: 0, pnl: 0 }
    })
    // Also handle 'No Strategy'
    byStrategy['none'] = { name: 'Sin Estrategia', wins: 0, total: 0, pnl: 0 }

    trades.forEach(t => {
        const stratId = t.strategy_id || 'none'
        // If strategy was deleted, it might map to undefined if we rely only on strategy list
        // So fallback to 'Unknown' or just skip name lookup if not in list (but we initialized list above)
        // Better: Initialize on the fly
        if (!byStrategy[stratId]) {
            // Try to find name if it's not in the initial list (maybe it was just computed?)
            // actually let's just use what we have or default
            byStrategy[stratId] = { name: 'Desconocida / Borrada', wins: 0, total: 0, pnl: 0 }
        }

        byStrategy[stratId].total++
        byStrategy[stratId].pnl += parseFloat(t.pnl) || 0
        if (calculateResult(t.pnl) === 'Win') byStrategy[stratId].wins++
    })

    const strategyStats = Object.values(byStrategy).filter(s => s.total > 0).sort((a, b) => b.pnl - a.pnl)


    return (
        <div className="stats-view">
            {/* Monthly Stats Section */}
            <div className="monthly-stats-section">
                <div className="content-card monthly-header-card">
                    <div className="monthly-header">
                        <h2>📊 Estadísticas Mensuales</h2>
                        <select
                            className="month-selector"
                            value={selectedMonth}
                            onChange={e => setSelectedMonth(e.target.value)}
                        >
                            {availableMonths.map(month => (
                                <option key={month} value={month}>
                                    {formatMonth(month)}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                {/* Monthly Stats Grid */}
                <div className="monthly-stats-grid">
                    {/* Win Rate Card */}
                    <div className="monthly-stat-card winrate">
                        <div className="monthly-stat-icon">🎯</div>
                        <div className="monthly-stat-value">
                            {monthlyWinRate !== null ? `${monthlyWinRate}%` : '--'}
                        </div>
                        <div className="monthly-stat-label">Win Rate</div>
                        <div className="monthly-stat-detail">
                            {monthlyWins.length}W / {monthlyLosses.length}L / {monthlyBE.length}BE
                        </div>
                    </div>

                    {/* Total PnL Card */}
                    <div className={`monthly-stat-card pnl ${monthlyTotalPnl >= 0 ? 'positive' : 'negative'}`}>
                        <div className="monthly-stat-icon">💰</div>
                        <div className="monthly-stat-value">
                            {monthlyTotalPnl >= 0 ? '+' : ''}${monthlyTotalPnl.toFixed(2)}
                        </div>
                        <div className="monthly-stat-label">PnL del Mes</div>
                        <div className="monthly-stat-detail">
                            {monthTrades.length} trades
                        </div>
                    </div>

                    {/* Best Trade Card */}
                    <div className="monthly-stat-card best">
                        <div className="monthly-stat-icon">🏆</div>
                        <div className="monthly-stat-value positive">
                            {bestTrade ? `+$${parseFloat(bestTrade.pnl).toFixed(2)}` : '--'}
                        </div>
                        <div className="monthly-stat-label">Mejor Trade</div>
                        <div className="monthly-stat-detail">
                            {bestTrade ? `${bestTrade.direction} ${bestTrade.instrument}` : 'Sin trades'}
                        </div>
                    </div>

                    {/* Worst Trade Card */}
                    <div className="monthly-stat-card worst">
                        <div className="monthly-stat-icon">📉</div>
                        <div className="monthly-stat-value negative">
                            {worstTrade ? `$${parseFloat(worstTrade.pnl).toFixed(2)}` : '--'}
                        </div>
                        <div className="monthly-stat-label">Peor Trade</div>
                        <div className="monthly-stat-detail">
                            {worstTrade ? `${worstTrade.direction} ${worstTrade.instrument}` : 'Sin trades'}
                        </div>
                    </div>

                    {/* Average Win Card */}
                    <div className="monthly-stat-card avg-win">
                        <div className="monthly-stat-icon">📈</div>
                        <div className="monthly-stat-value positive">
                            {avgWin > 0 ? `+$${avgWin.toFixed(2)}` : '--'}
                        </div>
                        <div className="monthly-stat-label">Promedio Win</div>
                        <div className="monthly-stat-detail">
                            {monthlyWins.length} trades ganadores
                        </div>
                    </div>

                    {/* Average Loss Card */}
                    <div className="monthly-stat-card avg-loss">
                        <div className="monthly-stat-icon">📉</div>
                        <div className="monthly-stat-value negative">
                            {avgLoss < 0 ? `$${avgLoss.toFixed(2)}` : '--'}
                        </div>
                        <div className="monthly-stat-label">Promedio Loss</div>
                        <div className="monthly-stat-detail">
                            {monthlyLosses.length} trades perdedores
                        </div>
                    </div>
                </div>

                {/* Profit Factor */}
                <div className="content-card profit-factor-card">
                    <div className="profit-factor-content">
                        <span className="profit-factor-label">Profit Factor</span>
                        <span className={`profit-factor-value ${parseFloat(profitFactor) >= 1 ? 'positive' : 'negative'}`}>
                            {profitFactor}
                        </span>
                    </div>
                    <div className="profit-factor-bar">
                        <div
                            className="profit-factor-fill"
                            style={{
                                width: `${Math.min(parseFloat(profitFactor) * 25, 100)}%`,
                                background: parseFloat(profitFactor) >= 1 ? 'var(--gradient-win)' : 'var(--gradient-loss)'
                            }}
                        />
                    </div>
                </div>
            </div>

            {/* All Time Stats */}
            <div className="stats-container">
                <div className="content-card">
                    <h3 style={{ marginBottom: '1rem' }}>Por Instrumento</h3>
                    {Object.entries(byInstrument).map(([inst, data]) => (
                        <div key={inst} className="stats-item">
                            <span>{inst}</span>
                            <span>
                                {Math.round((data.wins / data.total) * 100)}% WR ·
                                <span className={data.pnl >= 0 ? 'positive' : 'negative'} style={{ marginLeft: '0.5rem' }}>
                                    {data.pnl >= 0 ? '+' : ''}${data.pnl.toFixed(0)}
                                </span>
                            </span>
                        </div>
                    ))}
                    {Object.keys(byInstrument).length === 0 && (
                        <p style={{ color: 'var(--text-muted)' }}>Sin datos</p>
                    )}
                </div>

                <div className="content-card">
                    <h3 style={{ marginBottom: '1rem' }}>Por Dirección</h3>
                    {Object.entries(byDirection).filter(([_, d]) => d.total > 0).map(([dir, data]) => (
                        <div key={dir} className="stats-item">
                            <span>{dir === 'Long' ? '📈' : '📉'} {dir}</span>
                            <span>
                                {Math.round((data.wins / data.total) * 100)}% WR ·
                                <span className={data.pnl >= 0 ? 'positive' : 'negative'} style={{ marginLeft: '0.5rem' }}>
                                    {data.pnl >= 0 ? '+' : ''}${data.pnl.toFixed(0)}
                                </span>
                            </span>
                        </div>
                    ))}
                    {Object.values(byDirection).every(d => d.total === 0) && (
                        <p style={{ color: 'var(--text-muted)' }}>Sin datos</p>
                    )}
                </div>

                <div className="content-card">
                    <h3 style={{ marginBottom: '1rem' }}>Rendimiento por Día</h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                        {dayStats.map(day => (
                            <div key={day.name} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                                <span>{day.name}</span>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flex: 1, marginLeft: '1rem' }}>
                                    <div style={{
                                        height: '6px',
                                        borderRadius: '3px',
                                        width: '100%',
                                        background: 'var(--bg-secondary)',
                                        overflow: 'hidden'
                                    }}>
                                        <div style={{
                                            height: '100%',
                                            width: `${(day.wins / day.total) * 100}%`,
                                            background: 'var(--accent-primary)'
                                        }} />
                                    </div>
                                    <span style={{ minWidth: '30px', textAlign: 'right' }}>{Math.round((day.wins / day.total) * 100)}%</span>
                                </div>
                            </div>
                        ))}
                        {dayStats.length === 0 && (
                            <p style={{ color: 'var(--text-muted)' }}>Sin datos recientes</p>
                        )}
                    </div>
                </div>

                <div className="content-card">
                    <h3 style={{ marginBottom: '1rem' }}>Rendimiento por Estrategia (Playbook)</h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                        {strategyStats.map(s => (
                            <div key={s.name} className="stats-item">
                                <span>{s.name}</span>
                                <span>
                                    {Math.round((s.wins / s.total) * 100)}% ({s.total}) ·
                                    <span className={s.pnl >= 0 ? 'positive' : 'negative'} style={{ marginLeft: '0.4rem' }}>
                                        {s.pnl >= 0 ? '+' : ''}${s.pnl.toFixed(0)}
                                    </span>
                                </span>
                            </div>
                        ))}
                        {strategyStats.length === 0 && (
                            <p style={{ color: 'var(--text-muted)' }}>Sin datos</p>
                        )}
                    </div>
                </div>

                <div className="content-card">
                    <h3 style={{ marginBottom: '1rem' }}>Mejores Confluencias</h3>
                    {sortedConf.map(([conf, data]) => (
                        <div key={conf} className="stats-item">
                            <span>{conf}</span>
                            <span>{Math.round((data.wins / data.total) * 100)}% ({data.total} trades)</span>
                        </div>
                    ))}
                    {sortedConf.length === 0 && (
                        <p style={{ color: 'var(--text-muted)' }}>Sin datos</p>
                    )}
                </div>

                <div className="content-card">
                    <h3 style={{ marginBottom: '1rem' }}>Resumen General</h3>
                    <div className="stats-item">
                        <span>Total trades</span>
                        <span>{trades.length}</span>
                    </div>
                    <div className="stats-item">
                        <span>PnL Total</span>
                        <span className={trades.reduce((sum, t) => sum + (parseFloat(t.pnl) || 0), 0) >= 0 ? 'positive' : 'negative'}>
                            {trades.reduce((sum, t) => sum + (parseFloat(t.pnl) || 0), 0) >= 0 ? '+' : ''}
                            ${trades.reduce((sum, t) => sum + (parseFloat(t.pnl) || 0), 0).toFixed(2)}
                        </span>
                    </div>
                    <div className="stats-item">
                        <span>PnL Promedio</span>
                        <span className={(trades.reduce((sum, t) => sum + (parseFloat(t.pnl) || 0), 0) / (trades.length || 1)) >= 0 ? 'positive' : 'negative'}>
                            {(trades.reduce((sum, t) => sum + (parseFloat(t.pnl) || 0), 0) / (trades.length || 1)) >= 0 ? '+' : ''}
                            ${(trades.reduce((sum, t) => sum + (parseFloat(t.pnl) || 0), 0) / (trades.length || 1)).toFixed(2)}
                        </span>
                    </div>
                </div>
            </div>
        </div>
    )
}

// Rules View (Refactored for DB Objects)
function RulesView({ rules, setRules, showToast }) {
    // Local state for editing to avoid constant re-renders/DB calls on every keystroke
    const [localRules, setLocalRules] = useState(rules)
    const [isSaving, setIsSaving] = useState(false)

    useEffect(() => {
        setLocalRules(rules)
    }, [rules])

    const addRule = () => {
        // Add a temporary local rule
        setLocalRules([...localRules, { id: `temp-${Date.now()}`, content: '', isNew: true }])
    }

    const updateRule = (index, value) => {
        const newRules = [...localRules]
        newRules[index] = { ...newRules[index], content: value, isModified: true }
        setLocalRules(newRules)
    }

    const removeRule = async (index) => {
        const rule = localRules[index]
        if (rule.id && !rule.id.toString().startsWith('temp')) {
            // Delete from DB if it exists
            try {
                await rulesService.delete(rule.id)
                showToast('Regla eliminada', 'success')
            } catch (err) {
                console.error('Error deleting rule:', err)
                showToast('Error al eliminar regla', 'error')
            }
        }

        const newRules = localRules.filter((_, i) => i !== index)
        setLocalRules(newRules)
        setRules(newRules)
    }

    const saveRules = async () => {
        setIsSaving(true)
        const updatedRules = [...localRules]
        let changesCount = 0

        for (let i = 0; i < updatedRules.length; i++) {
            const rule = updatedRules[i]
            if (!rule.content || !rule.content.trim()) continue

            if (rule.isNew) {
                try {
                    const savedRule = await rulesService.create({ content: rule.content, user_id: session.user.id })
                    updatedRules[i] = savedRule
                    changesCount++
                } catch (err) {
                    console.error('Error creating rule:', err)
                }
            }
            // TODO: Implement Update in Service if needed, currently we assume only Add/Delete for simplicity
            // or we could delete and recreate if modified.
            // For now, let's just handle creation of new ones.
        }

        setRules(updatedRules.filter(r => !r.isNew)) // Update parent state with saved ones
        setIsSaving(false)
        if (changesCount > 0) showToast(`${changesCount} reglas guardadas`, 'success')
        else showToast('Reglas actualizadas', 'success')
    }

    return (
        <div className="content-card">
            <div className="card-header">
                <h2>Mis Reglas de Trading</h2>
                <button className="btn-icon" onClick={addRule}>
                    <Plus size={18} />
                </button>
            </div>

            <p style={{ color: 'var(--text-muted)', marginBottom: '1rem', fontSize: '0.875rem' }}>
                Define las reglas que debes respetar en cada trade.
            </p>

            <div className="rules-list">
                {localRules.map((rule, i) => (
                    <div key={rule.id || i} className="rule-item">
                        <input
                            type="text"
                            value={typeof rule === 'object' ? rule.content : rule} // Handle both legacy string and new object
                            onChange={e => updateRule(i, e.target.value)}
                            placeholder="Escribe una regla..."
                        />
                        <button className="rule-remove" onClick={() => removeRule(i)}>
                            <Trash2 size={16} />
                        </button>
                    </div>
                ))}
            </div>

            <button
                className="btn-primary"
                onClick={saveRules}
                disabled={isSaving}
                style={{ marginTop: '1.5rem' }}
            >
                {isSaving ? 'Guardando...' : 'Guardar Reglas'}
            </button>
        </div>
    )
}






// Zen Mode View
function ZenModeView({ trades, accountBalance, dailyPnl, rules, onOpenTradeModal }) {
    // Get today's trades
    const todayStr = new Date().toISOString().split('T')[0]
    const todayTrades = trades.filter(t => t.date === todayStr)

    return (
        <div className="zen-view" style={{ maxWidth: '800px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
            {/* Focus Banner */}
            <div className="content-card" style={{ textAlign: 'center', padding: '3rem', background: 'linear-gradient(135deg, rgba(var(--accent-rgb), 0.1), rgba(var(--bg-card-rgb), 0.5))', border: '1px solid var(--accent-primary)' }}>
                <h2 style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>FOCUS SESSION</h2>
                <div style={{ fontSize: '3.5rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                    ${dailyPnl >= 0 ? '+' : ''}{dailyPnl.toFixed(2)}
                </div>
                <p style={{ color: dailyPnl >= 0 ? 'var(--win)' : 'var(--loss)', fontSize: '1.25rem', fontWeight: 600 }}>
                    PnL Diario
                </p>
                <div style={{ marginTop: '2rem', fontSize: '1.1rem', color: 'var(--text-secondary)' }}>
                    Balance Actual: <span style={{ fontWeight: 700 }}>${accountBalance.toFixed(2)}</span>
                </div>

                <button
                    className="btn-primary"
                    style={{ marginTop: '2rem', fontSize: '1.1rem', padding: '0.75rem 2rem' }}
                    onClick={onOpenTradeModal}
                >
                    <Plus size={20} /> Registrar Trade
                </button>
            </div>


            <div className="content-card">
                <h3 style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <ScrollText size={20} /> Recordatorio de Reglas
                </h3>
                <ul style={{ listStyle: 'none', padding: 0, display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    {rules.map((rule, i) => (
                        <li key={rule.id || i} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', fontSize: '1.1rem' }}>
                            <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--accent-primary)' }}></div>
                            {typeof rule === 'object' ? rule.content : rule}
                        </li>
                    ))}
                    {rules.length === 0 && <p style={{ color: 'var(--text-muted)' }}>No hay reglas definidas.</p>}
                </ul>
            </div>

            {/* Today's Trades (Simplified) */}
            <div className="content-card">
                <h3>Trades de Hoy ({todayTrades.length})</h3>
                <div className="recent-trades-list" style={{ marginTop: '1rem' }}>
                    {todayTrades.map((trade, i) => (
                        <div key={i} className={`recent-trade-item ${parseFloat(trade.pnl) >= 0 ? 'profit' : 'loss'}`}>
                            <span className="trade-pnl-badge">
                                {parseFloat(trade.pnl) >= 0 ? '+' : ''}${parseFloat(trade.pnl).toFixed(0)}
                            </span>
                            <span className="trade-instrument">{trade.instrument} {trade.direction}</span>
                            <span className="trade-date" style={{ marginLeft: 'auto' }}>
                                {trade.strategy_id ? 'Playbook ✅' : 'Sin estrategia'}
                            </span>
                        </div>
                    ))}
                    {todayTrades.length === 0 && (
                        <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '2rem' }}>
                            Sesión limpia. Espera tu setup. 🧘
                        </p>
                    )}
                </div>
            </div>
        </div>
    )
}



// Discipline Modal
function DisciplineModal({ onClose, onSubmit }) {
    const [rating, setRating] = useState(5)
    const [followedPlan, setFollowedPlan] = useState(true)
    const [comments, setComments] = useState('')

    const handleSubmit = (e) => {
        e.preventDefault()
        onSubmit({ rating, followedPlan, comments })
    }

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal modal-sm" onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <h3>🧠 Auto-Reflexión</h3>
                    <button className="modal-close" onClick={onClose}><X size={18} /></button>
                </div>
                <form onSubmit={handleSubmit}>
                    <div className="modal-body">
                        <div className="form-group">
                            <label>¿Seguiste tu plan de trading?</label>
                            <div className="toggle-group">
                                <button
                                    type="button"
                                    className={`toggle-btn ${followedPlan ? 'active' : ''}`}
                                    onClick={() => setFollowedPlan(true)}
                                    style={{ borderColor: followedPlan ? 'var(--win)' : '' }}
                                >
                                    Sí, totalmente
                                </button>
                                <button
                                    type="button"
                                    className={`toggle-btn ${!followedPlan ? 'active' : ''}`}
                                    onClick={() => setFollowedPlan(false)}
                                    style={{ borderColor: !followedPlan ? 'var(--loss)' : '' }}
                                >
                                    No, rompí reglas
                                </button>
                            </div>
                        </div>

                        <div className="form-group">
                            <label>Calificación de Disciplina (1-5)</label>
                            <div className="rating-input" style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center', margin: '1rem 0' }}>
                                {[1, 2, 3, 4, 5].map(r => (
                                    <button
                                        key={r}
                                        type="button"
                                        onClick={() => setRating(r)}
                                        style={{
                                            width: '40px',
                                            height: '40px',
                                            borderRadius: '50%',
                                            border: '1px solid var(--border)',
                                            background: rating >= r ? 'var(--accent-primary)' : 'transparent',
                                            color: rating >= r ? 'white' : 'var(--text-secondary)',
                                            cursor: 'pointer',
                                            fontSize: '1.2rem',
                                            fontWeight: 'bold'
                                        }}
                                    >
                                        {r}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="form-group">
                            <label>Comentarios adicionales</label>
                            <textarea
                                value={comments}
                                onChange={e => setComments(e.target.value)}
                                placeholder="¿Cómo te sentiste? ¿Qué pasó?"
                                rows={3}
                            />
                        </div>
                    </div>
                    <div className="modal-footer">
                        <button type="submit" className="btn-primary" style={{ width: '100%' }}>
                            Guardar Reflexión
                        </button>
                    </div>
                </form>
            </div>
        </div>
    )
}



// Risk Calculator Modal implementation
function RiskCalculator({ onClose, accountBalance = 0 }) {
    const [balance, setBalance] = useState(accountBalance || 50000)
    const [riskPercentage, setRiskPercentage] = useState(1)
    const [stopLoss, setStopLoss] = useState(10)
    const [instrument, setInstrument] = useState('MNQ')

    // Instrument values (Tick value / Point value)
    const INSTRUMENTS = {
        'MNQ': { pointValue: 2, tickSize: 0.25 },
        'MES': { pointValue: 5, tickSize: 0.25 },
        'NQ': { pointValue: 20, tickSize: 0.25 },
        'ES': { pointValue: 50, tickSize: 0.25 }
    }

    const calculateRisk = () => {
        const riskAmount = (balance * riskPercentage) / 100
        const pointsRisk = stopLoss // Assuming stop loss is in points
        const valuePerPoint = INSTRUMENTS[instrument].pointValue

        // Contracts = Risk Amount / (Points * Value Per Point)
        const contracts = Math.floor(riskAmount / (pointsRisk * valuePerPoint))

        return {
            riskAmount,
            contracts: Math.max(0, contracts),
            actualRisk: contracts * pointsRisk * valuePerPoint
        }
    }

    const result = calculateRisk()

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal modal-sm" onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <h3><Target size={20} /> Calculadora de Riesgo</h3>
                    <button className="modal-close" onClick={onClose}><X size={18} /></button>
                </div>
                <div className="modal-body">
                    {/* Instrument Selection */}
                    <div className="form-group">
                        <label>Instrumento</label>
                        <div className="toggle-group">
                            {Object.keys(INSTRUMENTS).map(inst => (
                                <button
                                    key={inst}
                                    className={`toggle-btn ${instrument === inst ? 'active' : ''}`}
                                    onClick={() => setInstrument(inst)}
                                >
                                    {inst}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Inputs Grid */}
                    <div className="form-row">
                        <div className="form-group">
                            <label>Balance Cuenta ($)</label>
                            <input
                                type="number"
                                value={balance}
                                onChange={e => setBalance(parseFloat(e.target.value) || 0)}
                            />
                        </div>
                        <div className="form-group">
                            <label>Riesgo (%)</label>
                            <input
                                type="number"
                                min="0.1"
                                step="0.1"
                                max="100"
                                value={riskPercentage}
                                onChange={e => setRiskPercentage(parseFloat(e.target.value) || 0)}
                            />
                        </div>
                    </div>

                    <div className="form-group">
                        <label>Stop Loss (Puntos)</label>
                        <input
                            type="number"
                            min="1"
                            value={stopLoss}
                            onChange={e => setStopLoss(parseFloat(e.target.value) || 0)}
                        />
                        <small className="form-hint">
                            Ej: 10 puntos en MNQ = 40 ticks
                        </small>
                    </div>

                    {/* Results Card */}
                    <div className="risk-result-card" style={{
                        marginTop: '1rem',
                        padding: '1.5rem',
                        background: 'var(--bg-glass)',
                        borderRadius: 'var(--radius-lg)',
                        border: '1px solid var(--border)',
                        textAlign: 'center'
                    }}>
                        <div style={{ fontSize: '0.875rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
                            Posición Sugerida
                        </div>
                        <div style={{ fontSize: '2.5rem', fontWeight: 800, color: 'var(--accent-primary)', lineHeight: 1 }}>
                            {result.contracts} <span style={{ fontSize: '1rem', fontWeight: 600 }}>Contratos</span>
                        </div>

                        <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem' }}>
                            <span>Riesgo Máximo:</span>
                            <span style={{ color: 'var(--loss)', fontWeight: 600 }}>${result.riskAmount.toFixed(2)}</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem', marginTop: '0.25rem' }}>
                            <span>Riesgo Real:</span>
                            <span>${result.actualRisk.toFixed(2)}</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}


