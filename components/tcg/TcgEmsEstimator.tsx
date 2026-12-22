'use client'

import Link from 'next/link'
import { useState } from 'react'
import Bilingual from './Bilingual'
import { calculateEmsEstimate, COVERAGE_LINK, COUNTRY_LINK, FRANCE_STANDARD_DAYS, MAX_BOXES, POSTAGE_LINK, REVISED_RATE_LINK, TOKYO_DAYS_LINK, type EstimateProduct } from '@/lib/tcg/ems-estimate'

const yen = (value: number) => 'JPY ' + value.toLocaleString('en-US')
const jstToday = () => new Intl.DateTimeFormat('en-CA', {timeZone: 'Asia/Tokyo', year: 'numeric', month: '2-digit', day: '2-digit'}).format(new Date())

export default function TcgEmsEstimator({ products }: { products: EstimateProduct[] }) {
  const [items, setItems] = useState([{ code: products[0]?.code ?? '', quantity: '1', price: '' }])
  const [destination, setDestination] = useState('France')
  const [postal, setPostal] = useState('')
  const [shipDate, setShipDate] = useState('')
  const [packing, setPacking] = useState('500')
  const [extra, setExtra] = useState(false)
  const [now] = useState(jstToday)
  const result = calculateEmsEstimate(items.map(item => ({
    quantity: Number(item.quantity), unitPrice: products.find(p => p.code === item.code)?.unitPrice ?? Number(item.price),
  })), destination, postal.trim(), shipDate || now, Number(packing), extra)
  const edit = (i: number, changes: Partial<typeof items[number]>) => setItems(items.map((item, index) => index === i ? { ...item, ...changes } : item))
  const summary = items.map(item => ((products.find(p => p.code === item.code)?.label ?? 'Other TCG BOX') + ' × ' + item.quantity)).join('; ').slice(0, 350)
  const query = new URLSearchParams({ estimateProducts: summary, estimateDestination: destination === 'France' ? destination : '', estimateQuantity: result ? String(result.count) : '', estimatePostal: postal.trim().slice(0, 20) })

  return <section className="tcg-section" aria-labelledby="ems-heading">
    <h2 id="ems-heading"><Bilingual ja="商品・EMS送料込みの概算見積もり" en="Product & EMS Estimate" /></h2>
    <p><Bilingual ja="東京発・フランス本土（コルシカを含む）向けの概算です。他地域は個別にご案内します。" en="Estimate from Tokyo to metropolitan France, including Corsica. Ask for a quote for other destinations." /></p>
    <div className="tcg-form">
      {items.map((item, i) => {
        const listed = products.find(p => p.code === item.code)?.unitPrice
        return <fieldset key={i}>
          <legend><Bilingual ja={`商品 ${i + 1}`} en={`Item ${i + 1}`} /></legend>
          <div className="tcg-form-grid">
            <label className="tcg-field"><Bilingual ja="商品" en="Product" /><select value={item.code} onChange={event => edit(i, { code: event.target.value, price: '' })}>
              {products.map(p => <option key={p.code} value={p.code}>{p.label}</option>)}
              <option value="">その他 / Other TCG BOX</option>
            </select></label>
            <label className="tcg-field"><Bilingual ja="数量（BOX）" en="Quantity (BOX)" /><input type="number" inputMode="numeric" min={1} max={MAX_BOXES} value={item.quantity} onChange={event => edit(i, { quantity: event.target.value })} /></label>
            <label className="tcg-field"><Bilingual ja="提示済み単価（円）" en="Quoted price per BOX (JPY)" /><input type="number" inputMode="numeric" min={1} step={1} value={listed ?? item.price} readOnly={listed !== undefined} onChange={event => edit(i, { price: event.target.value })} /></label>
          </div>
          {items.length > 1 && <button type="button" className="tcg-text-link" onClick={() => setItems(items.filter((_, index) => index !== i))}>削除 / Remove</button>}
        </fieldset>
      })}
      {items.length < 8 && <button type="button" className="tcg-text-link" onClick={() => setItems([...items, { code: '', quantity: '1', price: '' }])}>商品を追加 / Add an item</button>}
      <div className="tcg-form-grid">
        <label className="tcg-field"><Bilingual ja="配送先" en="Destination" /><select value={destination} onChange={event => setDestination(event.target.value)}><option value="France">フランス本土 / Metropolitan France</option><option value="">その他 / Other destinations</option></select></label>
        <label className="tcg-field"><Bilingual ja="郵便番号" en="Postal code" /><input value={postal} onChange={event => setPostal(event.target.value)} maxLength={20} autoComplete="shipping postal-code" placeholder="30500" /></label>
        <label className="tcg-field"><Bilingual ja="発送予定日（任意）" en="Expected dispatch date (optional)" /><input type="date" value={shipDate} onChange={event => setShipDate(event.target.value)} /></label>
        <label className="tcg-field"><Bilingual ja="梱包材の見込み重量（g／梱包、初期値500g）" en="Estimated packaging (g per parcel; default 500 g)" /><input type="number" inputMode="numeric" min={1} max={2000} value={packing} onChange={event => setPacking(event.target.value)} /></label>
      </div>
      <label className="tcg-consent"><input type="checkbox" checked={extra} onChange={e => setExtra(e.target.checked)} /> <Bilingual ja="追加補償を見積もる（内容品の価格に応じて、上限200万円／梱包）" en="Estimate additional coverage (contents value, up to JPY 2,000,000 per parcel)" /></label>
      <div aria-live="polite">
        {!result ? <p>提示済み単価・数量・梱包重量を確認してください。 / Enter the quoted price, quantities and packing weight.</p> : <>
          <ul>
            <li>① 商品代金 / Products: {yen(result.productValue)}</li>
            <li>② 雪道の手数料 / YUKIMICHI handling: {yen(result.handling)}</li>
            <li>③ EMS送料 / EMS postage: {result.postage === null ? '要確認 / To be confirmed' : yen(result.postage)}</li>
            <li>追加補償料 / Additional coverage: {result.coverageFee === null ? '要確認 / To be confirmed' : yen(result.coverageFee)}</li>
            <li>国内発送手配費 / Local dispatch: {result.detail.length} × JPY 1,500 = {yen(result.dispatch)}</li>
          </ul>
          <p><strong>概算合計 / Estimated total: {result.total === null ? '個別見積もり / Request a quote' : yen(result.total)}</strong></p>
          {result.postage !== null && <p>日本郵便の標準日数：発送後{FRANCE_STANDARD_DAYS}日（保証なし） / Japan Post standard: {FRANCE_STANDARD_DAYS} days after dispatch, not guaranteed.</p>}
          <details><summary>梱包の内訳 / Parcel breakdown</summary>
            <ol>{result.detail.map((p, i) => <li key={i}>{p.boxes} BOX · {p.grams.toLocaleString('en-US')} g · {p.postage === null ? 'EMS: To be confirmed' : `EMS: ${yen(p.postage)} · Coverage: ${yen(p.requestedCoverage)}`}</li>)}</ol>
          </details>
          {result.postage !== null && result.detail.some(p => p.coverageShortfall) && <p>内容品代金を全額補償できない梱包があります。 / Coverage is below contents value for one or more parcels.</p>}
        </>}
      </div>
      <p>1BOX＝370g、1梱包は最大14BOX。メーカー未開封カートンとは異なります。価格・在庫・実測重量・EMS引受可否は正式見積もり時に確認します。輸入関税・VAT・現地通関費用は含みません。商業インボイスは希望により無料で作成します。</p>
      <p lang="en">370 g per BOX; up to 14 BOX per shipping parcel, not a factory-sealed case. Prices, stock, packed weight and EMS acceptance are confirmed in the formal quote. Import duties, VAT and local clearance fees are excluded. Commercial invoice available free on request.</p>
      <p>日本郵便 / Japan Post: <a href={result?.revised ? REVISED_RATE_LINK : POSTAGE_LINK}>料金 / Rates</a> · <a href={TOKYO_DAYS_LINK}>日数 / Transit</a> · <a href={COVERAGE_LINK}>補償 / Coverage</a> · <a href={COUNTRY_LINK}>差出可否 / Availability</a></p>
      <Link className="tcg-button" href={`/tcg/quote?${query}`}><Bilingual ja="正式見積もりを依頼する" en="Request a Formal Quote" /></Link>
    </div>
  </section>
}
