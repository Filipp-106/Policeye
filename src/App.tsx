import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from './components/AppShell'
import { Landing } from './pages/Landing'
import { Placeholder } from './pages/Placeholder'
import { DemoStateProvider } from './state/DemoState'

/**
 * HashRouter keeps the route after "#" (e.g. .../Policeye/#/dashboard),
 * so refreshing any page works on GitHub Pages without server configuration.
 */
export default function App() {
  return (
    <DemoStateProvider>
      <HashRouter>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route element={<AppShell />}>
            <Route path="/upload" element={<Placeholder number="01" label="Get to know" title="Start with the documents you choose." milestone={6} />} />
            <Route path="/connect" element={<Placeholder number="01" label="Connect" title="Connect once. We keep watching." milestone={5} />} />
            <Route path="/dashboard" element={<Placeholder number="02" label="Quantify" title="Every risk in CHF." milestone={2} />} />
            <Route path="/treat" element={<Placeholder number="03" label="Treat" title="Close the gap – or insure it." milestone={3} />} />
            <Route path="/risks/:riskId" element={<Placeholder number="03" label="Treat" title="Risk detail" milestone={3} />} />
            <Route path="/price" element={<Placeholder number="04" label="Price" title="Fair prices, every commission disclosed." milestone={4} />} />
            <Route path="/monitor" element={<Placeholder number="05" label="Monitor" title="We keep watching." milestone={5} />} />
            <Route path="/report" element={<Placeholder number="06" label="Report" title="One click, one risk report." milestone={7} />} />
            <Route path="/plans" element={<Placeholder label="Plans & pricing" title="Professional risk management at SME prices." milestone={7} />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </HashRouter>
    </DemoStateProvider>
  )
}
