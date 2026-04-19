import React, { useState, useEffect, useRef, useCallback } from 'react'
import { Chart } from 'chart.js/auto'
import { Card, SliderGroup, Tag } from './UI.jsx'
import { pft, mgn, rsk, optPrice, optStock, fk, fm, ELASTICITY, PRODS } from '../data/products.js'

function calcConf(p, pa, ia, addU, delta, nR) {
  const absPa = Math.abs(pa)
  const bPr = pft(p)
  const relDelta = Math.abs(delta) / Math.max(1, Math.abs(bPr))
  const calScore = absPa>0.3?32:absPa>0.2?44:absPa>0.12?58:absPa>0.06?71:absPa>0.02?82:91
  const dirBonus = (delta>0&&nR<60) ? Math.min(12,Math.round(relDelta*8)) : 0
  const dirPenalty = (delta<0&&relDelta>0.5) ? Math.round(relDelta*15) : nR>75?18:0
  const histBonus = p.demand>1000?5:p.demand>500?2:-3
  const invOnlyBonus = (absPa<0.01&&(ia!==0||addU>0)) ? 8 : 0
  return Math.max(22, Math.min(96, calScore+dirBonus-dirPenalty+histBonus+invOnlyBonus))
}

export default function Simulator({ prods, curMonthIdx }) {
  const [simId, setSimId] = useState(prods[0]?.id || 'A')
  const [priceAdj, setPriceAdj] = useState(0)   // percent integer
  const [invAdj,   setInvAdj]   = useState(0)   // percent integer
  const [addUnits, setAddUnits] = useState(0)

  const simP = prods.find(p => p.id === simId) || prods[0]

  const pa = priceAdj / 100
  const ia = invAdj / 100
  const el = ELASTICITY(simP)
  const nP = simP.price * (1 + pa)
  const nD = Math.max(10, simP.demand * (1 - pa * el))
  const nI = Math.round(simP.inv * (1 + ia) + addUnits)
  const nS = simP.storage * (1 + ia * 0.45)
  const nPr = (nP - simP.cost) * nD - nS
  const bPr = pft(simP)
  const nR  = Math.min(100, Math.round(nD / Math.max(1, nI) * 55))
  const nM  = (nP - simP.cost) / nP * 100
  const delta = nPr - bPr
  const conf  = calcConf(simP, pa, ia, addUnits, delta, nR)
  const confColor = conf>82?'#1B4A24':conf>65?'#1B3A52':conf>48?'#7B5100':'#8A2400'

  const curvRef  = useRef(null)
  const allRef   = useRef(null)
  const marginRef = useRef(null)

  const buildCharts = useCallback(() => {
    // ── Sensitivity curve ──────────────────────────────────────────────
    const curNI = Math.round(simP.inv * (1 + ia) + addUnits)
    const pts=[], ptsOpt=[], labs=[]
    for(let a=-30;a<=50;a+=5){
      const np=simP.price*(1+a/100)
      const nd=Math.max(10,simP.demand*(1-a/100*el))
      const nSc=simP.storage*(1+ia*0.45)
      pts.push(Math.round((np-simP.cost)*nd-nSc))
      ptsOpt.push(Math.round((np-simP.cost)*nd-simP.storage*0.80))
      labs.push((a>=0?'+':'')+a+'%')
    }
    const ci = Math.round((priceAdj+30)/5)
    const allPts = [...pts, ...ptsOpt]
    const minPt = Math.min(...allPts), maxPt = Math.max(...allPts)
    const yPad  = Math.max(5000,(maxPt-minPt)*0.12)

    const curvCtx = document.getElementById('curvChart')
    if(curvCtx){
      if(curvRef.current) curvRef.current.destroy()
      curvRef.current = new Chart(curvCtx,{
        type:'line',
        data:{labels:labs,datasets:[
          {label:'Current inventory',data:pts,borderColor:'#1B3A52',borderWidth:2.5,fill:true,backgroundColor:'rgba(27,58,82,0.08)',tension:0.3,
            pointRadius:labs.map((_,i)=>i===ci?12:3),
            pointBackgroundColor:labs.map((_,i)=>i===ci?'#8A2400':'#1B3A52')},
          {label:'Optimal inventory',data:ptsOpt,borderColor:'#1B4A24',borderWidth:1.5,borderDash:[5,4],fill:false,tension:0.3,pointRadius:2,pointBackgroundColor:'#1B4A24'},
        ]},
        options:{responsive:true,maintainAspectRatio:false,
          plugins:{legend:{display:true,position:'top',labels:{font:{size:11},boxWidth:10,padding:10,color:'#8C857A'}},
            tooltip:{callbacks:{label:c=>c.dataset.label+': $'+Math.round(c.raw).toLocaleString()}}},
          scales:{
            y:{min:Math.floor((minPt-yPad)/1000)*1000,max:Math.ceil((maxPt+yPad)/1000)*1000,
              ticks:{callback:v=>'$'+(v>=1000?(v/1000).toFixed(0)+'K':Math.round(v)),font:{size:12}},grid:{color:'rgba(0,0,0,0.05)'}},
            x:{grid:{display:false},ticks:{autoSkip:false,maxRotation:0,font:{size:11}}}
          }}
      })
    }

    // ── All products profit ─────────────────────────────────────────────
    const aP = prods.map(px=>{
      const elx=ELASTICITY(px)
      if(px.id===simP.id){const np=px.price*(1+pa),nd=Math.max(10,px.demand*(1-pa*elx)),ns=px.storage*(1+ia*0.45);return Math.round((np-px.cost)*nd-ns)}
      else{const np=px.price*(1+pa*0.4),nd=Math.max(10,px.demand*(1-pa*0.4*elx));return Math.round((np-px.cost)*nd-px.storage)}
    })
    const base=prods.map(px=>Math.round(pft(px)))
    const allCtx=document.getElementById('simAllChart')
    if(allCtx){
      if(allRef.current) allRef.current.destroy()
      allRef.current=new Chart(allCtx,{type:'bar',data:{labels:prods.map(p=>p.brand),datasets:[
        {label:'Baseline',data:base,backgroundColor:'#C8C0B4',borderRadius:0,borderSkipped:false,barPercentage:0.5,categoryPercentage:0.78},
        {label:'Simulated',data:aP,backgroundColor:aP.map((v,i)=>v>=base[i]?'#1B4A24':'#8A2400'),borderRadius:0,borderSkipped:false,barPercentage:0.5,categoryPercentage:0.78},
      ]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:true,labels:{font:{size:11},boxWidth:10,padding:8,color:'#8C857A'}}},
        scales:{y:{ticks:{callback:v=>'$'+(v/1000).toFixed(0)+'K',font:{size:11}},grid:{color:'rgba(0,0,0,0.05)'}},x:{grid:{display:false},ticks:{font:{size:10},maxRotation:30}}}}})
    }

    // ── Simulated margin ────────────────────────────────────────────────
    const bM=prods.map(px=>parseFloat(mgn(px).toFixed(1)))
    const sM=prods.map(px=>{const mult=px.id===simP.id?pa:pa*0.4;const np=px.price*(1+mult);return parseFloat(((np-px.cost)/np*100).toFixed(1))})
    const mCtx=document.getElementById('simMarginChart')
    if(mCtx){
      if(marginRef.current) marginRef.current.destroy()
      marginRef.current=new Chart(mCtx,{type:'bar',data:{labels:prods.map(p=>p.brand),datasets:[
        {label:'Baseline %',data:bM,backgroundColor:'#C8C0B4',borderRadius:0,borderSkipped:false,barPercentage:0.5,categoryPercentage:0.78},
        {label:'Simulated %',data:sM,backgroundColor:sM.map((v,i)=>v>=bM[i]?'#1B4A24':'#8A2400'),borderRadius:0,borderSkipped:false,barPercentage:0.5,categoryPercentage:0.78},
      ]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:true,labels:{font:{size:11},boxWidth:10,padding:8,color:'#8C857A'}}},
        scales:{y:{ticks:{callback:v=>v+'%',font:{size:11}},grid:{color:'rgba(0,0,0,0.05)'}},x:{grid:{display:false},ticks:{font:{size:10},maxRotation:30}}}}})
    }
  }, [simP, priceAdj, invAdj, addUnits, prods, pa, ia, el])

  useEffect(() => {
    buildCharts()
    return () => {
      if(curvRef.current) curvRef.current.destroy()
      if(allRef.current) allRef.current.destroy()
      if(marginRef.current) marginRef.current.destroy()
    }
  }, [buildCharts])

  const sv = (val, good) => ({ color: good===null?'var(--ink)':good?'#1B4A24':'#8A2400', fontFamily:'var(--serif)', fontSize:16, fontWeight:700 })
  const bav = (label, before, after, good) => (
    <div style={{display:'flex',justifyContent:'space-between',padding:'9px 0',borderBottom:'1px solid var(--rule)'}}>
      <span style={{fontSize:13,color:'var(--ink3)'}}>{label}</span>
      <span style={sv(after, good)}>{after}</span>
    </div>
  )

  let verdictBg='#F4ECD8', verdictColor='#7B5100', verdictText='Adjust sliders to see simulation'
  if(delta>1000&&nR<60){verdictBg='#E2F0E4';verdictColor='#1B4A24';verdictText=`Strong move — profit improves by ${fk(delta)}/mo. Confidence: ${conf}%`}
  else if(delta<-1000||nR>75){verdictBg='#F4E7E2';verdictColor='#8A2400';verdictText=`Caution — profit drops ${fk(Math.abs(delta))}/mo or stockout risk elevated. Confidence: ${conf}%`}
  else if(priceAdj!==0||invAdj!==0||addUnits>0){verdictText=`Marginal — adjust further for a decisive outcome (±${fk(Math.abs(delta))}). Confidence: ${conf}%`}

  const confMsg = conf>82 ? `High confidence (${conf}%) — demand model well-calibrated for ${simP.brand}. Historical data strongly supports this range.`
    : conf>65 ? `Moderate confidence (${conf}%) — result likely but depends on competitor pricing and seasonal demand.`
    : conf>48 ? `Lower confidence (${conf}%) — large price shift. AI model predicts wider outcome range.`
    : `Low confidence (${conf}%) — extreme adjustment. Real-world demand response highly uncertain. Pilot test recommended.`

  return (
    <div>
      <div className="ph">
        <div>
          <div className="ph-title">What-If Simulator</div>
          <div className="ph-sub">Select a product · adjust parameters · see real-time impact</div>
        </div>
      </div>

      <div className="gsim">
        {/* LEFT */}
        <div>
          <Card className="mb">
            <div className="ch"><span className="ct">Select Product</span></div>
            <div style={{padding:'16px 20px',borderBottom:'1px solid var(--rule)',display:'flex',flexWrap:'wrap',gap:4}}>
              {prods.map(p=>(
                <button key={p.id} className={`pill-btn${p.id===simId?' on':''}`} onClick={()=>setSimId(p.id)}>{p.brand}</button>
              ))}
            </div>
            <div className="ch" style={{borderTop:'none'}}><span className="ct">Adjust Variables</span></div>
            <SliderGroup label="Price change"   display={(priceAdj>=0?'+':'')+priceAdj+'%'} value={priceAdj} min={-30} max={50}  onChange={setPriceAdj}/>
            <SliderGroup label="Inventory level" display={(invAdj>=0?'+':'')+invAdj+'%'}   value={invAdj}   min={-50} max={100} onChange={setInvAdj}/>
            <SliderGroup label="New units added" display={addUnits.toLocaleString()}         value={addUnits} min={0}   max={500} step={10} onChange={setAddUnits}/>
            <div style={{padding:'16px 20px'}}>
              <button className="act-btn" style={{width:'100%',textAlign:'center',padding:10,fontSize:13}} onClick={()=>{setPriceAdj(0);setInvAdj(0);setAddUnits(0)}}>Reset to baseline</button>
            </div>
          </Card>

          <Card>
            <div className="ch"><span className="ct">AI Confidence Score</span></div>
            <div style={{padding:24,textAlign:'center'}}>
              <div style={{fontFamily:'var(--serif)',fontSize:56,fontWeight:700,color:confColor}}>{conf}%</div>
              <div style={{fontSize:13,color:'var(--ink3)',marginTop:6}}>Profit forecast confidence</div>
              <div style={{marginTop:16,height:10,background:'var(--paper-dd)'}}>
                <div style={{height:'100%',width:conf+'%',background:confColor,transition:'width 0.4s'}}/>
              </div>
              <div style={{fontSize:13,color:'var(--ink3)',marginTop:12,lineHeight:1.5}}>{confMsg}</div>
            </div>
          </Card>
        </div>

        {/* RIGHT */}
        <div>
          <Card className="mb" tag={<Tag type="n">{simP.name}</Tag>}>
            <div className="ch"><span className="ct">Before vs After</span><span className="tag t-n">{simP.name}</span></div>
            <div className="ba-grid">
              <div style={{padding:24}}>
                <div className="lbl" style={{marginBottom:16,fontSize:10,textTransform:'uppercase',letterSpacing:'0.12em',color:'var(--ink3)'}}>Current State</div>
                {bav('Net profit', null, fk(bPr), null)}
                {bav('Revenue',    null, fk(simP.price*simP.demand), null)}
                {bav('Margin',     null, mgn(simP).toFixed(1)+'%', null)}
                {bav('Inventory',  null, simP.inv.toLocaleString(), null)}
                <div style={{display:'flex',justifyContent:'space-between',padding:'9px 0'}}>
                  <span style={{fontSize:13,color:'var(--ink3)'}}>Stockout risk</span>
                  <span style={{fontFamily:'var(--serif)',fontSize:16,fontWeight:700}}>{rsk(simP)}%</span>
                </div>
              </div>
              <div className="ba-sep"/>
              <div style={{padding:24}}>
                <div className="lbl" style={{marginBottom:16,fontSize:10,textTransform:'uppercase',letterSpacing:'0.12em',color:'var(--ink3)'}}>Simulated State</div>
                {bav('Net profit', null, fk(nPr),             nPr>bPr)}
                {bav('Revenue',    null, fk(nP*nD),           nP*nD>simP.price*simP.demand)}
                {bav('Margin',     null, nM.toFixed(1)+'%',   nM>mgn(simP))}
                {bav('Inventory',  null, nI.toLocaleString(), null)}
                <div style={{display:'flex',justifyContent:'space-between',padding:'9px 0'}}>
                  <span style={{fontSize:13,color:'var(--ink3)'}}>Stockout risk</span>
                  <span style={{fontFamily:'var(--serif)',fontSize:16,fontWeight:700,color:nR<rsk(simP)?'#1B4A24':'#8A2400'}}>{nR}%</span>
                </div>
              </div>
            </div>
            <div style={{padding:'14px 24px',borderTop:'1px solid var(--rule)',background:verdictBg,display:'flex',alignItems:'center',gap:12}}>
              <div style={{width:10,height:10,borderRadius:'50%',background:verdictColor,flexShrink:0}}/>
              <div style={{fontSize:14,color:verdictColor}}>{verdictText}</div>
            </div>
          </Card>

          <Card className="mb">
            <div className="ch"><span className="ct">Profit Sensitivity Curve — {simP.name}</span></div>
            <div className="cb"><div className="cw h300"><canvas id="curvChart"/></div></div>
          </Card>

          <div className="g2">
            <Card><div className="ch"><span className="ct">Baseline vs Simulated Profit</span></div><div className="cb"><div className="cw h260"><canvas id="simAllChart"/></div></div></Card>
            <Card><div className="ch"><span className="ct">Simulated Margin — All Products</span></div><div className="cb"><div className="cw h260"><canvas id="simMarginChart"/></div></div></Card>
          </div>
        </div>
      </div>
    </div>
  )
}
