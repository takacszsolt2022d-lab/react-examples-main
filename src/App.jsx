import { useMemo, useState } from "react";
import { Container, Nav, Navbar, NavDropdown } from "react-bootstrap";
import { BrowserRouter, Link, Route, Routes, useParams } from "react-router-dom";
import ReflexGame from "../componenets/reflexgame.jsx";
import { Classifier } from "../componenets/classifier.jsx";

import "./App.css";

function UseMemoExample() {
    const [selected, setSelected] = useState(0);
    const [other, setOther] = useState(0);
    const result = useMemo(() => selected * 2, [selected]);

    return (
        <main className="container py-4">
            <p>
                Selected: {selected}
                <br />
                Result: {result}
                <br />
                Other: {other}
            </p>

            <button className="btn btn-primary me-2" onClick={() => setSelected(1)}>
                1
            </button>
            <button className="btn btn-primary me-2" onClick={() => setSelected(2)}>
                2
            </button>
            <button className="btn btn-primary me-2" onClick={() => setSelected(3)}>
                3
            </button>
            <button className="btn btn-secondary" onClick={() => setOther(other + 1)}>
                Update other state
            </button>
        </main>
    );
}

function Customer() {
    const { name } = useParams();

    return (
        <main className="container py-4">
            <h1>Hello, {name}!</h1>
        </main>
    );
}

function App() {
    return (
        <BrowserRouter>
            <Navbar expand="lg" className="bg-body-secondary">
                <Container>
                    <Navbar.Brand as={Link} to="/">
                        ReactExamples
                    </Navbar.Brand>
                    <Navbar.Toggle aria-controls="react-examples-navbar-nav" />
                    <Navbar.Collapse id="react-examples-navbar-nav">
                        <Nav className="me-auto">
                            <NavDropdown title="React Hooks" id="react-examples-hooks-dropdown">
                                <NavDropdown.Item as={Link} to="/useMemo">
                                    useMemo
                                </NavDropdown.Item>
                                <NavDropdown.Item as={Link} to="/customer/Zsolt">
                                    useParams
                                </NavDropdown.Item>
                            </NavDropdown>
                            <Nav.Link as={Link} to="/reflexgame">
                                Reflex Game
                            </Nav.Link>
                            <Nav.Link as={Link} to="/classifier">
                                Classifier
                            </Nav.Link>
                        </Nav>
                    </Navbar.Collapse>
                </Container>
            </Navbar>

            <Routes>
                <Route path="/" element={<UseMemoExample />} />
                <Route path="/useMemo" element={<UseMemoExample />} />
                <Route path="/customer/:name" element={<Customer />} />
                <Route path="/reflexgame" element={<ReflexGame />} />
                <Route path="/classifier" element={<Classifier />} />
            </Routes>
        </BrowserRouter>
    );
}

export default App;
