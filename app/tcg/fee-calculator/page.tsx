import TcgPageHeading from '@/components/tcg/TcgPageHeading'
import TcgFeeCalculator from '@/components/tcg/TcgFeeCalculator'
import TcgEmsEstimator from '@/components/tcg/TcgEmsEstimator'
import type { EstimateProduct } from '@/lib/tcg/ems-estimate'
import { tcgMetadata } from '@/lib/tcg/metadata'

export const metadata = tcgMetadata('手数料シミュレーション / Fee Calculator',
  '商品代金1万円から500万円までのTCG取扱手数料を累進方式で概算。Estimate progressive TCG handling fees for product values from JPY 10,000 to JPY 5,000,000.',
  '/tcg/fee-calculator')

const initialProducts: EstimateProduct[] = [
  { code: 'M7', label: 'M7 ハドウシーカー / Aura Seeker' },
  { code: 'M6', label: 'M6 ストームエメラルダ / Storm Emeralda' },
]

// Only prices explicitly approved for buyer display belong here, never supplier data.
function buyerPrices() {
  let approved: Record<string, unknown> = {}
  try {
    const value: unknown = JSON.parse(process.env.TCG_ESTIMATOR_APPROVED_PUBLIC_PRICES_JSON || '{}')
    if (value && typeof value === 'object' && !Array.isArray(value)) approved = value as Record<string, unknown>
  } catch { /* invalid config falls back to quoted price input */ }
  return initialProducts.map(product => {
    const price = approved[product.code]
    return typeof price === 'number' && Number.isSafeInteger(price) && price > 0 && price <= 5_000_000
      ? { ...product, unitPrice: price } : product
  })
}

export default function TcgFeeCalculatorPage() {
  return <>
    <TcgPageHeading ja="手数料シミュレーション" en="Fee Calculator" />
    <TcgEmsEstimator products={buyerPrices()} />
    <TcgFeeCalculator />
  </>
}
