import { useState } from 'react'
import { Filter, X, ZoomIn, TrendingUp, TrendingDown } from 'lucide-react'

export default function GalleryView({ trades }) {
    const [filter, setFilter] = useState('all') // all, win, loss
    const [selectedImage, setSelectedImage] = useState(null)

    // Extract all images from trades with metadata
    const allImages = trades.flatMap(trade =>
        (trade.images || []).map(imgUrl => ({
            url: imgUrl,
            tradeId: trade.id, // For key
            date: trade.date,
            pnl: parseFloat(trade.pnl),
            symbol: trade.instrument,
            direction: trade.direction,
            result: parseFloat(trade.pnl) > 0 ? 'win' : parseFloat(trade.pnl) < 0 ? 'loss' : 'be'
        }))
    )

    // Filter images
    const filteredImages = allImages.filter(img => {
        if (filter === 'all') return true
        if (filter === 'win') return img.pnl > 0
        if (filter === 'loss') return img.pnl < 0
        return true
    })

    return (
        <div className="gallery-view" style={{ maxWidth: '1200px', margin: '0 auto', paddingBottom: '2rem' }}>

            {/* Header & Filters */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
                <div>
                    <h2 style={{ fontSize: '1.5rem', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <Filter size={24} color="var(--accent-primary)" />
                        Galería de Setups
                    </h2>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                        Visualiza tus patrones: {filteredImages.length} capturas encontradas
                    </p>
                </div>

                <div className="filter-tabs" style={{ background: 'var(--bg-secondary)', padding: '0.25rem', borderRadius: 'var(--radius-md)', display: 'flex', gap: '0.25rem' }}>
                    <button
                        className={`tab ${filter === 'all' ? 'active' : ''}`}
                        onClick={() => setFilter('all')}
                        style={{ padding: '0.5rem 1rem', borderRadius: 'var(--radius-sm)', border: 'none', background: filter === 'all' ? 'var(--bg-card)' : 'transparent', color: filter === 'all' ? 'var(--text-primary)' : 'var(--text-muted)', cursor: 'pointer', fontWeight: '600' }}
                    >
                        Todas
                    </button>
                    <button
                        className={`tab ${filter === 'win' ? 'active' : ''}`}
                        onClick={() => setFilter('win')}
                        style={{ padding: '0.5rem 1rem', borderRadius: 'var(--radius-sm)', border: 'none', background: filter === 'win' ? 'var(--bg-card)' : 'transparent', color: filter === 'win' ? 'var(--win)' : 'var(--text-muted)', cursor: 'pointer', fontWeight: '600' }}
                    >
                        Wins
                    </button>
                    <button
                        className={`tab ${filter === 'loss' ? 'active' : ''}`}
                        onClick={() => setFilter('loss')}
                        style={{ padding: '0.5rem 1rem', borderRadius: 'var(--radius-sm)', border: 'none', background: filter === 'loss' ? 'var(--bg-card)' : 'transparent', color: filter === 'loss' ? 'var(--loss)' : 'var(--text-muted)', cursor: 'pointer', fontWeight: '600' }}
                    >
                        Losses
                    </button>
                </div>
            </div>

            {/* Grid */}
            {filteredImages.length === 0 ? (
                <div style={{ padding: '4rem', textAlign: 'center', color: 'var(--text-muted)', border: '2px dashed var(--border)', borderRadius: 'var(--radius-lg)' }}>
                    <p>No hay imágenes que coincidan con el filtro.</p>
                </div>
            ) : (
                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))',
                    gap: '1.5rem'
                }}>
                    {filteredImages.map((img, idx) => (
                        <div
                            key={`${img.tradeId}-${idx}`}
                            className="gallery-item"
                            onClick={() => setSelectedImage(img)}
                            style={{
                                position: 'relative',
                                borderRadius: 'var(--radius-md)',
                                overflow: 'hidden',
                                cursor: 'pointer',
                                aspectRatio: '16/9',
                                border: '1px solid var(--border)',
                                background: 'var(--bg-secondary)'
                            }}
                        >
                            <img
                                src={img.url}
                                alt={`Trade ${img.date}`}
                                style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.3s ease' }}
                                onMouseOver={(e) => e.target.style.transform = 'scale(1.05)'}
                                onMouseOut={(e) => e.target.style.transform = 'scale(1)'}
                            />
                            <div className="overlay" style={{
                                position: 'absolute',
                                bottom: 0,
                                left: 0,
                                right: 0,
                                padding: '1rem',
                                background: 'linear-gradient(to top, rgba(0,0,0,0.9), transparent)',
                                color: 'white',
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'flex-end'
                            }}>
                                <div>
                                    <div style={{ fontSize: '0.75rem', opacity: 0.8 }}>{new Date(img.date).toLocaleDateString()}</div>
                                    <div style={{ fontWeight: 'bold' }}>{img.symbol}</div>
                                </div>
                                <div style={{
                                    fontWeight: 'bold',
                                    color: img.pnl > 0 ? 'var(--win)' : 'var(--loss)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '4px'
                                }}>
                                    {img.pnl > 0 ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                                    ${img.pnl}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Lightbox Modal */}
            {selectedImage && (
                <div
                    onClick={() => setSelectedImage(null)}
                    style={{
                        position: 'fixed',
                        top: 0,
                        left: 0,
                        width: '100vw',
                        height: '100vh',
                        background: 'rgba(0,0,0,0.95)',
                        zIndex: 10000,
                        display: 'flex',
                        justifyContent: 'center',
                        alignItems: 'center',
                        padding: '2rem'
                    }}
                >
                    <button
                        onClick={() => setSelectedImage(null)}
                        style={{
                            position: 'absolute',
                            top: '2rem',
                            right: '2rem',
                            background: 'none',
                            border: 'none',
                            color: 'white',
                            cursor: 'pointer'
                        }}
                    >
                        <X size={32} />
                    </button>

                    <img
                        src={selectedImage.url}
                        alt="Full size"
                        style={{
                            maxWidth: '100%',
                            maxHeight: '100%',
                            borderRadius: 'var(--radius-md)',
                            boxShadow: '0 0 50px rgba(0,0,0,0.5)'
                        }}
                        onClick={(e) => e.stopPropagation()}
                    />

                    <div style={{
                        position: 'absolute',
                        bottom: '2rem',
                        background: 'rgba(0,0,0,0.8)',
                        padding: '1rem 2rem',
                        borderRadius: 'var(--radius-full)',
                        color: 'white',
                        display: 'flex',
                        gap: '2rem',
                        backdropFilter: 'blur(5px)'
                    }} onClick={(e) => e.stopPropagation()}>
                        <div>
                            <span style={{ opacity: 0.7, fontSize: '0.8rem' }}>Resultado</span>
                            <div style={{
                                fontWeight: 'bold',
                                color: selectedImage.pnl > 0 ? 'var(--win)' : 'var(--loss)',
                                fontSize: '1.2rem'
                            }}>${selectedImage.pnl}</div>
                        </div>
                        <div>
                            <span style={{ opacity: 0.7, fontSize: '0.8rem' }}>Dirección</span>
                            <div style={{ fontWeight: 'bold' }}>{selectedImage.direction}</div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
