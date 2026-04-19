import React, { useEffect, useRef } from 'react'
import { Chart } from 'chart.js/auto'
import { Card, PH, Tag, RiskBar } from './UI.jsx'
import { pft, rsk, optStock, wks, fk, fm, MONTHS } from '../data/products.js'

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

export default function Inventory({ prods, curMonthIdx, onNav }) {
  const critical  = prods.filter(p => rsk(p) > 65).length
  const overstock = prods.filter(p => parseFloat(wks(p)) > 14).length
  const slow      = prods.filter(p => p.demand < 250).length

  useChart('riskChart', ctx => {
    const sr = [...prods].sort((a,b) => rsk(b)-rsk(a))
    return new Chart(ctx, {
      type:'bar',
      data:{labels:sr.map(p=>p.brand),datasets:[{data:sr.map(p=>rsk(p)),backgroundColor:sr.map(p=>rsk(p)>65?'#8A2400':rsk(p)>40?'#7B5100':'#1B4A24'),borderRadius:0,borderSkipped:false}]},
      options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false},tooltip:{callbacks:{label:c=>c.raw+'% stockout risk'}}},
        scales:{y:{max:100,ticks:{callback:v=>v+'%',font:{size:12}},grid:{color:'rgba(0,0,0,0.05)'}},x:{grid:{display:false},ticks:{font:{size:11},maxRotation:30}}}}
    })
  }, [curMonthIdx])

  useChart('covChart', ctx => new Chart(ctx, {
    type:'bar',
    data:{labels:prods.map(p=>p.brand),datasets:[
      {label:'Current (wks)',data:prods.map(p=>parseFloat(wks(p))),backgroundColor:'#1B3A52',borderRadius:0,borderSkipped:false,barPercentage:0.5,categoryPercentage:0.78},
      {label:'Optimal (8 wks)',data:prods.map(()=>8),backgroundColor:'rgba(210,202,189,0.6)',borderRadius:0,borderSkipped:false,barPercentage:0.5,categoryPercentage:0.78},
    ]},
    options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:true,labels:{font:{size:12},boxWidth:11,padding:10,color:'#8C857A'}}},
      scales:{y:{ticks:{callback:v=>v+' wk',font:{size:12}},grid:{color:'rgba(0,0,0,0.05)'}},x:{grid:{display:false},ticks:{font:{size:11},maxRotation:30}}}}
  }), [curMonthIdx])

  useChart('restockChart', ctx => {
    const rt = [...prods].sort((a,b)=>parseFloat(wks(a))-parseFloat(wks(b))).slice(0,12)
    return new Chart(ctx, {
      type:'bar',
      data:{labels:rt.map(p=>p.brand),datasets:[
        {label:'Days until stockout',data:rt.map(p=>Math.round(parseFloat(wks(p))*7)),backgroundColor:rt.map(p=>parseFloat(wks(p))<3?'#8A2400':parseFloat(wks(p))<6?'#7B5100':'#1B4A24'),borderRadius:0,borderSkipped:false},
        {label:'Reorder trigger (14 days)',data:rt.map(()=>14),type:'line',borderColor:'#8A2400',borderWidth:2,borderDash:[6,4],fill:false,pointRadius:0},
      ]},
      options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:true,labels:{font:{size:12},boxWidth:11,padding:10,color:'#8C857A'}},tooltip:{callbacks:{label:c=>c.datasetIndex===0?c.raw+' days to stockout':c.raw+' day trigger'}}},
        scales:{y:{ticks:{callback:v=>v+' d',font:{size:12}},grid:{color:'rgba(0,0,0,0.05)'}},x:{grid:{display:false},ticks:{font:{size:11},maxRotation:30}}}}
    })
  }, [curMonthIdx])

  const summaryCard = (val, label, color) => (
    <Card>
      <div className="cb" style={{textAlign:'center',padding:24}}>
        <div style={{fontSize:9,textTransform:'uppercase',letterSpacing:'0.14em',color,marginBottom:6}}>{label}</div>
        <div style={{fontFamily:'var(--serif)',fontSize:40,fontWeight:700,color}}>{val}</div>
        <div style={{fontSize:12,color:'var(--ink3)',marginTop:4}}>Products</div>
      </div>
    </Card>
  )

  return (
    <div>
      <PH title="Inventory Risk Predictor" sub="Stockout detection · overstock flags · slow-mover identification · click actions to fix directly" />

      <div className="g3">
        {summaryCard(critical,  'Critical Stockout Risk', '#8A2400')}
        {summaryCard(overstock, 'Overstock Warning',      '#7B5100')}
        {summaryCard(slow,      'Slow Movers',            '#8C857A')}
      </div>

      <Card title="All Products — Risk & Action" className="mb">
        <div style={{overflowX:'auto'}}>
          <table className="tbl">
            <thead><tr>
              <th>Product</th><th>On Hand</th><th>Demand/Mo</th><th>Weeks Stock</th>
              <th>Optimal Stock</th><th>Stockout Risk</th><th>Overstock</th>
              <th>Best Restock</th><th>Conf.</th><th>Status</th><th>Action</th>
            </tr></thead>
            <tbody>
              {prods.map(p => {
                const r   = rsk(p)
                const w   = wks(p)
                const ov  = parseFloat(w) > 14
                const rc  = r>65?'#8A2400':r>40?'#7B5100':'#1B4A24'
                const ri  = Math.max(0, parseFloat(w)-2).toFixed(0)
                const rd  = r>65?'Reorder NOW' : ri==='0'?'Order this week':`In ~${ri} wks`
                const conf = r>65?'91%':ov?'84%':'88%'
                const statusType = r>65?'r':r>40?'a':'g'
                const statusText = r>65?'Critical':r>40?'Moderate':'Good'
                const isReorder  = r > 65
                const isReduce   = ov

                return (
                  <tr key={p.id}>
                    <td className="pn">{p.name}<br/><span style={{fontSize:11,color:'var(--ink3)'}}>{p.brand} · {p.sku}</span></td>
                    <td>{p.inv.toLocaleString()}</td>
                    <td>{p.demand.toLocaleString()}</td>
                    <td style={{fontFamily:"'Courier New',monospace",fontSize:12}}>{w} wks</td>
                    <td style={{color:'var(--navy)',fontWeight:500}}>{optStock(p).toLocaleString()}</td>
                    <td><RiskBar value={r} color={rc}/></td>
                    <td>
                      <div className="rb-wrap">
                        <div className="rb-track"><div className="rb-fill" style={{width:Math.min(100,parseFloat(w)/16*100)+'%',background:ov?'#7B5100':'#1B3A52'}}/></div>
                        <div className="rb-lbl">{ov?'HIGH':'OK'}</div>
                      </div>
                    </td>
                    <td style={{fontSize:12,color:r>65?'#8A2400':'var(--ink2)'}}>{rd}</td>
                    <td style={{fontSize:12,color:'var(--navy)',fontWeight:500}}>{conf}</td>
                    <td><Tag type={statusType}>{statusText}</Tag></td>
                    <td>
                      <button
                        className={`act-btn${isReorder?' danger':''}`}
                        onClick={() => onNav(isReorder||isReduce ? 'simulate' : 'products')}
                      >
                        {isReorder?'Fix — Reorder':isReduce?'Fix — Reduce':'Monitor'}
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="g2">
        <Card title="Stockout Risk — All SKUs">
          <div className="cb"><div className="cw h260"><canvas id="riskChart"/></div></div>
        </Card>
        <Card title="Inventory Coverage vs Optimal Target">
          <div className="cb"><div className="cw h260"><canvas id="covChart"/></div></div>
        </Card>
      </div>

      <Card title="Best Restock Timing — Days Until Stockout vs 14-Day Trigger" className="mb">
        <div className="cb"><div className="cw h260"><canvas id="restockChart"/></div></div>
      </Card>
    </div>
  )
}
