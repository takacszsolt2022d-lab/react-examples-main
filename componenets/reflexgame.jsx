import { useEffect, useRef, useState } from "react";

import "./reflex.css";

const STORAGE_KEY = "reflex-game-state";

function loadGameState() {
    const defaultState = {
        phase: "idle",
        message: "Click the target to start.",
        score: null,
        deadline: null,
        readyAt: null,
    };

    try {
        const savedState = window.sessionStorage.getItem(STORAGE_KEY);
        if (savedState === null) {
            return defaultState;
        }

        const parsedState = JSON.parse(savedState);
        const validPhases = ["idle", "waiting", "ready", "early", "success", "timeout"];
        if (!validPhases.includes(parsedState.phase) || typeof parsedState.message !== "string" || (parsedState.score !== null && typeof parsedState.score !== "number") || (parsedState.deadline !== null && typeof parsedState.deadline !== "number") || (parsedState.readyAt !== null && typeof parsedState.readyAt !== "number")) {
            throw new Error("Saved reflex game state has an invalid format.");
        }

        return parsedState;
    } catch (error) {
        console.error("Could not load the saved reflex game state.", error);
        return defaultState;
    }
}

export default function ReflexGame() {
    const [gameState, setGameState] = useState(loadGameState);
    const timer = useRef(null);
    const { phase, message, score, deadline, readyAt } = gameState;

    useEffect(() => {
        try {
            window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(gameState));
        } catch (error) {
            console.error("Could not save the reflex game state.", error);
        }
    }, [gameState]);

    useEffect(() => {
        if (phase !== "waiting" && phase !== "ready") {
            return undefined;
        }

        const remaining = Math.max(deadline - Date.now(), 0);
        timer.current = window.setTimeout(() => {
            if (phase === "waiting") {
                const now = Date.now();
                setGameState((currentState) => ({
                    ...currentState,
                    phase: "ready",
                    message: "Click now!",
                    readyAt: now,
                    deadline: now + 5000,
                }));
            } else {
                setGameState((currentState) => ({
                    ...currentState,
                    phase: "timeout",
                    message: "Time is up! Click the target to try again.",
                    deadline: null,
                    readyAt: null,
                }));
            }
            timer.current = null;
        }, remaining);

        return () => {
            if (timer.current !== null) {
                window.clearTimeout(timer.current);
                timer.current = null;
            }
        };
    }, [phase, deadline]);

    function startRound() {
        const delay = 1000 + Math.random() * 2000;
        setGameState({
            phase: "waiting",
            message: "Wait for the target to turn green...",
            score,
            deadline: Date.now() + delay,
            readyAt: null,
        });
    }

    function handleTargetClick() {
        if (phase === "idle" || phase === "early" || phase === "success" || phase === "timeout") {
            startRound();
            return;
        }

        if (phase === "waiting") {
            setGameState({
                phase: "early",
                message: "Too soon! Click the target to try again.",
                score,
                deadline: null,
                readyAt: null,
            });
            return;
        }

        if (phase === "ready" && readyAt !== null) {
            if (Date.now() >= deadline) {
                setGameState({
                    phase: "timeout",
                    message: "Time is up! Click the target to try again.",
                    score,
                    deadline: null,
                    readyAt: null,
                });
                return;
            }

            const reactionTime = Date.now() - readyAt;
            setGameState({
                phase: "success",
                message: `Your reaction time was ${reactionTime} ms. Click to play again.`,
                score: reactionTime,
                deadline: null,
                readyAt: null,
            });
        }
    }

    return (
        <main className="reflex-page">
            <div className="game-container">
                <h1>Reflex Game</h1>
                <button className={`target ${phase}`} type="button" onClick={handleTargetClick} aria-label="Reflex game target" />
                <p className="message" aria-live="polite">
                    {message}
                </p>
                <p className="score">Score: {score === null ? "--" : `${score} ms`}</p>
            </div>
        </main>
    );
}
