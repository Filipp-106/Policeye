/**
 * Builds the data context the risk engine works on.
 * - Connected mode: values from bexio, payroll, Microsoft 365 and policies (seed data),
 *   plus the simulated change if it was applied.
 * - "Get to know" mode: values the (simulated) AI extracted from the uploaded documents,
 *   as edited by the user, and benchmark estimates for what the documents do not contain.
 * Every value carries its source, so the UI can show where each number comes from.
 */
import { riskModel } from '../config/riskModel'
import { bexio, company, extraction, getPolicy, it, payroll, simulatedChange } from '../data'
import type { DemoState, ExtractedField } from '../types'
import { formatNumber, parseIsoDate, parseSwissNumber } from './format'
import type { Input, InputFormat, Source } from './types'

export interface DataContext {
  mode: 'getToKnow' | 'connected'
  changeSimulated: boolean
  nogaDivision: string
  headcount: Input & { value: number }
  headcountBefore: number
  revenue: Input & { value: number }
  grossMarginRate: Input & { value: number }
  annualPayroll: Input & { value: number }
  declaredPayroll: Input & { value: number }
  declaredHeadcount: Input & { value: number }
  newHireMonthlySalary: Input & { value: number }
  stockValue: Input & { value: number }
  stockValueBefore: number
  stockSumInsured: Input & { value: number }
  machinerySumInsured: Input & { value: number }
  currentPropertyPremium: Input & { value: number }
  cncProductionShare: Input & { value: number }
  hasBiCover: boolean
  biCoverSource: Source
  hasCyberCover: boolean
  cyberCoverSource: Source
  /** null = unknown ("Get to know" mode) */
  it: {
    mfaAccounts: number | null
    mfaEnabled: number | null
    backupsTested: boolean | null
    unsupportedSystems: boolean | null
    webshop: boolean | null
  }
  /** Only available with connected bexio. */
  supplierPayments: (Input & { value: number }) | null
  sameApproverAndPayer: boolean | null
  top3CustomerShare: (Input & { value: number }) | null
  grossProfitFromBexio: number | null
  customerRecords: number | null
  privacyNotice: boolean | null
  renewalDate: string
  noticeDeadline: string | null
}

const src = (kind: Source['kind'], label: string): Source => ({ kind, label })

function num(label: string, value: number, format: InputFormat, source: Source): Input & { value: number } {
  return { label, value, format, source }
}

export const MODEL_SOURCE: Source = src('model', 'Risk model (config)')

export function buildContext(state: DemoState): DataContext | null {
  if (state.mode === 'connected') return connectedContext(state.changeSimulated)
  if (state.mode === 'getToKnow') return getToKnowContext(state.extraction, state.uploadedFiles.map((f) => f.name))
  return null
}

/* ----------------------------------------------------------------- Connected */

