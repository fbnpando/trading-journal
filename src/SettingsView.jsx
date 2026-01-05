import { useState } from 'react'
import { Eye, EyeOff, Copy, Check } from 'lucide-react'

export default function SettingsView() {
    // Read from env
    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'No Configurado'
    const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'No Configurado'

    // Mask Key logic
    const [showKey, setShowKey] = useState(false)
    const [copied, setCopied] = useState(false)

    const copyToClipboard = (text) => {
        navigator.clipboard.writeText(text)
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
    }

    return (
        <div className="settings-view" style={{ maxWidth: '800px', margin: '0 auto' }}>

            {/* Credentials Section */}
            <div className="content-card">
                <div className="card-header">
                    <h2>Configuración de Conexión</h2>
                    <p style={{ color: 'var(--text-muted)' }}>Credenciales de tu base de datos Supabase</p>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', marginTop: '1.5rem' }}>

                    {/* URL */}
                    <div className="form-group">
                        <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>Supabase URL</label>
                        <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            background: 'var(--bg-secondary)',
                            padding: '0.75rem',
                            borderRadius: 'var(--radius-md)',
                            fontFamily: 'monospace',
                            border: '1px solid var(--border)'
                        }}>
                            <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis' }}>{supabaseUrl}</span>
                            <button
                                onClick={() => copyToClipboard(supabaseUrl)}
                                className="btn-icon"
                                title="Copiar"
                            >
                                {copied ? <Check size={16} color="var(--win)" /> : <Copy size={16} />}
                            </button>
                        </div>
                    </div>

                    {/* API Key */}
                    <div className="form-group">
                        <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>Supabase Anon Key (API)</label>
                        <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            background: 'var(--bg-secondary)',
                            padding: '0.75rem',
                            borderRadius: 'var(--radius-md)',
                            fontFamily: 'monospace',
                            border: '1px solid var(--border)'
                        }}>
                            <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                {showKey ? supabaseKey : '•'.repeat(40)}
                            </span>
                            <button
                                onClick={() => setShowKey(!showKey)}
                                className="btn-icon"
                                style={{ marginRight: '0.5rem' }}
                                title={showKey ? 'Ocultar' : 'Mostrar'}
                            >
                                {showKey ? <EyeOff size={16} /> : <Eye size={16} />}
                            </button>
                            <button
                                onClick={() => copyToClipboard(supabaseKey)}
                                className="btn-icon"
                                title="Copiar"
                            >
                                <Copy size={16} />
                            </button>
                        </div>
                        <p style={{ marginTop: '0.5rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                            ⚠️ Esta es tu clave pública (anon). Es seguro mostrarla aquí.
                        </p>
                    </div>

                </div>
            </div>
        </div>
    )
}
