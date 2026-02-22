import React from 'react';

export const StartScreen = ({ onStart }) => {
    return (
        <div className="card" style={{ textAlign: 'center', maxWidth: '500px', margin: 'auto' }}>
            <h1>Snowflake Flashcards</h1>
            <p style={{ color: 'var(--text-light)', marginBottom: '2rem' }}>
                Estudia para tu examen Snowflake SnowPro Core.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <button className="btn-primary" onClick={() => onStart('ordered')}>
                    Iniciar Sesión Ordenada (1-N)
                </button>
                <button className="btn-secondary" onClick={() => onStart('random')}>
                    Iniciar Sesión Aleatoria
                </button>
            </div>
        </div>
    );
};
