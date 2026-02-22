import React, { useEffect } from 'react';
import { Routes, Route, useNavigate, useParams, Navigate } from 'react-router-dom';
import { useSession } from './hooks/useSession';
import { StartScreen } from './components/StartScreen';
import { Flashcard } from './components/Flashcard';
import { Results } from './components/Results';

function App() {
    return (
        <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/:questionId" element={<Game />} />
            <Route path="/results" element={<ResultsPage />} />
        </Routes>
    );
}

// Wrapper components to handle logic

const Home = () => {
    const { startSession } = useSession(); // We might need to lift state up if we want to share it across routes? 
    // Wait, useSession creates a NEW state each time it's used? 
    // YES. It's a custom hook, not a context.
    // MAJOR ISSUE: If I use useSession in separate components, they will have separate states.
    // I MUST lift the state validation to a common parent or Context.
    // Given the constraints and current architecture, `App` should hold the session and pass it down.
    return null;
};

// ... Wait, I need to refactor App to HOLD the hook and pass props to Routes? 
// React Router <Route element={<Component .../>} /> allows passing props.

export const AppContent = () => {
    const { sessionState, startSession, submitAnswer, getResults, getQuestionById, getNextId } = useSession();
    const navigate = useNavigate();

    // Handle browser refresh warning
    useEffect(() => {
        const handleBeforeUnload = (e) => {
            if (sessionState.status === 'playing') {
                const message = 'Se perderán los datos de la sesión actual.';
                e.returnValue = message;
                return message;
            }
        };
        window.addEventListener('beforeunload', handleBeforeUnload);
        return () => window.removeEventListener('beforeunload', handleBeforeUnload);
    }, [sessionState.status]);

    const handleStart = (mode) => {
        const firstId = startSession(mode);
        if (firstId) {
            navigate(`/${firstId}`);
        }
    };

    return (
        <div className="app-container">
            <Routes>
                <Route path="/" element={
                    sessionState.status === 'finished' ?
                        <Navigate to="/results" /> :
                        <StartScreen onStart={handleStart} />
                } />

                <Route path="/results" element={
                    <Results results={getResults()} onRestart={() => {
                        navigate('/');
                    }} />
                } />

                <Route path="/:questionId" element={
                    <GameRoute
                        sessionState={sessionState}
                        getQuestionById={getQuestionById}
                        getNextId={getNextId}
                        submitAnswer={submitAnswer}
                        startSession={startSession}
                    />
                } />
            </Routes>
        </div>
    );
};

const GameRoute = ({ sessionState, getQuestionById, getNextId, submitAnswer, startSession }) => {
    const { questionId } = useParams();
    const navigate = useNavigate();

    // If session is idle (user refreshed or pasted URL), we must initialize data.
    // For now, let's auto-start an "ordered" session if missing.
    useEffect(() => {
        if (sessionState.status === 'idle') {
            startSession('ordered');
            // The session start is async-ish state update. 
            // We'll re-render.
        }
    }, [sessionState.status]);

    if (sessionState.status === 'idle') return <div>Cargando...</div>;

    const question = getQuestionById(questionId);

    if (!question) {
        return (
            <div className="card" style={{ textAlign: 'center' }}>
                <h2>Pregunta no encontrada</h2>
                <button className="btn-primary" onClick={() => navigate('/')}>Volver al Inicio</button>
            </div>
        );
    }

    const handleNext = () => {
        const nextId = getNextId(questionId);
        if (nextId) {
            navigate(`/${nextId}`);
        } else {
            navigate('/results');
        }
    };

    return (
        <>
            <div style={{ marginBottom: '1rem', textAlign: 'center', color: 'var(--text-light)' }}>
                {/* We can't easily show "Question X of Y" index unless we search for it or pass it. */
                    `Pregunta ${question.id}`
                }
            </div>

            <Flashcard
                question={question}
                onSubmit={submitAnswer}
                onNext={handleNext}
            />
        </>
    );
};

export default AppContent;
