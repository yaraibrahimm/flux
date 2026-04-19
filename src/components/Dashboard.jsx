import React, { useEffect, useRef } from 'react'
import { Chart } from 'chart.js/auto'
import { Card, KPI, Tag } from './UI.jsx'
import { pft, mgn, rsk, srat, optPrice, optStock, fk, fm, mMult, CAT_COLORS, PRODS, MONTHS, BASE_IDX } from '../data/products.js'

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

export default function Dashboard({ prods, curMonthIdx }) {
  const totRev  = prods.reduce((s,p) => s + p.price * p.demand, 0)
  const totPft  = prods.reduce((s,p) => s + pft(p), 0)
  const leaks   = prods.filter(p => srat(p) > 20 || mgn(p) < 38).reduce((s,p) => s + Math.round(srat(p)>20?p.storage*0.26:0) + Math.round(mgn(p)<38&&p.demand>400?p.price*0.1*p.demand*0.58:0), 0)
  const missing = prods.filter(p => rsk(p) > 65).length
  const avgM    = prods.reduce((s,p) => s + mgn(p), 0) / prods.length
  const curM    = mMult(curMonthIdx), prevM = mMult(curMonthIdx - 1)
  const revChg  = ((curM/prevM-1)*100).toFixed(1)
  const isFuture = curMonthIdx > BASE_IDX

  const mIdxs   = [-2,-1,0,1,2,3].map(d=>curMonthIdx+d).filter(i=>i>=0&&i<=17)
  const tLabels = mIdxs.map(i=>{const yr=2025+Math.floor(i/12);return MONTHS[i%12]+(i>=12?' '+yr:'')})

  useChart('trendChart', ctx => new Chart(ctx, {
    type:'bar',
    data:{ labels:tLabels, datasets:[
      {label:'Revenue',   data:mIdxs.map(i=>Math.round(PRODS.reduce((s,p)=>s+p.price*p.demand,0)*mMult(i))),   backgroundColor:mIdxs.map(i=>i>BASE_IDX?'rgba(27,58,82,0.5)':'#1B3A52'),  borderRadius:0,borderSkipped:false,barPercentage:0.45,categoryPercentage:0.72},
      {label:'Net Profit',data:mIdxs.map(i=>Math.round(PRODS.reduce((s,p)=>s+pft(p),0)*mMult(i))), backgroundColor:mIdxs.map(i=>i>BASE_IDX?'rgba(138,36,0,0.5)':'#8A2400'), borderRadius:0,borderSkipped:false,barPercentage:0.45,categoryPercentage:0.72},
      {type:'line',label:'Storage',data:mIdxs.map(i=>Math.round(PRODS.reduce((s,p)=>s+p.storage,0)*(0.95+i*0.008))),borderColor:'#C8C0B4',borderWidth:2,pointRadius:4,fill:false,tension:0.4},
    ]},
    options:{ responsive:true,maintainAspectRatio:false, plugins:{legend:{display:true,position:'top',labels:{font:{size:12},boxWidth:11,padding:12,color:'#8C857A'}}}, scales:{y:{ticks:{callback:v=>'$'+(v/1000).toFixed(0)+'K',font:{size:12}},grid:{color:'rgba(0,0,0,0.05)'}},x:{grid:{display:false},ticks:{font:{size:12}}}} }
  }), [curMonthIdx])

  useChart('catChart', ctx => {
    const cats={}; prods.forEach(p=>{cats[p.cat]=(cats[p.cat]||0)+p.price*p.demand})
    return new Chart(ctx, { type:'doughnut', data:{labels:Object.keys(cats),datasets:[{data:Object.values(cats),backgroundColor:Object.keys(cats).map(c=>CAT_COLORS[c]),borderWidth:2,borderColor:'white',hoverOffset:6}]},
      options:{responsive:true,maintainAspectRatio:false,cutout:'58%',plugins:{legend:{display:true,position:'right',labels:{font:{size:13},boxWidth:12,padding:14,color:'#8C857A'}},tooltip:{callbacks:{label:c=>c.label+': '+fk(c.raw)}}}} })
  }, [curMonthIdx])

  useChart('lossChart', ctx => {
    const lp=[...prods].sort((a,b)=>pft(a)-pft(b)).slice(0,10)
    return new Chart(ctx,{type:'bar',data:{labels:lp.map(p=>p.brand),datasets:[{data:lp.map(p=>Math.round(pft(p))),backgroundColor:lp.map(p=>pft(p)<0?'#8A2400':'#C8C0B4'),borderRadius:0,borderSkipped:false}]},
      options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{y:{ticks:{callback:v=>'$'+(v/1000).toFixed(0)+'K',font:{size:12}},grid:{color:'rgba(0,0,0,0.05)'}},x:{grid:{display:false},ticks:{font:{size:11},maxRotation:30}}}}})
  }, [curMonthIdx])

  useChart('missingChart', ctx => {
    const mp=prods.filter(p=>rsk(p)>50).sort((a,b)=>rsk(b)-rsk(a))
    if(!mp.length) return null
    return new Chart(ctx,{type:'bar',data:{labels:mp.map(p=>p.brand),datasets:[{data:mp.map(p=>rsk(p)),backgroundColor:mp.map(p=>rsk(p)>65?'#8A2400':'#7B5100'),borderRadius:0,borderSkipped:false}]},
      options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{y:{max:100,ticks:{callback:v=>v+'%',font:{size:12}},grid:{color:'rgba(0,0,0,0.05)'}},x:{grid:{display:false},ticks:{font:{size:11},maxRotation:30}}}}})
  }, [curMonthIdx])

  useChart('marginChart', ctx => {
    const sm=[...prods].sort((a,b)=>mgn(b)-mgn(a))
    return new Chart(ctx,{type:'bar',data:{labels:sm.map(p=>p.brand),datasets:[{data:sm.map(p=>parseFloat(mgn(p).toFixed(1))),backgroundColor:sm.map(p=>mgn(p)>50?'#1B4A24':mgn(p)>35?'#1B3A52':'#8A2400'),borderRadius:0,borderSkipped:false}]},
      options:{indexAxis:'y',responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{x:{max:80,ticks:{callback:v=>v+'%',font:{size:12}},grid:{color:'rgba(0,0,0,0.05)'}},y:{grid:{display:false},ticks:{font:{size:10}}}}}})
  }, [curMonthIdx])

  const sorted = [...prods].sort((a,b)=>b.price*b.demand-a.price*a.demand)
  let tR=0, tP=0
  sorted.forEach(p=>{tR+=p.price*p.demand; tP+=pft(p)})

  return (
    <div>
      <div className="ph">
        <div>
          <div className="ph-title">Business Overview</div>
          <div className="ph-sub">Monthly snapshot · {MONTHS[curMonthIdx%12]} {2025+Math.floor(curMonthIdx/12)}</div>
        </div>
        <div className="ph-meta">16 products tracked<br/>{isFuture&&<span style={{color:'var(--navy)',fontStyle:'normal',fontWeight:500}}>⟳ Predicted data</span>}</div>
      </div>

      <div className="kpi-row">
        <KPI label="Total Revenue"  value={fk(totRev)}    sub={<span className={revChg>=0?'up':'dn'}>{revChg>=0?'↑':'↓'}{Math.abs(revChg)}% vs prev</span>} />
        <KPI label="Net Profit"     value={fk(totPft)}    sub={<span className={totPft>0?'up':'dn'}>{totPft>0?'Profitable':'Loss'}</span>} />
        <KPI label="Profit Leaks"   value={fk(leaks)}     sub="Recoverable/month" subClass="warn" />
        <KPI label="Missing Items"  value={missing}       sub="Stockout events" subClass="dn" />
        <KPI label="Avg Margin"     value={Math.round(avgM)+'%'} sub={<span className={avgM>40?'up':'warn'}>Portfolio avg</span>} />
      </div>

      <div className="g6040">
        <Card title="Revenue & Profit Trend — Rolling 6 Months" tag={<Tag type={isFuture?'b':'g'}>{isFuture?'Predicted':'Live'}</Tag>}>
          <div className="cb">
            <div className="legend">
              <span className="leg-i"><span className="leg-sq" style={{background:'#1B3A52'}}/>Revenue</span>
              <span className="leg-i"><span className="leg-sq" style={{background:'#8A2400'}}/>Net Profit</span>
              <span className="leg-i"><span className="leg-sq" style={{background:'#C8C0B4'}}/>Storage Costs</span>
            </div>
            <div className="cw h300"><canvas id="trendChart"/></div>
          </div>
        </Card>
        <Card title="Revenue by Category">
          <div className="cb"><div className="cw h300"><canvas id="catChart"/></div></div>
        </Card>
      </div>

      <Card title="All Products" tag={<Tag type={isFuture?'b':'g'}>{isFuture?'Predicted':'Live'} · {MONTHS[curMonthIdx%12]} {2025+Math.floor(curMonthIdx/12)}</Tag>} className="mb"
        footer={<><span>16 SKUs tracked</span><span>Total: <strong>{fk(tR)}</strong> revenue &nbsp;·&nbsp; <strong>{fk(tP)}</strong> net profit</span></>}>
        <div style={{overflowX:'auto'}}>
          <table className="tbl">
            <thead><tr>
              <th>Product</th><th>Brand</th><th>Price</th><th>Demand</th><th>Revenue</th>
              <th>Net Profit</th><th>Margin</th><th>Optimal Price</th><th>Optimal Stock</th><th>Status</th>
            </tr></thead>
            <tbody>
              {sorted.map(p => {
                const rev=p.price*p.demand, pr=pft(p), m=mgn(p), r=rsk(p)
                return (
                  <tr key={p.id}>
                    <td className="pn">{p.name}</td>
                    <td style={{color:'var(--ink3)',fontSize:12}}>{p.brand}</td>
                    <td>{fm(p.price)}</td>
                    <td>{p.demand.toLocaleString()}</td>
                    <td>{fk(rev)}</td>
                    <td style={{color:pr<0?'#8A2400':'#1B4A24',fontWeight:500}}>{fk(pr)}</td>
                    <td>{Math.round(m)}%</td>
                    <td style={{color:'var(--green)',fontWeight:500}}>{fm(optPrice(p))}</td>
                    <td style={{color:'var(--navy)',fontWeight:500}}>{optStock(p).toLocaleString()}</td>
                    <td><Tag type={r>65?'r':r>40?'a':'g'}>{r>65?'High Risk':r>40?'Moderate':'Healthy'}</Tag></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="g2">
        <Card title="Profit Losses — Where Money Is Being Lost">
          <div className="cb"><div className="cw h260"><canvas id="lossChart"/></div></div>
        </Card>
        <Card title="Missing Items & Stockout Events">
          <div className="cb"><div className="cw h260"><canvas id="missingChart"/></div></div>
        </Card>
      </div>
      <div className="g2">
        <Card title="Margin % — All Products">
          <div className="cb"><div className="cw h260"><canvas id="marginChart"/></div></div>
        </Card>
      </div>
    </div>
  )
}
