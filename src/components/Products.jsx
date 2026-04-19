import React, { useState, useEffect, useRef, useCallback } from 'react'
import { Chart } from 'chart.js/auto'
import { Card, PH, Tag } from './UI.jsx'
import { pft, mgn, rsk, srat, optPrice, optStock, wks, fk, fm, MONTHS, ELASTICITY } from '../data/products.js'

function useChart(id, builder, deps) {
  const ref = useRef(null)
  useEffect(() => {
    const ctx = document.getElementById(id)
    if (!ctx) return
    if (ref.current) ref.current.destroy()
    ref.current = builder(ctx)
    return () => { if (ref.current) ref.current.destroy() }
  }, deps)
}

export default function Products({ prods, curMonthIdx, onNav }) {
  const [selId, setSelId] = useState(prods[0]?.id || 'A')
  const p = prods.find(x => x.id === selId) || prods[0]

  const pr = pft(p), m = mgn(p), r = rsk(p), s = srat(p)
  const op = optPrice(p), os = optStock(p)
  const priceDiff = op - p.price
  const stockDiff = os - p.inv
  const weeksLeft = parseFloat(wks(p))
  const restockIn = Math.max(0, weeksLeft - 2).toFixed(0)
  const restockMsg = r > 65 ? 'Order immediately — stockout imminent'
    : restockIn === '0' ? 'Order within 1 week'
    : `Order in ~${restockIn} weeks`
  const rc = r > 65 ? '#8A2400' : r > 40 ? '#7B5100' : '#1B4A24'

  let leakText = ''
  if (s > 22) leakText += `Storage consuming ${s}% of revenue (threshold: 20%). Reducing to ${os} units saves ~${fk(p.storage * 0.28)}/mo. `
  if (m < 38) leakText += `Margin at ${Math.round(m)}% below optimal. Pricing at ${fm(op)} could add +${fk(Math.abs(priceDiff) * p.demand * 0.65)}/mo. `
  if (r > 60) leakText += `Stockout risk at ${r}% — ${restockMsg.toLowerCase()}. `
  if (!leakText) leakText = `SKU is well-optimized. Margin ${Math.round(m)}% is healthy. Maintain stock at ~${os.toLocaleString()} units.`

  const badgeType = pr < 0 ? 'r' : s > 30 ? 'a' : m > 55 ? 'g' : 'b'
  const badgeText = pr < 0 ? 'Loss-Making' : s > 30 ? 'Storage Heavy' : m > 55 ? 'High Margin' : 'Stable'

  const mIdxs = [-2,-1,0,1,2,3].map(d => curMonthIdx+d).filter(i => i>=0 && i<=17)
  const tL = mIdxs.map(i => { const yr=2025+Math.floor(i/12); return MONTHS[i%12]+(i>=12?' '+yr:'') })

  useChart('detBarChart', ctx => {
    const rev=p.price*p.demand, cogs=p.cost*p.demand
    return new Chart(ctx, {
      type:'bar',
      data:{labels:['Revenue','COGS','Storage','Net Profit'],datasets:[
        {data:[rev,cogs,p.storage,Math.max(pr,0)],backgroundColor:['#1B3A52','#8A2400','#7B5100','#1B4A24'],borderRadius:0,borderSkipped:false},
        {data:[0,0,0,pr<0?Math.abs(pr):0],backgroundColor:['transparent','transparent','transparent','rgba(138,36,0,0.7)'],borderRadius:0,borderSkipped:false},
      ]},
      options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false},tooltip:{callbacks:{label:c=>'$'+Math.round(c.raw).toLocaleString()}}},
        scales:{y:{ticks:{callback:v=>'$'+(v/1000).toFixed(0)+'K',font:{size:13}},grid:{color:'rgba(0,0,0,0.05)'}},x:{grid:{display:false},ticks:{font:{size:13}}}}}
    })
  }, [selId, curMonthIdx])

  useChart('detLineChart', ctx => {
    const basePft = pft(prods.find(x=>x.id===p.id)||p)
    const ld = mIdxs.map(i => Math.round(basePft * (1 + (i-curMonthIdx)*0.022)))
    const ldOpt = ld.map(v => Math.round(v * 1.12))
    return new Chart(ctx, {
      type:'line',
      data:{labels:tL,datasets:[
        {label:'Actual Profit',data:ld,borderColor:'#1B3A52',borderWidth:2.5,fill:true,backgroundColor:'rgba(27,58,82,0.08)',tension:0.4,pointRadius:5,pointBackgroundColor:'#1B3A52'},
        {label:'Optimal (if repriced)',data:ldOpt,borderColor:'#1B4A24',borderWidth:2,borderDash:[5,4],fill:false,tension:0.4,pointRadius:3},
      ]},
      options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:true,labels:{font:{size:12},boxWidth:11,padding:12,color:'#8C857A'}}},
        scales:{y:{ticks:{callback:v=>'$'+(v/1000).toFixed(0)+'K',font:{size:12}},grid:{color:'rgba(0,0,0,0.05)'}},x:{grid:{display:false},ticks:{font:{size:12}}}}}
    })
  }, [selId, curMonthIdx])

  useChart('detEconChart', ctx => new Chart(ctx, {
    type:'bar',
    data:{labels:['Sell Price','Unit Cost','Unit Profit'],datasets:[{data:[p.price,p.cost,p.price-p.cost],backgroundColor:['#1B3A52','#8A2400','#1B4A24'],borderRadius:0,borderSkipped:false}]},
    options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false},tooltip:{callbacks:{label:c=>'$'+c.raw}}},
      scales:{y:{ticks:{callback:v=>'$'+v,font:{size:13}},grid:{color:'rgba(0,0,0,0.05)'}},x:{grid:{display:false},ticks:{font:{size:13}}}}}
  }), [selId])

  const stat = (label, value, color) => (
    <div>
      <div style={{fontSize:9,textTransform:'uppercase',letterSpacing:'0.13em',color:'var(--ink3)',marginBottom:4}}>{label}</div>
      <div style={{fontFamily:'var(--serif)',fontSize:20,fontWeight:700,color:color||'var(--ink)'}}>{value}</div>
    </div>
  )

  return (
    <div>
      <PH title="Product Detail" sub="Full SKU analysis with optimal pricing & stocking recommendations" />

      <div style={{display:'flex',flexWrap:'wrap',gap:4,marginBottom:20}}>
        {prods.map(px => (
          <button key={px.id} className={`pill-btn${px.id===selId?' on':''}`} onClick={()=>setSelId(px.id)}>{px.brand}</button>
        ))}
      </div>

      <div className="g2">
        <Card>
          <div className="ch"><span className="ct">{p.name} — {p.brand}</span><Tag type={badgeType}>{badgeText}</Tag></div>
          <div className="cb">
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:14,marginBottom:18}}>
              {stat('Unit Price', fm(p.price))}
              {stat('Unit Cost', fm(p.cost))}
              {stat('Monthly Demand', p.demand.toLocaleString()+' units')}
            </div>
            <hr style={{border:'none',borderTop:'1px solid var(--rule)',margin:'15px 0'}}/>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:14,marginBottom:18}}>
              {stat('Revenue', fk(p.price*p.demand))}
              {stat('Storage Cost', fk(p.storage), '#8A2400')}
              {stat('Net Profit', fk(pr), pr<0?'#8A2400':'#1B4A24')}
            </div>
            <hr style={{border:'none',borderTop:'1px solid var(--rule)',margin:'15px 0'}}/>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:14,marginBottom:18}}>
              <div style={{background:'var(--green-lt)',border:'1px solid #B5D8BB',padding:'12px 16px'}}>
                <div style={{fontSize:9,textTransform:'uppercase',letterSpacing:'0.13em',color:'var(--green)',marginBottom:4}}>Optimal Price</div>
                <div style={{fontFamily:'var(--serif)',fontSize:22,fontWeight:700,color:'var(--green)'}}>{fm(op)}</div>
                <div style={{fontSize:11,color:'var(--green)',marginTop:2}}>{priceDiff>0?'+':''}${priceDiff}/unit increase · CI ±${Math.round(op*0.04)}</div>
              </div>
              <div style={{background:'var(--navy-lt)',border:'1px solid #B4CAD8',padding:'12px 16px'}}>
                <div style={{fontSize:9,textTransform:'uppercase',letterSpacing:'0.13em',color:'var(--navy)',marginBottom:4}}>Optimal Stock</div>
                <div style={{fontFamily:'var(--serif)',fontSize:22,fontWeight:700,color:'var(--navy)'}}>{os.toLocaleString()}</div>
                <div style={{fontSize:11,color:'var(--navy)',marginTop:2}}>{stockDiff>0?'+':''}{stockDiff.toLocaleString()} vs current · CI ±{Math.round(os*0.08)}</div>
              </div>
            </div>
            <div style={{background:'var(--amber-lt)',border:'1px solid #E8D8B0',padding:'12px 16px',marginBottom:15}}>
              <div style={{fontSize:9,textTransform:'uppercase',letterSpacing:'0.13em',color:'var(--amber)',marginBottom:4}}>Best Restock Timing</div>
              <div style={{fontSize:13,color:'var(--amber)',lineHeight:1.6}}>
                {restockMsg}. Lead time buffer: 10 days. Optimal order: {os.toLocaleString()} units to cover 6 weeks demand.
                Restock confidence: {r>65?'92%':r>40?'86%':'79%'}
              </div>
            </div>
            <hr style={{border:'none',borderTop:'1px solid var(--rule)',margin:'15px 0'}}/>
            <div style={{fontSize:9,textTransform:'uppercase',letterSpacing:'0.13em',color:'var(--ink3)',marginBottom:8}}>Stockout Risk</div>
            <div style={{display:'flex',justifyContent:'space-between',fontSize:12,color:'var(--ink3)',marginBottom:6}}>
              <span>{r>65?'Critical — likely stockout':r>40?'Moderate risk':'Low risk'}</span>
              <span>{r}%</span>
            </div>
            <div style={{height:5,background:'var(--paper-dd)'}}>
              <div style={{height:'100%',width:r+'%',background:rc,transition:'width 0.3s'}}/>
            </div>
            <hr style={{border:'none',borderTop:'1px solid var(--rule)',margin:'15px 0'}}/>
            <div style={{fontSize:9,textTransform:'uppercase',letterSpacing:'0.13em',color:'var(--ink3)',marginBottom:6}}>AI Insight</div>
            <div style={{fontSize:13,color:'var(--ink2)',lineHeight:1.6}}>{leakText}</div>
            <div style={{marginTop:16,display:'flex',gap:8}}>
              <button className="act-btn primary" onClick={()=>onNav('simulate')}>Simulate Changes ↗</button>
              <button className="act-btn" onClick={()=>onNav('recommend')}>View Recommendations ↗</button>
            </div>
          </div>
        </Card>
        <Card title="Revenue / Cost / Profit Breakdown">
          <div className="cb"><div className="cw h300"><canvas id="detBarChart"/></div></div>
        </Card>
      </div>

      <div className="g2">
        <Card title="6-Month Profit History & Forecast">
          <div className="cb"><div className="cw h220"><canvas id="detLineChart"/></div></div>
        </Card>
        <Card title="Unit Economics">
          <div className="cb"><div className="cw h220"><canvas id="detEconChart"/></div></div>
        </Card>
      </div>
    </div>
  )
}
