import React from 'react';

export const Results = ({ results, onRestart }) => {
    const { correctCount, incorrectCount, percentage, passed, total } = results;

    return (
        <div className="card" style={{ textAlign: 'center', maxWidth: '600px', margin: 'auto' }}>
            <h2 style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>Resultados de la Sesión</h2>

            <div style={{
                margin: '2rem 0',
                padding: '2rem',
                background: passed ? '#dcfce7' : '#fee2e2',
                borderRadius: 'var(--radius)',
                color: passed ? '#166534' : '#991b1b'
            }}>
                <h3 style={{ fontSize: '1.5rem', margin: 0 }}>
                    {passed ? '¡Aprobado!' : 'No Aprobado'}
                </h3>
                <p style={{ fontSize: '3rem', fontWeight: 'bold', margin: '0.5rem 0' }}>
                    {percentage}%
                </p>
                <p>Se requiere 75% para aprobar</p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '2rem' }}>
                <div style={{ padding: '1rem', background: '#f1f5f9', borderRadius: '8px' }}>
                    <div style={{ fontSize: '2rem', fontWeight: 'bold', color: 'var(--success)' }}>{correctCount}</div>
                    <div>Correctas</div>
                </div>
                <div style={{ padding: '1rem', background: '#f1f5f9', borderRadius: '8px' }}>
                    <div style={{ fontSize: '2rem', fontWeight: 'bold', color: 'var(--error)' }}>{incorrectCount}</div>
                    <div>Incorrectas</div>
                </div>
            </div>

            <p style={{ marginBottom: '2rem', color: 'var(--text-light)' }}>
                Total preguntas respondidas: {total}
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <button className="btn-primary" onClick={() => onRestart()}>
                    Volver al Inicio
                </button>
            </div>
        </div>
    );
};
