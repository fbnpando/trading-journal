import { useState, useEffect } from 'react'
import { Globe, ChevronLeft, ChevronRight } from 'lucide-react'

export default function NewsView() {
    const [newsData, setNewsData] = useState([])
    const [loading, setLoading] = useState(true)
    const [selectedDate, setSelectedDate] = useState(new Date())
    const [error, setError] = useState(null)

    useEffect(() => {
        fetchNews()
    }, [])

    const fetchNews = async () => {
        setLoading(true)
        try {
            // Use local proxy to avoid CORS
            const response = await fetch('/api/news')
            if (!response.ok) throw new Error('Error al cargar noticias')
            const data = await response.json()
            setNewsData(data)
        } catch (err) {
            console.error(err)
            setError('No se pudieron cargar las noticias. Intenta más tarde.')
        } finally {
            setLoading(false)
        }
    }

    const handlePrevDay = () => {
        const nextDate = new Date(selectedDate)
        nextDate.setDate(selectedDate.getDate() - 1)
        setSelectedDate(nextDate)
    }

    const handleNextDay = () => {
        const nextDate = new Date(selectedDate)
        nextDate.setDate(selectedDate.getDate() + 1)
        setSelectedDate(nextDate)
    }

    const isSameDay = (d1, d2) => {
        return d1.getFullYear() === d2.getFullYear() &&
            d1.getMonth() === d2.getMonth() &&
            d1.getDate() === d2.getDate()
    }

    const isToday = isSameDay(selectedDate, new Date())

    const filteredNews = newsData.filter(item => {
        const itemDate = new Date(item.date)
        const isDayMatch = isSameDay(itemDate, selectedDate)
        const isHighImpact = item.impact === 'High'
        const isUSD = item.country === 'USD' // The API uses 'country' for currency code like USD
        return isDayMatch && isHighImpact && isUSD
    })

    // Sort by date
    filteredNews.sort((a, b) => new Date(a.date) - new Date(b.date))

    const getImpactColor = (impact) => {
        switch (impact.toLowerCase()) {
            case 'high': return 'var(--loss)' // Red
            case 'medium': return 'var(--warning, #f59e0b)' // Orange/Yellow
            case 'low': return 'var(--text-muted)' // Gray
            default: return 'var(--text-muted)'
        }
    }

    const getImpactLabel = (impact) => {
        switch (impact.toLowerCase()) {
            case 'high': return 'Alto'
            case 'medium': return 'Medio'
            case 'low': return 'Bajo'
            default: return impact
        }
    }

    return (
        <div className="news-view" style={{ maxWidth: '1000px', margin: '0 auto', paddingBottom: '2rem' }}>
            <div className="content-card">
                {/* Header with Navigation */}
                <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: '2rem',
                    flexWrap: 'wrap',
                    gap: '1rem'
                }}>
                    <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0 }}>
                        <Globe size={20} /> Calendario Económico
                    </h3>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', background: 'var(--bg-secondary)', padding: '0.5rem', borderRadius: 'var(--radius-full)' }}>
                        <button
                            onClick={handlePrevDay}
                            className="btn-icon"
                            style={{ width: '32px', height: '32px', borderRadius: '50%' }}
                        >
                            <ChevronLeft size={20} />
                        </button>

                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: '150px' }}>
                            <span style={{ fontWeight: '600', fontSize: '1rem' }}>
                                {selectedDate.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })}
                            </span>
                            {isToday && (
                                <span style={{
                                    fontSize: '0.7rem',
                                    fontWeight: '700',
                                    color: 'var(--accent-primary)',
                                    textTransform: 'uppercase',
                                    marginTop: '-2px'
                                }}>
                                    Hoy
                                </span>
                            )}
                        </div>

                        <button
                            onClick={handleNextDay}
                            className="btn-icon"
                            style={{ width: '32px', height: '32px', borderRadius: '50%' }}
                        >
                            <ChevronRight size={20} />
                        </button>
                    </div>

                    <button className="btn-secondary" onClick={fetchNews} disabled={loading}>
                        Actualizar
                    </button>
                </div>

                {/* Content */}
                {loading ? (
                    <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                        Cargando eventos...
                    </div>
                ) : error ? (
                    <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--loss)' }}>
                        {error}
                    </div>
                ) : filteredNews.length === 0 ? (
                    <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                        <p>No hay eventos económicos importantes para este día.</p>
                    </div>
                ) : (
                    <div className="news-list" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                        {filteredNews.map((event, idx) => (
                            <div
                                key={idx}
                                style={{
                                    display: 'grid',
                                    gridTemplateColumns: '80px 60px 100px 1fr 120px',
                                    alignItems: 'center',
                                    gap: '1rem',
                                    padding: '1rem',
                                    background: 'var(--bg-secondary)',
                                    borderRadius: 'var(--radius-md)',
                                    borderLeft: `4px solid ${getImpactColor(event.impact)}`
                                }}
                            >
                                {/* Time */}
                                <div style={{ fontWeight: '600', color: 'var(--text-primary)' }}>
                                    {new Date(event.date).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}
                                </div>

                                {/* Currency */}
                                <div style={{ fontWeight: '700', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                                    {event.country}
                                </div>

                                {/* Impact */}
                                <div>
                                    <span style={{
                                        display: 'inline-block',
                                        padding: '0.25rem 0.5rem',
                                        borderRadius: '4px',
                                        fontSize: '0.75rem',
                                        fontWeight: '700',
                                        backgroundColor: `${getImpactColor(event.impact)}20`,
                                        color: getImpactColor(event.impact),
                                        width: '100%',
                                        textAlign: 'center'
                                    }}>
                                        {getImpactLabel(event.impact)}
                                    </span>
                                </div>

                                {/* Title */}
                                <div style={{ color: 'var(--text-primary)', fontWeight: '500' }}>
                                    {event.title}
                                </div>

                                {/* Data */}
                                <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', textAlign: 'right' }}>
                                    <div title="Previsión">Prev: {event.forecast || '-'}</div>
                                    <div title="Anterior">Ant: {event.previous || '-'}</div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    )
}
