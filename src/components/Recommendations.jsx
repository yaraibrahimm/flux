import React, { useState, useEffect, useRef } from 'react'
import { Chart } from 'chart.js/auto'
import { Card, PH, Tag } from './UI.jsx'
import { pft, mgn, rsk, srat, optPrice, optStock, fk, fm, ELASTICITY, MONTHS } from '../data/products.js'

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

function genRecs(prods) {
  const recs = []
  prods.forEach(p => {
    const s = srat(p), m = mgn(p), r = rsk(p)
    const el = ELASTICITY(p), op = optPrice(p), os = optStock(p)
    if (s > 20) {
      const gain = Math.round(p.storage * 0.28)
      const conf = Math.min(95, 70 + Math.round(s / 2))
      recs.push({ pid:p.id, pri:1, type:'inventory',
        text:`Reduce ${p.name} inventory by 28%`,
        detail:`Storage at ${s}% of revenue. Reduce from ${p.inv.toLocaleString()} to ${Math.round(p.inv*0.72).toLocaleString()} units. CI: ${fk(Math.round(gain*0.82))}–${fk(Math.round(gain*1.18))}/mo`,
        gain, conf, cilo:Math.round(gain*0.82), cihi:Math.round(gain*1.18),
        params:{ invChange:-0.28, priceChange:0 }
      })
    }
    if (m < 38 && p.demand > 400) {
      const pi = (op - p.price) / p.price
      const nd = Math.max(10, p.demand * (1 - pi * el))
      const gain = Math.round((op - p.cost) * nd - p.storage - pft(p))
      const conf = Math.min(94, 72 + Math.round((1-el)*20))
      recs.push({ pid:p.id, pri:1, type:'price',
        text:`Reprice ${p.name} from ${fm(p.price)} to ${fm(op)}`,
        detail:`Margin at ${Math.round(m)}%. Raising to ${fm(op)} (+${Math.round(pi*100)}%) with AI-calibrated demand elasticity. CI: ${fk(Math.max(0,Math.round(gain*0.75)))}–${fk(Math.round(gain*1.25))}/mo`,
        gain, conf, cilo:Math.round(gain*0.75), cihi:Math.round(gain*1.25),
        params:{ priceChange:pi, invChange:0 }
      })
    }
    if (r > 70) {
      const gain = Math.round(p.price * p.demand * 0.11)
      const conf = Math.min(92, 68 + Math.round((r-70)/3))
      recs.push({ pid:p.id, pri:2, type:'restock',
        text:`Restock ${p.name} — order ${(os-p.inv).toLocaleString()} units`,
        detail:`Stockout risk: ${r}%. At ${p.demand.toLocaleString()} units/mo demand, you have ${(p.inv/(p.demand/4.33)).toFixed(1)} weeks stock. Target: ${os.toLocaleString()} units.`,
        gain, conf, cilo:Math.round(gain*0.8), cihi:Math.round(gain*1.2),
        params:{ priceChange:0, invChange:Math.round((os-p.inv)/p.inv*10)/10 }
      })
    }
  })
  return recs.sort((a,b) => b.gain-a.gain).slice(0,10)
}

