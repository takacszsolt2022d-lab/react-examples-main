import { useEffect, useRef, useState } from "react";
import { NeuralNetwork } from "brain.js";
import { Badge, Button, Container, Form, InputGroup } from "react-bootstrap";

const CANVAS = 200; // drawing canvas size in pixels
const SIZE = 50; // the network sees a SIZE x SIZE grayscale image

// Turn the drawing into SIZE*SIZE numbers (0 = background, 1 = ink).
// The digit is cropped to its bounding box and centered, so size/position don't matter.
function canvasToInput(canvas) {
    const { width: w, height: h } = canvas;
    const data = canvas.getContext("2d").getImageData(0, 0, w, h).data;

    let minX = w,
        minY = h,
        maxX = -1,
        maxY = -1;
    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
            if (data[(y * w + x) * 4] < 128) {
                minX = Math.min(minX, x);
                maxX = Math.max(maxX, x);
                minY = Math.min(minY, y);
                maxY = Math.max(maxY, y);
            }
        }
    }
    if (maxX < 0) return null; // nothing drawn

    const bw = maxX - minX + 1;
    const bh = maxY - minY + 1;
    const scale = (SIZE - 2) / Math.max(bw, bh);
    const dw = bw * scale;
    const dh = bh * scale;
    const small = document.createElement("canvas");
    small.width = SIZE;
    small.height = SIZE;
    const ctx = small.getContext("2d");
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, SIZE, SIZE);
    ctx.drawImage(canvas, minX, minY, bw, bh, (SIZE - dw) / 2, (SIZE - dh) / 2, dw, dh);
    const px = ctx.getImageData(0, 0, SIZE, SIZE).data;

    const input = [];
    for (let i = 0; i < px.length; i += 4) input.push(1 - px[i] / 255);
    return input;
}

function getSampleLabel(sample) {
    return Object.entries(sample.output).find(([, value]) => value === 1)?.[0] ?? "";
}

export function Classifier() {
    const canvasRef = useRef(null);
    const drawing = useRef(false);
    const net = useRef(null);
    const [label, setLabel] = useState("0");
    const [samples, setSamples] = useState([]);
    const [trained, setTrained] = useState(false);
    const [message, setMessage] = useState("Draw a digit, set its label and click Store.");

    const ctx = () => canvasRef.current.getContext("2d");

    const clear = () => {
        ctx().fillStyle = "white";
        ctx().fillRect(0, 0, CANVAS, CANVAS);
    };

    useEffect(clear, []);

    // --- drawing ---
    const pos = (e) => {
        const r = canvasRef.current.getBoundingClientRect();
        return [e.clientX - r.left, e.clientY - r.top];
    };
    const start = (e) => {
        drawing.current = true;
        const c = ctx();
        c.lineWidth = 14;
        c.lineCap = "round";
        c.lineJoin = "round";
        c.strokeStyle = "black";
        c.beginPath();
        c.moveTo(...pos(e));
    };
    const move = (e) => {
        if (!drawing.current) return;
        ctx().lineTo(...pos(e));
        ctx().stroke();
    };
    const stop = () => (drawing.current = false);

    // --- actions ---
    const store = () => {
        const input = canvasToInput(canvasRef.current);
        if (input === null) {
            setMessage("First draw a digit before storing a sample.");
            return;
        }

        const normalizedLabel = label.trim();
        if (!normalizedLabel) {
            setMessage("Enter a label before storing a sample.");
            return;
        }

        const labels = new Set(samples.map(getSampleLabel));
        labels.add(normalizedLabel);
        const newSample = {
            input,
            output: Object.fromEntries([...labels].map((itemLabel) => [itemLabel, itemLabel === normalizedLabel ? 1 : 0])),
        };

        setSamples((currentSamples) => {
            const normalizedCurrentSamples = currentSamples.map((sample) => {
                const currentLabel = getSampleLabel(sample);
                return {
                    input: sample.input,
                    output: Object.fromEntries([...labels].map((itemLabel) => [itemLabel, itemLabel === currentLabel ? 1 : 0])),
                };
            });
            return [...normalizedCurrentSamples, newSample];
        });
        setTrained(false);
        net.current = null;
        setMessage(`Stored sample labeled "${normalizedLabel}".`);
        clear();
    };

    const train = async () => {
        if (samples.length === 0) {
            setMessage("Store at least one sample before training.");
            return;
        }

        const labelCount = new Set(samples.map(getSampleLabel)).size;
        if (labelCount < 2) {
            setMessage("Store samples for at least two different labels.");
            return;
        }

        setTrained(false);
        setMessage("Training...");

        try {
            const classifier = new NeuralNetwork({
                hiddenLayers: [32, 16],
                activation: "sigmoid",
            });

            const stats = await classifier.trainAsync(samples, {
                iterations: 1000,
                errorThresh: 0.01,
                log: false,
            });

            net.current = classifier;
            setTrained(true);
            setMessage(`Training finished. Error: ${stats.error.toFixed(4)}. Draw a digit and click Run.`);
        } catch (error) {
            console.error("Could not train the classifier.", error);
            net.current = null;
            setTrained(false);
            setMessage("Training failed. Add more samples and try again.");
        }
    };

    const classify = () => {
        if (!net.current) {
            setMessage("Train the classifier first.");
            return;
        }

        const input = canvasToInput(canvasRef.current);
        if (input === null) {
            setMessage("Draw a digit before running the classifier.");
            return;
        }

        const result = net.current.run(input);
        const [predictedLabel, score] = Object.entries(result).reduce((best, current) => (current[1] > best[1] ? current : best), ["", -Infinity]);
        setMessage(`Prediction: ${predictedLabel} (${Math.round(score * 100)}%).`);
    };

    // count of stored samples per label
    const counts = samples.reduce((acc, s) => {
        const l = getSampleLabel(s);
        acc[l] = (acc[l] || 0) + 1;
        return acc;
    }, {});

    return (
        <Container className="py-4" style={{ maxWidth: 500 }}>
            <h1>AI Classifier</h1>

            <canvas ref={canvasRef} width={CANVAS} height={CANVAS} style={{ border: "1px solid #999", touchAction: "none", cursor: "crosshair" }} onPointerDown={start} onPointerMove={move} onPointerUp={stop} onPointerLeave={stop} />

            <div className="d-flex gap-2 my-2">
                <InputGroup style={{ width: 160 }}>
                    <InputGroup.Text>Label</InputGroup.Text>
                    <Form.Control value={label} onChange={(e) => setLabel(e.target.value)} />
                </InputGroup>
                <Button onClick={store}>Store</Button>
                <Button variant="secondary" onClick={clear}>
                    Clear
                </Button>
            </div>

            <div className="d-flex gap-2 my-2">
                <Button variant="warning" onClick={train}>
                    Train
                </Button>
                <Button variant="success" onClick={classify} disabled={!trained}>
                    Run (classify)
                </Button>
            </div>

            <p className="fs-5">{message}</p>
            <div>
                Samples:{" "}
                {Object.entries(counts).map(([l, n]) => (
                    <Badge key={l} bg="secondary" className="me-1">
                        {l}: {n}
                    </Badge>
                ))}
            </div>
        </Container>
    );
}
