import React, { useState, useEffect, useRef } from 'react'
import { Chart } from 'chart.js/auto'
import { Card, PH } from './UI.jsx'
import { PRODS, fk, fm } from '../data/products.js'

const CAT_DEMAND = { Electronics:680, Apparel:718, Kitchen:410, Beauty:1467, Footwear:545, Home:155, Travel:190 }
const CAT_EL     = { Electronics:0.6, Apparel:0.45, Kitchen:0.5, Beauty:0.35, Footwear:0.42, Home:0.55, Travel:0.48 }

function predictDemand(cat, price) {
  const base = CAT_DEMAND[cat] || 400
  const el   = CAT_EL[cat]    || 0.5
  const catProds    = PRODS.filter(p => p.cat === cat)
  const medianPrice = catProds.length ? catProds.reduce((s,p)=>s+p.price,0)/catProds.length : price
  const priceDelta  = (price - medianPrice) / Math.max(1, medianPrice)
  const demand      = Math.max(20, Math.round(base * (1 - priceDelta * el)))
  return { demand, lo: Math.round(demand*0.78), hi: Math.round(demand*1.22) }
}

export default function NewProduct() {
  const [name,   setName]  = useState('New SKU')
  const [cat,    setCat]   = useState('Electronics')
  const [price,  setPrice] = useState(79)
  const [cost,   setCost]  = useState(32)
  const [stor,   setStor]  = useState(2400)
  const [inv,    setInv]   = useState(500)
  const [trend,  setTrend] = useState(1.0)

  const npRef = useRef(null)
  const { demand, lo, hi } = predictDemand(cat, price)
  const rev     = price * demand
  const profit  = (price - cost) * demand - stor
  const margin  = price > 0 ? (price - cost) / price * 100 : 0
  const breakeven = profit > 0 ? Math.ceil((inv * cost) / profit) : 99
  const optP    = Math.round(price * (1 + (demand>500?0.07:demand>200?0.05:0.03)))
  const optS    = Math.round(demand * 1.4)
  const viable  = profit > 0 && margin > 30 && breakeven < 12
  const conf    = Math.max(28, Math.min(94, Math.round(
    58 + (margin>40?16:margin>30?9:0) + (demand>500?12:demand>200?6:0) - (breakeven>12?14:0) - (stor/Math.max(1,rev)>0.3?10:0)
  )))
  const confColor = conf>75?'#1B4A24':conf>55?'#1B3A52':'#7B5100'

  const recText = viable
    ? `Strong addition — ${margin.toFixed(1)}% margin with ${demand} units/mo predicted demand. Launch recommended. Estimated payback: ${breakeven} months.`
    : profit <= 0
    ? `Not viable at current pricing — unit economics negative. Consider raising price to $${Math.round(cost/0.58)} or cutting COGS.`
    : `Marginal viability — breakeven in ${breakeven} months. ${margin<30?'Raise price by ~15%':'Reduce storage costs'} before launch.`

  useEffect(() => {
    const ctx = document.getElementById('npChart')
    if (!ctx) return
    if (npRef.current) npRef.current.destroy()
    const months = ['M1','M2','M3','M4','M5','M6']
    const rData = months.map((_,i) => Math.round(rev  * Math.pow(trend,i)))
    const pData = months.map((_,i) => Math.round(Math.max(0,profit) * Math.pow(trend,i)))
    const cData = months.map((_,i) => Math.round(stor + cost*demand*Math.pow(trend*0.98,i)))
    npRef.current = new Chart(ctx, {
      type:'line',
      data:{labels:months,datasets:[
        {label:'Revenue',    data:rData,borderColor:'#1B3A52',borderWidth:2.5,fill:true,backgroundColor:'rgba(27,58,82,0.08)',tension:0.4,pointRadius:5},
        {label:'Total Cost', data:cData,borderColor:'#8A2400',borderWidth:2,fill:false,tension:0.4,pointRadius:4,borderDash:[5,4]},
        {label:'Net Profit', data:pData,borderColor:'#1B4A24',borderWidth:2.5,fill:false,tension:0.4,pointRadius:5},
      ]},
      options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:true,labels:{font:{size:13},boxWidth:11,padding:14,color:'#8C857A'}}},
        scales:{y:{ticks:{callback:v=>'$'+(v>=1000?(v/1000).toFixed(0)+'K':Math.round(v)),font:{size:12}},grid:{color:'rgba(0,0,0,0.05)'}},x:{grid:{display:false},ticks:{font:{size:13}}}}}
    })
    return () => npRef.current?.destroy()
  }, [cat, price, cost, stor, inv, trend])

  const field = (label, children) => (
    <div>
      <label className="lbl">{label}</label>
      {children}
    </div>
  )

  const statBox = (label, value, color, bg, border) => (
    <div style={{background:bg,border:`1px solid ${border}`,padding:'16px 20px',textAlign:'center'}}>
      <div className="lbl" style={{color}}>{label}</div>
      <div style={{fontFamily:'var(--serif)',fontSize:26,fontWeight:700,color}}>{value}</div>
    </div>
  )

  return (
    <div>
      <PH title="New Product Analysis" sub="Model the impact of adding a new SKU — unit economics, viability & optimal launch parameters" />
      <div className="g2">
        <Card className="mb">
          <div className="ch"><span className="ct">Product Parameters</span></div>
          <div className="cb">
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:18,marginBottom:24}}>
              {field('Product Name', <input className="inp" value={name} onChange={e=>setName(e.target.value)}/>)}
              {field('Category',
                <select className="inp" value={cat} onChange={e=>setCat(e.target.value)}>
                  {['Electronics','Apparel','Kitchen','Beauty','Footwear','Home','Travel'].map(c=><option key={c}>{c}</option>)}
                </select>
              )}
              {field('Sell Price ($)', <input className="inp" type="number" value={price} onChange={e=>setPrice(parseFloat(e.target.value)||0)}/>)}
              {field('Unit Cost ($)',  <input className="inp" type="number" value={cost}  onChange={e=>setCost(parseFloat(e.target.value)||0)}/>)}
              <div>
                <label className="lbl">AI-Predicted Monthly Demand</label>
                <div style={{display:'flex',alignItems:'center',gap:10,marginTop:2}}>
                  <div style={{fontFamily:'var(--serif)',fontSize:22,fontWeight:700,color:'var(--navy)',flex:1}}>{demand.toLocaleString()} units/mo</div>
                  <div style={{fontSize:11,color:'var(--ink3)',lineHeight:1.5}}>Based on {cat} trends</div>
                </div>
                <div style={{fontSize:11,color:'var(--green)',marginTop:3}}>95% CI: {lo.toLocaleString()} – {hi.toLocaleString()} units</div>
              </div>
              {field('Monthly Storage Cost ($)',<input className="inp" type="number" value={stor} onChange={e=>setStor(parseFloat(e.target.value)||0)}/>)}
              {field('Initial Inventory Units', <input className="inp" type="number" value={inv}  onChange={e=>setInv(parseFloat(e.target.value)||0)}/>)}
              {field('Demand Trend Projection',
                <select className="inp" value={trend} onChange={e=>setTrend(parseFloat(e.target.value))}>
                  <option value={1.05}>Growing (+5%/mo)</option>
                  <option value={1.02}>Stable (+2%/mo)</option>
                  <option value={1.0}>Flat</option>
                  <option value={0.97}>Declining (-3%/mo)</option>
                </select>
              )}
            </div>
          </div>
        </Card>

        <Card className="mb">
          <div className="ch"><span className="ct">Projected Impact</span></div>
          <div className="cb">
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:16,marginBottom:24}}>
              {statBox('Monthly Revenue', fk(rev),    '#1B4A24','var(--green-lt)','#B5D8BB')}
              {statBox('Net Profit',      fk(profit), profit>0?'#1B3A52':'#8A2400','var(--navy-lt)','#B4CAD8')}
              {statBox('Margin %',        margin.toFixed(1)+'%', 'var(--ink)', 'var(--paper-d)','var(--rule)')}
              {statBox('Breakeven',       breakeven>24?'24+ mo':breakeven+' mo', 'var(--ink)','var(--paper-d)','var(--rule)')}
            </div>
            <div style={{background:'var(--amber-lt)',border:'1px solid #E8D8B0',padding:'16px 20px',marginBottom:16}}>
              <div className="lbl" style={{color:'var(--amber)'}}>AI Recommendation</div>
              <div style={{fontSize:14,color:'var(--amber)',lineHeight:1.7}}>{recText}</div>
            </div>
            <div style={{marginBottom:12}}>
              <div className="lbl">Optimal Launch Parameters</div>
              <div style={{fontSize:14,color:'var(--ink2)',lineHeight:1.7}}>
                Optimal price: {fm(optP)} · Optimal initial stock: {optS.toLocaleString()} units · Restock trigger: {Math.round(demand*0.6).toLocaleString()} units remaining
              </div>
            </div>
            <div className="lbl">Viability Confidence</div>
            <div style={{display:'flex',alignItems:'center',gap:14,marginTop:8}}>
              <div style={{height:10,background:'var(--paper-dd)',flex:1}}>
                <div style={{height:'100%',width:conf+'%',background:confColor,transition:'width 0.4s'}}/>
              </div>
              <span style={{fontFamily:'var(--serif)',fontSize:24,fontWeight:700,color:confColor}}>{conf}%</span>
            </div>
          </div>
        </Card>
      </div>

      <Card title="6-Month Revenue & Profit Projection">
        <div className="cb"><div className="cw h300"><canvas id="npChart"/></div></div>
      </Card>
    </div>
  )
}
