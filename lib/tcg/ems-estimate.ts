import { calculateExactTcgFee, TCG_FEE_MAX_VALUE } from './fees'

export const BOX_WEIGHT_G = 370
export const BOXES_PER_PARCEL = 14
export const LOCAL_DISPATCH_JPY = 1500
export const MAX_BOXES = 140
export const POSTAL_RATE_CHANGE = '2027-02-01'
export const FRANCE_STANDARD_DAYS = 6
export const POSTAGE_LINK = 'https://www.post.japanpost.jp/send/oversea/charge/list-ems/zone3.html'
export const REVISED_RATE_LINK = 'https://www.post.japanpost.jp/service/send/oversea/information/fee_revision_2027/charges.pdf'
export const TOKYO_DAYS_LINK = 'https://www.post.japanpost.jp/send/oversea/date/ems/tokyo.html'
export const COVERAGE_LINK = 'https://www.post.japanpost.jp/service/send/oversea/list/delivery/ems/damage.html'
export const COUNTRY_LINK = 'https://www.post.japanpost.jp/service/send/oversea/information/overview.html'

const currentRates = [
  [500,3150], [600,3400], [700,3650], [800,3900], [900,4150], [1000,4400], [1250,5000],
  [1500,5550], [1750,6150], [2000,6700], [2500,7750], [3000,8800], [3500,9850],
  [4000,10900], [4500,11950], [5000,13000], [5500,14050], [6000,15100], [7000,17200], [8000,19300],
]
const revisedRates = [5100,7700,10100,12500,14900,17600,20050,22500].map((rate, i) => [(i + 1) * 1000, rate])

export type EstimateLine = { quantity: number; unitPrice: number }
export type EstimateProduct = { code: string; label: string; unitPrice?: number }

export function calculateEmsEstimate(lines: EstimateLine[], destination: string, postal: string, shipDate: string, packingG: number, extraCoverage: boolean) {
  const count = lines.reduce((n, line) => n + line.quantity, 0)
  const productValue = lines.reduce((n, line) => n + line.quantity * line.unitPrice, 0)
  const date = new Date(shipDate + 'T00:00:00Z')
  if (!lines.length || !Number.isSafeInteger(count) || count < 1 || count > MAX_BOXES ||
      lines.some(({quantity, unitPrice}) => !Number.isSafeInteger(quantity) || quantity < 1 || !Number.isSafeInteger(unitPrice) || unitPrice < 1) ||
      !Number.isSafeInteger(productValue) || productValue > TCG_FEE_MAX_VALUE ||
      !Number.isSafeInteger(packingG) || packingG < 1 || packingG > 2000 ||
      !/^\d{4}-\d{2}-\d{2}$/.test(shipDate) || Number.isNaN(date.getTime()) || !date.toISOString().startsWith(shipDate)) return null
  const domestic = destination === 'France' && /^\d{5}$/.test(postal) && Number(postal.slice(0, 2)) >= 1 && Number(postal.slice(0, 2)) <= 95
  const revised = shipDate >= POSTAL_RATE_CHANGE
  const rates = revised ? revisedRates : currentRates
  const parcels = lines.flatMap(({ quantity, unitPrice }) => Array<number>(quantity).fill(unitPrice))
  const detail = Array.from({length: Math.ceil(count / BOXES_PER_PARCEL)}, (_, i) => {
    const values = parcels.slice(i * BOXES_PER_PARCEL, (i + 1) * BOXES_PER_PARCEL)
    const value = values.reduce((sum, v) => sum + v, 0)
    const grams = values.length * BOX_WEIGHT_G + packingG
    const postage = domestic ? rates.find(([limit]) => limit >= grams)?.[1] ?? null : null
    const requestedCoverage = Math.min(value, extraCoverage ? 2_000_000 : 20_000)
    const coverageFee = Math.ceil(Math.max(0, requestedCoverage - 20_000) / 20_000) * (revised ? 60 : 50)
    return { boxes: values.length, value, grams, postage, requestedCoverage, coverageFee, coverageShortfall: value > requestedCoverage }
  })
  const handling = calculateExactTcgFee(productValue).handlingFee
  const dispatch = detail.length * LOCAL_DISPATCH_JPY
  const postage = domestic && detail.every(p => p.postage !== null) ? detail.reduce((sum, p) => sum + (p.postage ?? 0), 0) : null
  const coverageFee = postage === null ? null : detail.reduce((sum, p) => sum + p.coverageFee, 0)
  const total = postage === null || coverageFee === null ? null : productValue + handling + dispatch + postage + coverageFee
  return { detail, count, productValue, handling, dispatch, postage, coverageFee, total, revised }
}
