/** The six steps of the solution slide. Each screen belongs to one step. */
export const STEPS = [
  { number: '01', label: 'Connect', to: '/connect', match: ['/connect', '/upload'] },
  { number: '02', label: 'Quantify', to: '/dashboard', match: ['/dashboard'] },
  { number: '03', label: 'Treat', to: '/treat', match: ['/treat', '/risks'] },
  { number: '04', label: 'Price', to: '/price', match: ['/price'] },
  { number: '05', label: 'Monitor', to: '/monitor', match: ['/monitor'] },
  { number: '06', label: 'Report', to: '/report', match: ['/report'] },
] as const
