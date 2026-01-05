import { useState, useEffect } from 'react'
import { ClipboardCheck, ThumbsUp, AlertTriangle, XCircle, Brain } from 'lucide-react'

export default function PreSessionChecklist({ onComplete }) {
    const [step, setStep] = useState(0)
    const [answers, setAnswers] = useState({})
    const [showFail, setShowFail] = useState(false)

    const questions = [
        {
            id: 'sleep',
            text: "¿Has dormido bien y te sientes descansado?",
            subtext: "El cansancio afecta tu toma de decisiones."
        },
        // News question removed as requested (checked inside app)
        {
            id: 'state',
            text: "¿Te sientes tranquilo y sin estrés externo?",
            subtext: "Si tienes problemas personales, no es buen momento para operar."
        },
        {
            id: 'risk',
            text: "¿Aceptas el riesgo de perder dinero hoy?",
            subtext: "El dinero que usas es capital de riesgo."
        }
    ]

    const handleAnswer = (answer) => {
        const currentQ = questions[step]

        // If answer is NO, show fail screen
        if (!answer) {
            setShowFail(true)
            return
        }

        setAnswers(prev => ({ ...prev, [currentQ.id]: true }))

        if (step < questions.length - 1) {
            setStep(prev => prev + 1)
        } else {
            // All YES
            onComplete()
        }
    }

    if (showFail) {
        return (
            <div className="checklist-container">
                <div className="checklist-card fail">
                    <AlertTriangle size={48} className="icon-fail" />
                    <h2>Advertencia</h2>
                    <p>
                        No estás en tus condiciones óptimas. El mercado es agresivo y castigará tus errores.
                        <br /><br />
                        ¿Seguro que quieres operar hoy?
                    </p>
                    <div className="actions">
                        <button className="btn-secondary" onClick={() => window.location.reload()}>
                            Volver a intentar (Honestidad)
                        </button>
                        <button className="btn-danger" onClick={onComplete}>
                            ⚠️ Entrar bajo mi propio riesgo
                        </button>
                    </div>
                </div>
                <style>{`
                    .checklist-container {
                        position: fixed;
                        top: 0;
                        left: 0;
                        width: 100vw;
                        height: 100vh;
                        background: rgba(0,0,0,0.9);
                        z-index: 9999;
                        display: flex;
                        justify-content: center;
                        align-items: center;
                        backdrop-filter: blur(10px);
                    }
                    .checklist-card {
                        background: var(--bg-card);
                        padding: 3rem;
                        border-radius: var(--radius-lg);
                        border: 1px solid var(--border);
                        max-width: 500px;
                        text-align: center;
                        animation: slideUp 0.3s ease-out;
                    }
                    .checklist-card.fail {
                        border-color: var(--loss);
                        background: linear-gradient(to bottom, rgba(239, 68, 68, 0.1), var(--bg-card));
                    }
                    .icon-fail {
                        color: var(--loss);
                        margin-bottom: 1.5rem;
                    }
                    .checklist-card h2 {
                        font-size: 2rem;
                        margin-bottom: 1rem;
                    }
                    .checklist-card p {
                        color: var(--text-secondary);
                        margin-bottom: 2rem;
                        line-height: 1.6;
                    }
                    .actions {
                        display: flex;
                        flex-direction: column;
                        gap: 1rem;
                    }
                    @keyframes slideUp {
                        from { transform: translateY(20px); opacity: 0; }
                        to { transform: translateY(0); opacity: 1; }
                    }
                `}</style>
            </div>
        )
    }

    return (
        <div className="checklist-container">
            <div className="checklist-card">
                <Brain size={42} className="icon-brain" />
                <div className="progress-bar">
                    <div className="progress-fill" style={{ width: `${((step + 1) / questions.length) * 100}%` }}></div>
                </div>

                <h2>Control Pre-Sesión</h2>

                <div className="question-box">
                    <h3>{questions[step].text}</h3>
                    <p>{questions[step].subtext}</p>
                </div>

                <div className="actions-row">
                    <button className="btn-no" onClick={() => handleAnswer(false)}>
                        <XCircle size={18} /> No
                    </button>
                    <button className="btn-yes" onClick={() => handleAnswer(true)}>
                        <ThumbsUp size={18} /> Sí, confirmado
                    </button>
                </div>
            </div>

            <style>{`
                .checklist-container {
                    position: fixed;
                    top: 0;
                    left: 0;
                    width: 100vw;
                    height: 100vh;
                    background: rgba(0,0,0,0.95);
                    z-index: 9999;
                    display: flex;
                    justify-content: center;
                    align-items: center;
                }
                .checklist-card {
                    background: var(--bg-card);
                    padding: 3rem;
                    border-radius: var(--radius-lg);
                    border: 1px solid var(--border);
                    width: 100%;
                    max-width: 500px;
                    text-align: center;
                    position: relative;
                }
                .icon-brain {
                    color: var(--accent-primary);
                    margin-bottom: 1.5rem;
                }
                .progress-bar {
                    width: 100%;
                    height: 4px;
                    background: var(--bg-secondary);
                    border-radius: 2px;
                    margin-bottom: 2rem;
                    overflow: hidden;
                }
                .progress-fill {
                    height: 100%;
                    background: var(--accent-primary);
                    transition: width 0.3s ease;
                }
                .question-box h3 {
                    font-size: 1.5rem;
                    margin-bottom: 0.5rem;
                }
                .question-box p {
                    color: var(--text-muted);
                    margin-bottom: 2.5rem;
                }
                .actions-row {
                    display: flex;
                    gap: 1rem;
                    justify-content: center;
                }
                .btn-yes, .btn-no {
                    display: flex;
                    align-items: center;
                    gap: 0.5rem;
                    padding: 0.75rem 1.5rem;
                    border-radius: var(--radius-md);
                    border: none;
                    cursor: pointer;
                    font-weight: 600;
                    font-size: 1rem;
                    transition: all 0.2s;
                }
                .btn-yes {
                    background: var(--accent-primary);
                    color: white;
                }
                .btn-yes:hover {
                    background: var(--accent-secondary);
                }
                .btn-no {
                    background: transparent;
                    border: 1px solid var(--border);
                    color: var(--text-muted);
                }
                .btn-no:hover {
                    border-color: var(--loss);
                    color: var(--loss);
                }
            `}</style>
        </div>
    )
}
