import { useState, useEffect, useCallback } from 'react';
import questionsData from '../data/questions.json';

// Fisher-Yates shuffle
const shuffleArray = (array) => {
    const newArray = [...array];
    for (let i = newArray.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
    }
    return newArray;
};

export const useSession = () => {
    const [sessionState, setSessionState] = useState({
        status: 'idle', // 'idle' | 'playing' | 'finished'
        mode: 'ordered', // 'ordered' | 'random'
        questions: [],
        currentIndex: 0,
        answers: [], // { questionId, success: boolean }
    });

    const startSession = useCallback((mode) => {
        let initialQuestions = [...questionsData];

        // Ensure all questions are unique by ID (data cleanup safety)
        const uniqueQuestions = Array.from(new Map(initialQuestions.map(item => [item.id, item])).values());
        initialQuestions = uniqueQuestions;

        if (mode === 'random') {
            initialQuestions = shuffleArray(initialQuestions);
        } else {
            initialQuestions.sort((a, b) => a.id - b.id);
        }

        setSessionState({
            status: 'playing',
            mode,
            questions: initialQuestions,
            currentIndex: 0,
            answers: [],
        });

        return initialQuestions[0].id; // Return first ID for navigation
    }, []);

    const submitAnswer = useCallback((selectedOptions, question) => {
        // Validate answer
        // For single/radio: selectedOptions is one string
        // For multiple/checkbox: selectedOptions is array of strings

        const correct = question.correctAnswers;
        const userSelected = Array.isArray(selectedOptions) ? selectedOptions : [selectedOptions];

        // Check if lengths match and all items in userSelected are in correct
        const isCorrect = userSelected.length === correct.length &&
            userSelected.every(opt => correct.includes(opt.split('.')[0]));
        // Note: Options are "A. Text", correctAnswers are "A". 
        // We need to match the letter.
        // Or maybe I should just match the letter in the UI processing.
        // Let's assume the UI sends the letter or full string?
        // The CSV has "A. Text". Use regex or split.

        // BETTER APPROACH: UI sends the full option string. We extract the letter here.
        const userLetters = userSelected.map(opt => opt.substring(0, 1)); // "A" from "A. Blah"

        const isSuccess = userLetters.length === correct.length &&
            userLetters.every(l => correct.includes(l));

        setSessionState(prev => {
            const newAnswers = [...prev.answers, { questionId: question.id, success: isSuccess }];
            return {
                ...prev,
                answers: newAnswers,
                // Do not advance index here. Wait for nextQuestion call.
            };
        });

        return isSuccess;
    }, []);

    const nextQuestion = useCallback(() => {
        setSessionState(prev => {
            const nextIndex = prev.currentIndex + 1;
            const isFinished = nextIndex >= prev.questions.length;

            return {
                ...prev,
                currentIndex: nextIndex,
                status: isFinished ? 'finished' : 'playing'
            };
        });
    }, []);

    const getResults = useCallback(() => {
        const total = sessionState.answers.length;
        const correctCount = sessionState.answers.filter(a => a.success).length;
        const percentage = total === 0 ? 0 : Math.round((correctCount / total) * 100);
        const passed = percentage >= 75;

        return {
            total,
            correctCount,
            incorrectCount: total - correctCount,
            percentage,
            passed
        };
    }, [sessionState.answers]);

    const getQuestionById = useCallback((id) => {
        return sessionState.questions.find(q => q.id === parseInt(id));
    }, [sessionState.questions]);

    const getNextId = useCallback((currentId) => {
        const idx = sessionState.questions.findIndex(q => q.id === parseInt(currentId));
        if (idx === -1 || idx === sessionState.questions.length - 1) return null; // End of session
        return sessionState.questions[idx + 1].id;
    }, [sessionState.questions]);

    return {
        sessionState,
        startSession,
        submitAnswer,
        nextQuestion,
        getResults,
        getQuestionById,
        getNextId
    };
};
