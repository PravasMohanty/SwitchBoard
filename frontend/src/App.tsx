import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { GatewayProvider } from './context/GatewayContext'
import { Docs } from './pages/Docs/Docs'
import { Evaluations } from './pages/Evaluations/Evaluations'
import { Home } from './pages/Home/Home'
import { Models } from './pages/Models/Models'
import { Overview } from './pages/Overview/Overview'
import { Playground } from './pages/Playground/Playground'

function App() {
  return (
    <GatewayProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/overview" element={<Overview />} />
          <Route path="/dashboard" element={<Navigate to="/overview" replace />} />
          <Route path="/playground" element={<Playground />} />
          <Route path="/models" element={<Models />} />
          <Route path="/evaluations" element={<Evaluations />} />
          <Route path="/docs" element={<Docs />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </GatewayProvider>
  )
}

export default App
