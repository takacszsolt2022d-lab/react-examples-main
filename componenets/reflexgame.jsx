import { useEffect, useRef, useState } from "react";

import "./reflex.css";

export default function ReflexGame() {
    const [phase, setPhase] = useState("idle");
    const [message, setMessage] = useState("Click the target to start.");
    const [score, setScore] = useState(null);
    const timer = useRef(null);
    const readyAt = useRef(null);

    useEffect(() => {
        return () => {
            if (timer.current !== null) {
                window.clearTimeout(timer.current);
            }
        };
    }, []);

    function startRound() {
        setPhase("waiting");
        setMessage("Wait for the target to turn green...");

        const delay = 1000 + Math.random() * 2000;
        timer.current = window.setTimeout(() => {
            timer.current = null;
            readyAt.current = performance.now();
            setPhase("ready");
            setMessage("Click now!");
        }, delay);
    }

    function handleTargetClick() {
        if (phase === "idle" || phase === "early" || phase === "success") {
            startRound();
            return;
        }

        if (phase === "waiting") {
            if (timer.current !== null) {
                window.clearTimeout(timer.current);
                timer.current = null;
            }
            setPhase("early");
            setMessage("Too soon! Click the target to try again.");
            return;
        }

        if (phase === "ready" && readyAt.current !== null) {
            const reactionTime = Math.round(performance.now() - readyAt.current);
            setScore(reactionTime);
            setPhase("success");
            setMessage(`Your reaction time was ${reactionTime} ms. Click to play again.`);
        }
    }

    return (
        <main className="reflex-page">
            <div className="game-container">
                <h1>Reflex Game</h1>
                <button
                    className={`target ${phase}`}
                    type="button"
                    onClick={handleTargetClick}
                    aria-label="Reflex game target"
                />
                <p className="message" aria-live="polite">
                    {message}
                </p>
                <p className="score">Score: {score === null ? "--" : `${score} ms`}</p>
            </div>
        </main>
    );
}
