import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from './components/AppShell'
import { ReportWatcher } from './components/report/ReportWatcher'
import { Connect } from './pages/Connect'
import { Dashboard } from './pages/Dashboard'
import { Landing } from './pages/Landing'
import { Monitor } from './pages/Monitor'
import { Plans } from './pages/Plans'
import { Price } from './pages/Price'
import { Report } from './pages/Report'
import { RiskDetail } from './pages/RiskDetail'
import { TreatRedirect } from './pages/TreatRedirect'
import { Upload } from './pages/Upload'
import { Verify } from './pages/Verify'
import { DemoStateProvider } from './state/DemoState'

/**
 * HashRouter keeps the route after "#" (e.g. .../Policeye/#/dashboard),
 * so refreshing any page works on GitHub Pages without server configuration.
 */
export default function App() {
  return (
    <DemoStateProvider>
      <ReportWatcher />
      <HashRouter>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/verify/:reportId" element={<Verify />} />
          <Route element={<AppShell />}>
            <Route path="/upload" element={<Upload />} />
            <Route path="/connect" element={<Connect />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/treat" element={<TreatRedirect />} />
            <Route path="/risks/:riskId" element={<RiskDetail />} />
            <Route path="/price" element={<Price />} />
            <Route path="/monitor" element={<Monitor />} />
            <Route path="/report" element={<Report />} />
            <Route path="/plans" element={<Plans />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </HashRouter>
    </DemoStateProvider>
  )
}