function connectedContext(changeSimulated: boolean): DataContext {
  const property = getPolicy('property')
  const ktg = getPolicy('ktg')
  const uvg = getPolicy('uvg')
  const stockItem = property.sumsInsured?.find((s) => s.item.startsWith('Stock'))
  const machineryItem = property.sumsInsured?.find((s) => s.item.startsWith('Machinery'))
  const inventory = bexio.accounts.find((a) => a.number === '1200')!
  const cnc = bexio.fixedAssets[0]

  const newHires = changeSimulated ? simulatedChange.newHires : 0
  const salaryYear = payroll.averageMonthlySalaryNewHires * payroll.salariesPerYear
  const headcount = payroll.headcount + newHires
  const annualPayroll = payroll.annualPayroll + newHires * salaryYear
  const stockValue = changeSimulated ? inventory.balance * (1 + simulatedChange.inventoryGrowth) : inventory.balance

  const payrollSrc = src('payroll', changeSimulated ? `Payroll (Swissdec) · incl. ${newHires} new hires` : 'Payroll (Swissdec)')
  const stockSrc = src(
    'bexio',
    changeSimulated
      ? `bexio · account 1200 Inventory (+${formatNumber(simulatedChange.inventoryGrowth * 100)}%)`
      : 'bexio · account 1200 Inventory',
  )

  return {
    mode: 'connected',
    changeSimulated,
    nogaDivision: company.nogaDivision,
    headcount: num('Employees', headcount, 'number', payrollSrc),
    headcountBefore: payroll.headcount,
    revenue: num('Revenue (12 months)', bexio.incomeStatement.revenue, 'chf', src('bexio', 'bexio · income statement')),
    grossMarginRate: num(
      'Gross margin',
      bexio.incomeStatement.grossProfit / bexio.incomeStatement.revenue,
      'pct',
      src('bexio', 'bexio · revenue minus materials and subcontractors'),
    ),
    annualPayroll: num('Annual payroll', annualPayroll, 'chf', payrollSrc),
    declaredPayroll: num(
      'Declared payroll (UVG and KTG)',
      ktg.declaredPayroll ?? 0,
      'chf',
      src('policies', `KTG ${ktg.policyNumber} · Suva ${uvg.policyNumber}`),
    ),
    declaredHeadcount: num('Insured persons (KTG)', ktg.declaredHeadcount ?? 0, 'number', src('policies', `KTG ${ktg.policyNumber}`)),
    newHireMonthlySalary: num(
      'Monthly salary of a new employee',
      payroll.averageMonthlySalaryNewHires,
      'chf',
      src('payroll', 'Payroll (Swissdec) · average of new hires'),
    ),
    stockValue: num('Stock value today', stockValue, 'chf', stockSrc),
    stockValueBefore: inventory.balance,
    stockSumInsured: num('Stock sum insured', stockItem?.amount ?? 0, 'chf', src('policies', `Policy ${property.policyNumber} (${property.insurer})`)),
    machinerySumInsured: num('Machinery sum insured', machineryItem?.amount ?? 0, 'chf', src('policies', `Policy ${property.policyNumber}`)),
    currentPropertyPremium: num('Current property premium', property.premium, 'chf', src('policies', `Policy ${property.policyNumber}`)),
    cncProductionShare: num('Share of production on the CNC machine', cnc.productionShare ?? 0.7, 'pct', src('bexio', 'bexio · fixed assets and job costing')),
    hasBiCover: false,
    biCoverSource: src('policies', 'All 4 policies: no business interruption cover'),
    hasCyberCover: false,
    cyberCoverSource: src('policies', `No cyber policy; ${property.policyNumber} excludes cyber events`),
    it: {
      mfaAccounts: it.m365.accounts,
      mfaEnabled: it.m365.mfaEnabled,
      backupsTested: it.backups.lastRestoreTest !== null,
      unsupportedSystems: it.devices.some((d) => !d.supported),
      webshop: true,
    },
    supplierPayments: num('Supplier payments (12 months)', bexio.supplierPayments.volume12m, 'chf', src('bexio', 'bexio · supplier payments')),
    sameApproverAndPayer: bexio.supplierPayments.sameUserShare === 1,
    top3CustomerShare: num('Revenue share of top 3 customers', bexio.customers.top3Share, 'pct', src('bexio', 'bexio · customer revenue')),
    grossProfitFromBexio: bexio.incomeStatement.grossProfit,
    customerRecords: it.webshop.customerRecords,
    privacyNotice: it.webshop.privacyNotice,
    renewalDate: property.renewalDate,
    noticeDeadline: property.noticeDeadline ?? null,
  }
}

/* -------------------------------------------------------------- Get to know */

