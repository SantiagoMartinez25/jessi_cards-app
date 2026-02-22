import React, { useState, useEffect } from 'react';

export const Flashcard = ({ question, onSubmit, onNext }) => {
    const [selectedOptions, setSelectedOptions] = useState([]);
    const [flipped, setFlipped] = useState(false);
    const [isCorrect, setIsCorrect] = useState(null);

    // Reset state when question changes
    useEffect(() => {
        setSelectedOptions([]);
        setFlipped(false);
        setIsCorrect(null);
    }, [question.id]);

    // Determine max selections
    let maxSelections = question.correctAnswers.length;
    // Fallback/Override if text says "Choose two", "Choose three"
    const matchChoose = question.question.match(/\(Choose (\w+)(\.|)\)/i);
    if (matchChoose) {
        const word = matchChoose[1].toLowerCase();
        const map = { 'two': 2, 'three': 3, 'four': 4 };
        if (map[word]) maxSelections = map[word];
    }
    // Ensure at least 1 (though multiple implies >1)
    if (maxSelections < 1) maxSelections = 1;

    const handleOptionToggle = (option) => {
        if (flipped) return; // Disable interaction if flipped

        if (question.type === 'single') {
            setSelectedOptions([option]);
        } else {
            // Toggle
            if (selectedOptions.includes(option)) {
                setSelectedOptions(selectedOptions.filter(o => o !== option));
            } else {
                // Limit selection
                if (selectedOptions.length < maxSelections) {
                    setSelectedOptions([...selectedOptions, option]);
                }
            }
        }
    };

    const handleSubmit = () => {
        const success = onSubmit(selectedOptions, question);
        setIsCorrect(success);
        setFlipped(true);
    };

    const correctAnswersText = question.correctAnswers.join(', ');

    return (
        <div className="flashcard-container">
            <div className={`flashcard-inner ${flipped ? 'flipped' : ''}`}>

                {/* FRONT */}
                <div className="flashcard-front">
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-light)', marginBottom: '1rem' }}>
                        <span>Pregunta {question.id}</span>
                        <span>{question.type === 'multiple' ? `Selección Múltiple (${maxSelections})` : 'Selección Única'}</span>
                    </div>

                    <h3 style={{ fontSize: '1.25rem', lineHeight: '1.5', marginTop: 0 }}>{question.question}</h3>

                    <div className="options-list">
                        {question.options.map((option, idx) => {
                            const isSelected = selectedOptions.includes(option);
                            return (
                                <div
                                    key={idx}
                                    className="option-item"
                                    style={{
                                        background: isSelected ? '#eff6ff' : 'transparent',
                                        borderColor: isSelected ? 'var(--primary)' : '#e2e8f0'
                                    }}
                                    onClick={() => handleOptionToggle(option)}
                                >
                                    <input
                                        type={question.type === 'single' ? 'radio' : 'checkbox'}
                                        checked={isSelected}
                                        readOnly
                                        name={`q-${question.id}`}
                                    />
                                    <span>{option}</span>
                                </div>
                            );
                        })}
                    </div>

                    <div style={{ marginTop: 'auto', paddingTop: '2rem' }}>
                        <button
                            className="btn-primary"
                            style={{ width: '100%' }}
                            disabled={selectedOptions.length === 0}
                            onClick={handleSubmit}
                        >
                            Enviar Respuesta
                        </button>
                    </div>
                </div>

                {/* BACK */}
                <div className={`flashcard-back ${isCorrect ? 'correct' : 'incorrect'}`}>
                    <div style={{ textAlign: 'center', marginBottom: 'auto' }}>
                        <h2 style={{
                            color: isCorrect ? 'var(--success)' : 'var(--error)',
                            fontSize: '2rem'
                        }}>
                            {isCorrect ? '¡Correcto!' : 'Incorrecto'}
                        </h2>

                        {!isCorrect && (
                            <div style={{ marginTop: '1rem', textAlign: 'left', background: '#f8fafc', padding: '1rem', borderRadius: '8px' }}>
                                <strong>Respuesta Correcta:</strong>
                                <div style={{ marginTop: '0.5rem' }}>{correctAnswersText}</div>
                            </div>
                        )}

                        {/* Show original answer comments if inaccurate? No, user data might be raw. 
                 The prompt says "mostrar la respuesta".
                 Maybe show logic about why?
                 The CSV has comments often explaining it. I stripped them but maybe I should have kept the explanation. 
                 However, usually "Answer: B" is enough.
             */}
                    </div>

                    <button
                        className="btn-primary"
                        style={{ width: '100%', marginTop: '2rem' }}
                        onClick={onNext}
                    >
                        Siguiente Pregunta
                    </button>
                </div>

            </div>
        </div>
    );
};