export default function Recommendations({ prods, curMonthIdx, onNav }) {
  const allRecs = genRecs(prods)
  const [selIdx, setSelIdx] = useState(null)
  const total = allRecs.reduce((s,r) => s+r.gain, 0)

  const rscLRef = useRef(null), rscBRef = useRef(null)
  const riRef   = useRef(null), rmRef   = useRef(null)

  // Impact & margin charts
  useEffect(() => {
    const t6 = allRecs.slice(0,6)
    const riCtx = document.getElementById('recImpactChart')
    if (riCtx) {
      if (riRef.current) riRef.current.destroy()
      riRef.current = new Chart(riCtx, {
        type:'bar',
        data:{labels:t6.map(r=>r.text.split(' ').slice(0,4).join(' ')+'…'),datasets:[{data:t6.map(r=>r.gain),backgroundColor:t6.map(r=>r.pri===1?'#1B4A24':'#1B3A52'),borderRadius:0,borderSkipped:false}]},
        options:{indexAxis:'y',responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false},tooltip:{callbacks:{label:c=>'$'+Math.round(c.raw).toLocaleString()+'/mo'}}},
          scales:{x:{ticks:{callback:v=>'$'+(v/1000).toFixed(0)+'K',font:{size:12}},grid:{color:'rgba(0,0,0,0.05)'}},y:{grid:{display:false},ticks:{font:{size:10}}}}}
      })
    }
    const bM = prods.map(p => parseFloat(mgn(p).toFixed(1)))
    const iM = prods.map(p => { let m=mgn(p); if(srat(p)>20||m<38) m=Math.min(m*1.11,74); return parseFloat(m.toFixed(1)) })
    const rmCtx = document.getElementById('recMarginChart')
    if (rmCtx) {
      if (rmRef.current) rmRef.current.destroy()
      rmRef.current = new Chart(rmCtx, {
        type:'bar',
        data:{labels:prods.map(p=>p.brand),datasets:[
          {label:'Current',data:bM,backgroundColor:'#C8C0B4',borderRadius:0,borderSkipped:false,barPercentage:0.5,categoryPercentage:0.78},
          {label:'After recs',data:iM,backgroundColor:'#1B4A24',borderRadius:0,borderSkipped:false,barPercentage:0.5,categoryPercentage:0.78},
        ]},
        options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:true,labels:{font:{size:12},boxWidth:11,padding:10,color:'#8C857A'}}},
          scales:{y:{ticks:{callback:v=>v+'%',font:{size:12}},grid:{color:'rgba(0,0,0,0.05)'}},x:{grid:{display:false},ticks:{font:{size:11},maxRotation:30}}}}
      })
    }
    return () => { riRef.current?.destroy(); rmRef.current?.destroy() }
  }, [curMonthIdx])

  // Simulation charts when a rec is selected
  useEffect(() => {
    if (selIdx === null) return
    const rec = allRecs[selIdx]
    if (!rec) return
    const p = prods.find(x => x.id === rec.pid)
    if (!p) return

    const el = ELASTICITY(p)
    const nP = p.price * (1 + rec.params.priceChange)
    const nD = Math.max(10, p.demand * (1 - rec.params.priceChange * el))
    const nS = p.storage * (1 + Math.min(0, rec.params.invChange) * 0.5)
    const aPr = (nP - p.cost) * nD - nS
    const bPr = pft(p)

    const mIdxs = [-2,-1,0,1,2,3].map(d=>curMonthIdx+d).filter(i=>i>=0&&i<=17)
    const mLabels = mIdxs.map(i=>{const yr=2025+Math.floor(i/12);return MONTHS[i%12]+(i>=12?' '+yr:'')})
    const beforePft = mIdxs.map(i=>Math.round(bPr*(1+(i-curMonthIdx)*0.022)))
    const afterPft  = mIdxs.map(i=>Math.round(aPr*(1+(i-curMonthIdx)*0.022)))

    const lcCtx = document.getElementById('recSimLineChart')
    if (lcCtx) {
      if (rscLRef.current) rscLRef.current.destroy()
      rscLRef.current = new Chart(lcCtx, {
        type:'line',
        data:{labels:mLabels,datasets:[
          {label:'Before',data:beforePft,borderColor:'#8A2400',borderWidth:2,fill:false,tension:0.4,pointRadius:5,borderDash:[5,4]},
          {label:'After Recommendation',data:afterPft,borderColor:'#1B4A24',borderWidth:2.5,fill:true,backgroundColor:'rgba(27,74,36,0.08)',tension:0.4,pointRadius:5},
        ]},
        options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:true,labels:{font:{size:12},boxWidth:11,padding:12,color:'#8C857A'}}},
          scales:{y:{ticks:{callback:v=>'$'+(v/1000).toFixed(0)+'K',font:{size:12}},grid:{color:'rgba(0,0,0,0.05)'}},x:{grid:{display:false},ticks:{font:{size:12}}}}}
      })
    }
    const bcCtx = document.getElementById('recSimBarChart')
    if (bcCtx) {
      if (rscBRef.current) rscBRef.current.destroy()
      rscBRef.current = new Chart(bcCtx, {
        type:'bar',
        data:{labels:['Revenue','COGS','Storage','Net Profit'],datasets:[
          {label:'Before',data:[p.price*p.demand,p.cost*p.demand,p.storage,Math.max(0,bPr)],backgroundColor:['#C8C0B4','#E8C2B4','#E8D8B0','#C8C0B4'],borderRadius:0,borderSkipped:false,barPercentage:0.45,categoryPercentage:0.78},
          {label:'After', data:[nP*nD,p.cost*nD,nS,Math.max(0,aPr)],backgroundColor:['#1B3A52','#8A2400','#7B5100','#1B4A24'],borderRadius:0,borderSkipped:false,barPercentage:0.45,categoryPercentage:0.78},
        ]},
        options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:true,labels:{font:{size:12},boxWidth:11,padding:12,color:'#8C857A'}}},
          scales:{y:{ticks:{callback:v=>'$'+(v/1000).toFixed(0)+'K',font:{size:12}},grid:{color:'rgba(0,0,0,0.05)'}},x:{grid:{display:false},ticks:{font:{size:13}}}}}
      })
    }
    return () => { rscLRef.current?.destroy(); rscBRef.current?.destroy() }
  }, [selIdx, curMonthIdx])

  const selRec = selIdx !== null ? allRecs[selIdx] : null
  const selP   = selRec ? prods.find(x => x.id === selRec.pid) : null
  let bPr=0, aPr=0, nP=1, nD=1, nS=0
  if (selP && selRec) {
    const el = ELASTICITY(selP)
    bPr = pft(selP)
    nP  = selP.price * (1 + selRec.params.priceChange)
    nD  = Math.max(10, selP.demand * (1 - selRec.params.priceChange * el))
    nS  = selP.storage * (1 + Math.min(0, selRec.params.invChange) * 0.5)
    aPr = (nP - selP.cost) * nD - nS
  }

  const verdColor = selRec && aPr > bPr ? '#1B4A24' : '#8A2400'

  return (
    <div>
      <div className="ph">
        <div><div className="ph-title">Rec. Simulator & Profit Leaks</div><div className="ph-sub">AI-generated fixes · profit leak analysis · confidence intervals · click to simulate</div></div>
        <div className="ph-meta">Potential monthly gain<br/><span style={{fontFamily:'var(--serif)',fontSize:26,fontWeight:700,color:'var(--green)'}}>{fk(total)}</span></div>
      </div>

      {/* Profit leak cards */}
      <div style={{marginBottom:8,display:'flex',alignItems:'baseline',gap:12}}>
        <div style={{fontFamily:'var(--serif)',fontSize:19,fontWeight:700,letterSpacing:'-0.01em'}}>Profit Leak Analysis</div>
        <div style={{fontSize:12,color:'var(--ink3)'}}>Where money is being lost right now</div>
      </div>
      <div className="g3" style={{marginBottom:24}}>
        {['overstock','underpriced','stockout'].map(type => {
          const leakProds = type==='overstock' ? prods.filter(p=>srat(p)>20)
            : type==='underpriced' ? prods.filter(p=>mgn(p)<38&&p.demand>400)
            : prods.filter(p=>rsk(p)>65)
          const leakTotal = leakProds.reduce((s,p) => s+(type==='overstock'?p.storage*0.26:type==='underpriced'?p.price*0.1*p.demand*0.58:p.price*p.demand*0.1), 0)
          const colors = {overstock:['#7B5100','#F4ECD8','#E8D8B0'], underpriced:['#8A2400','#F4E7E2','#E8C2B4'], stockout:['#1B3A52','#D4E3EE','#B4CAD8']}
          const [tc,bg,bd] = colors[type]
          const titles = {overstock:'Overstocked SKUs',underpriced:'Underpriced Items',stockout:'Stockout Risk'}
          return (
            <div key={type} style={{background:bg,border:`1px solid ${bd}`,padding:'20px 24px'}}>
              <div style={{fontSize:10,textTransform:'uppercase',letterSpacing:'0.12em',color:tc,marginBottom:8}}>{titles[type]}</div>
              <div style={{fontFamily:'var(--serif)',fontSize:32,fontWeight:700,color:tc,lineHeight:1}}>{fk(leakTotal)}</div>
              <div style={{fontSize:12,color:tc,marginTop:6,opacity:0.8}}>{leakProds.length} products · per month</div>
              <div style={{marginTop:12,fontSize:11,color:tc,opacity:0.7}}>{leakProds.slice(0,3).map(p=>p.brand).join(', ')}{leakProds.length>3?` +${leakProds.length-3} more`:''}</div>
            </div>
          )
        })}
      </div>

      <hr className="sdiv"/>

      {/* Recommendations list */}
      <div style={{marginBottom:16,display:'flex',alignItems:'baseline',gap:12}}>
        <div style={{fontFamily:'var(--serif)',fontSize:19,fontWeight:700,letterSpacing:'-0.01em'}}>AI Recommendations</div>
        <div style={{fontSize:12,color:'var(--ink3)'}}>Click any recommendation to simulate it below</div>
      </div>
      <div className="mb">
        {allRecs.map((r,i) => (
          <div key={i} onClick={()=>setSelIdx(i)} style={{
            display:'flex',gap:12,alignItems:'flex-start',
            padding:'14px 20px',border:'1px solid var(--rule)',
            background: selIdx===i ? 'var(--navy-lt)' : 'white',
            marginBottom:6,cursor:'pointer',transition:'background 0.12s'
          }}>
            <div style={{width:20,height:20,borderRadius:'50%',display:'flex',alignItems:'center',justifyContent:'center',fontSize:9,fontWeight:700,flexShrink:0,marginTop:2,background:r.pri===1?'#8A2400':'#7B5100',color:'white'}}>{r.pri}</div>
            <div style={{flex:1}}>
              <div style={{fontSize:13.5,color:'var(--ink)',fontWeight:400,marginBottom:3}}>{r.text}</div>
              <div style={{fontSize:12,color:'var(--ink3)',lineHeight:1.5}}>{r.detail}</div>
              <div style={{display:'flex',alignItems:'center',gap:12,marginTop:8}}>
                <span style={{fontSize:11,color:'var(--ink3)'}}>AI Confidence:</span>
                <div style={{width:80,height:5,background:'var(--paper-dd)'}}><div style={{height:'100%',width:r.conf+'%',background:r.conf>80?'#1B4A24':r.conf>65?'#1B3A52':'#7B5100'}}/></div>
                <span style={{fontFamily:'var(--serif)',fontSize:13,fontWeight:700,color:r.conf>80?'#1B4A24':'#1B3A52'}}>{r.conf}%</span>
              </div>
            </div>
            <div style={{textAlign:'right',flexShrink:0}}>
              <div style={{fontFamily:'var(--serif)',fontSize:18,fontWeight:700,color:'#1B4A24'}}>+{fk(r.gain)}</div>
              <div style={{fontSize:11,color:'var(--ink3)'}}>per month</div>
              <button className="act-btn" style={{marginTop:8}} onClick={e=>{e.stopPropagation();setSelIdx(i)}}>Simulate ↗</button>
            </div>
          </div>
        ))}
      </div>

      <hr className="sdiv"/>

      {/* Simulation panel */}
      <Card className="mb">
        <div className="ch"><span className="ct">Simulating: {selRec ? selRec.text : 'Select a recommendation above'}</span></div>
        {selRec && selP ? (
          <>
            <div className="ba-grid">
              <div style={{padding:24}}>
                <div style={{fontSize:10,letterSpacing:'0.16em',textTransform:'uppercase',color:'var(--ink3)',marginBottom:14}}>Before</div>
                {[['Net profit',fk(bPr)],['Revenue',fk(selP.price*selP.demand)],['Margin',mgn(selP).toFixed(1)+'%'],['Storage cost',fk(selP.storage)]].map(([k,v])=>(
                  <div key={k} style={{display:'flex',justifyContent:'space-between',padding:'7px 0',borderBottom:'1px solid var(--rule)'}}>
                    <span style={{fontSize:13,color:'var(--ink3)'}}>{k}</span>
                    <span style={{fontFamily:'var(--serif)',fontSize:14,fontWeight:700}}>{v}</span>
                  </div>
                ))}
              </div>
              <div className="ba-sep"/>
              <div style={{padding:24}}>
                <div style={{fontSize:10,letterSpacing:'0.16em',textTransform:'uppercase',color:'var(--ink3)',marginBottom:14}}>After</div>
                {[['Net profit',fk(aPr),aPr>bPr],['Revenue',fk(nP*nD),nP*nD>selP.price*selP.demand],['Margin',((nP-selP.cost)/nP*100).toFixed(1)+'%',(nP-selP.cost)/nP>mgn(selP)/100],['Storage cost',fk(nS),nS<=selP.storage]].map(([k,v,good])=>(
                  <div key={k} style={{display:'flex',justifyContent:'space-between',padding:'7px 0',borderBottom:'1px solid var(--rule)'}}>
                    <span style={{fontSize:13,color:'var(--ink3)'}}>{k}</span>
                    <span style={{fontFamily:'var(--serif)',fontSize:14,fontWeight:700,color:good?'#1B4A24':'#8A2400'}}>{v}</span>
                  </div>
                ))}
              </div>
            </div>
            <div style={{padding:'14px 20px',borderTop:'1px solid var(--rule)',display:'flex',alignItems:'center',justifyContent:'space-between'}}>
              <div style={{display:'flex',alignItems:'center',gap:10}}>
                <div style={{width:8,height:8,borderRadius:'50%',background:verdColor}}/>
                <span style={{fontSize:13,color:verdColor,fontWeight:400}}>
                  {aPr>bPr ? `Profit improves by ${fk(aPr-bPr)}/month. CI: ${fk(selRec.cilo)}–${fk(selRec.cihi)}/mo` : `Net change: ${fk(aPr-bPr)}/month`}
                </span>
              </div>
              <div style={{display:'flex',alignItems:'center',gap:10}}>
                <span style={{fontSize:12,color:'var(--ink3)'}}>AI Confidence:</span>
                <span style={{fontFamily:'var(--serif)',fontSize:17,fontWeight:700,color:'var(--navy)'}}>{selRec.conf}%</span>
                <div style={{width:80,height:6,background:'var(--paper-dd)'}}><div style={{height:'100%',width:selRec.conf+'%',background:selRec.conf>80?'#1B4A24':'#1B3A52'}}/></div>
              </div>
            </div>
          </>
        ) : (
          <div style={{padding:32,textAlign:'center',color:'var(--ink3)',fontSize:14}}>Click any recommendation above to run the simulation</div>
        )}
      </Card>

      {selRec && (
        <div className="g2">
          <Card title="Projected Profit — Before vs After">
            <div className="cb"><div className="cw h280"><canvas id="recSimLineChart"/></div></div>
          </Card>
          <Card title="Revenue & Cost Impact">
            <div className="cb"><div className="cw h280"><canvas id="recSimBarChart"/></div></div>
          </Card>
        </div>
      )}

      <div className="g2">
        <Card title="Impact — All Recommendations ($/month)">
          <div className="cb"><div className="cw h300"><canvas id="recImpactChart"/></div></div>
        </Card>
        <Card title="Margin — Current vs After Applying All Recs">
          <div className="cb"><div className="cw h300"><canvas id="recMarginChart"/></div></div>
        </Card>
      </div>
    </div>
  )
}