function getToKnowContext(fields: ExtractedField[] | null, uploadedNames: string[]): DataContext {
  const e = riskModel.estimates
  const docName = (documentId: string) => {
    const idx = extraction.documents.findIndex((d) => d.id === documentId)
    if (idx < 0) return 'your documents'
    // Uploaded files map to the prepared documents in order (any file works in the prototype).
    return uploadedNames.length ? uploadedNames[idx % uploadedNames.length] : extraction.documents[idx].sampleFile
  }
  const field = (id: string) => {
    const edited = fields?.find((f) => f.id === id)
    const prepared = extraction.fields.find((f) => f.id === id)!
    return { value: edited?.value ?? prepared.value, prepared, edited: edited ? edited.value !== edited.originalValue : false }
  }
  const fieldSource = (id: string): Source => {
    const f = field(id)
    if (f.prepared.needsConfirmation) return src('user', 'Confirmed by you')
    const label = `${docName(f.prepared.documentId)}${f.prepared.page ? `, p. ${f.prepared.page}` : ''}`
    return src(f.edited ? 'user' : 'document', f.edited ? `${label} · edited by you` : label)
  }
  const numField = (id: string) => {
    const f = field(id)
    return parseSwissNumber(f.value) ?? parseSwissNumber(f.prepared.value) ?? 0
  }
  const toIso = (swiss: string) => {
    const m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(swiss.trim())
    if (!m) return swiss
    return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`
  }

  const headcount = Math.max(1, Math.round(numField('currentHeadcount')))
  const revenue = headcount * e.revenuePerEmployee
  const biText = field('biCover').value.toLowerCase()
  const hasBiCover = !/(not|nicht|none|no\b|kein)/.test(biText) && biText.trim() !== ''
  const exclusions = field('propertyExclusions').value.toLowerCase()
  const renewalIso = toIso(field('renewalDate').value)
  const renewal = parseIsoDate(renewalIso)
  const notice = renewal ? new Date(renewal.getFullYear(), renewal.getMonth() - 3, renewal.getDate()) : null
  const noticeIso = notice
    ? `${notice.getFullYear()}-${String(notice.getMonth() + 1).padStart(2, '0')}-${String(notice.getDate()).padStart(2, '0')}`
    : null
  const estimate = (label: string) => src('estimate', label)
  const stockValue = numField('stockValue')

  return {
    mode: 'getToKnow',
    changeSimulated: false,
    nogaDivision: company.nogaDivision,
    headcount: num('Employees', headcount, 'number', fieldSource('currentHeadcount')),
    headcountBefore: headcount,
    revenue: num(
      'Revenue (estimate)',
      revenue,
      'chf',
      estimate(`Estimate: ${headcount} employees × CHF ${formatNumber(e.revenuePerEmployee)} (carpentry benchmark)`),
    ),
    grossMarginRate: num('Gross margin (estimate)', e.grossMarginRate, 'pct', estimate('Estimate: carpentry benchmark')),
    annualPayroll: num(
      'Annual payroll (estimate)',
      headcount * e.averageAnnualSalary,
      'chf',
      estimate(`Estimate: ${headcount} employees × CHF ${formatNumber(e.averageAnnualSalary)}`),
    ),
    declaredPayroll: num('Declared payroll (UVG and KTG)', numField('declaredPayroll'), 'chf', fieldSource('declaredPayroll')),
    declaredHeadcount: num('Insured persons (KTG)', Math.round(numField('declaredHeadcount')), 'number', fieldSource('declaredHeadcount')),
    newHireMonthlySalary: num('Monthly salary of a new employee (estimate)', e.newHireMonthlySalary, 'chf', estimate('Estimate: carpentry wage level')),
    stockValue: num('Stock value today', stockValue, 'chf', fieldSource('stockValue')),
    stockValueBefore: stockValue,
    stockSumInsured: num('Stock sum insured', numField('stockSumInsured'), 'chf', fieldSource('stockSumInsured')),
    machinerySumInsured: num('Machinery sum insured', numField('machinerySumInsured'), 'chf', fieldSource('machinerySumInsured')),
    currentPropertyPremium: num('Current property premium', getPolicy('property').premium, 'chf', fieldSource('stockSumInsured')),
    cncProductionShare: num('Share of production on the CNC machine (estimate)', 0.7, 'pct', estimate('Estimate: one CNC machine found in the inventory list')),
    hasBiCover,
    biCoverSource: fieldSource('biCover'),
    // No cyber policy among the uploaded documents; the property policy usually excludes cyber events.
    hasCyberCover: false,
    cyberCoverSource: exclusions.includes('cyber')
      ? fieldSource('propertyExclusions')
      : src('document', 'No cyber policy among your documents'),
    it: { mfaAccounts: null, mfaEnabled: null, backupsTested: null, unsupportedSystems: null, webshop: null },
    supplierPayments: null,
    sameApproverAndPayer: null,
    top3CustomerShare: null,
    grossProfitFromBexio: null,
    customerRecords: null,
    privacyNotice: null,
    renewalDate: renewalIso,
    noticeDeadline: noticeIso,
  }
}
