import React from 'react'
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import Login from './pages/Login';
import Signup from './pages/Signup';
import Dashboard from './pages/Dashboard';
import TransferWizard from './pages/TransferWizard';
import Downloads from './pages/Downloads';

function App() {
    return (
        <Router>
            <div className="min-h-screen bg-gray-100">
                <div className="container mx-auto p-4">
                    <h1 className="text-3xl font-bold mb-4">Database Transfer Tool</h1>
                    <Routes>
                        <Route path="/" element={<Login />} />
                        <Route path="/signup" element={<Signup />} />
                        <Route path="/dashboard" element={<Dashboard />} />
                        <Route path="/transfer/new" element={<TransferWizard />} />
                        <Route path="/downloads" element={<Downloads />} />
                    </Routes>
                </div>
            </div>
        </Router>
    )
}

export default App
