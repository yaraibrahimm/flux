import React from 'react'

/* ── Card ──────────────────────────────────────────────────────────── */
export function Card({ title, tag, children, footer, style, className }) {
  return (
    <div className={`card${className ? ' '+className : ''}`} style={style}>
      {title && (
        <div className="ch">
          <span className="ct">{title}</span>
          {tag}
        </div>
      )}
      {children}
      {footer && <div className="fbar">{footer}</div>}
    </div>
  )
}

/* ── KPI tile ──────────────────────────────────────────────────────── */
export function KPI({ label, value, sub, subClass }) {
  return (
    <div className="kpi">
      <div className="kpi-lbl">{label}</div>
      <div className="kpi-val">{value}</div>
      {sub && <div className={`kpi-sub ${subClass||''}`}>{sub}</div>}
    </div>
  )
}

/* ── Tag ──────────────────────────────────────────────────────────── */
export function Tag({ children, type='n' }) {
  return <span className={`tag t-${type}`}>{children}</span>
}

/* ── Risk bar ─────────────────────────────────────────────────────── */
export function RiskBar({ value, color }) {
  return (
    <div className="rb-wrap">
      <div className="rb-track">
        <div className="rb-fill" style={{ width: value+'%', background: color }} />
      </div>
      <div className="rb-lbl" style={{ color }}>{value}%</div>
    </div>
  )
}

/* ── Confidence block ─────────────────────────────────────────────── */
export function ConfBar({ conf }) {
  const color = conf > 82 ? '#1B4A24' : conf > 65 ? '#1B3A52' : conf > 48 ? '#7B5100' : '#8A2400'
  return (
    <div style={{ display:'flex', alignItems:'center', gap:8, marginTop:4 }}>
      <div style={{ flex:1, height:6, background:'var(--paper-dd)' }}>
        <div style={{ height:'100%', width:conf+'%', background:color, transition:'width 0.4s' }} />
      </div>
      <span style={{ fontFamily:'var(--serif)', fontSize:14, fontWeight:700, color, minWidth:36 }}>{conf}%</span>
    </div>
  )
}

/* ── Page header ──────────────────────────────────────────────────── */
export function PH({ title, sub, meta }) {
  return (
    <div className="ph">
      <div>
        <div className="ph-title">{title}</div>
        {sub && <div className="ph-sub">{sub}</div>}
      </div>
      {meta && <div className="ph-meta">{meta}</div>}
    </div>
  )
}

/* ── Before/After row ─────────────────────────────────────────────── */
export function BARow({ label, before, after, afterColor }) {
  return (
    <div style={{ display:'flex', justifyContent:'space-between', padding:'9px 0', borderBottom:'1px solid var(--rule)' }}>
      <span style={{ fontSize:13, color:'var(--ink3)' }}>{label}</span>
      <span style={{ fontFamily:'var(--serif)', fontSize:16, fontWeight:700, color: afterColor||'var(--ink)' }}>{after ?? before}</span>
    </div>
  )
}

/* ── Slider group ─────────────────────────────────────────────────── */
export function SliderGroup({ label, display, value, min, max, step=1, onChange }) {
  return (
    <div style={{ padding:'20px', borderBottom:'1px solid var(--rule)' }}>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'baseline', marginBottom:12 }}>
        <span style={{ fontSize:14, color:'var(--ink2)' }}>{label}</span>
        <span style={{ fontFamily:'var(--serif)', fontSize:20, fontWeight:700, color:'var(--ink)' }}>{display}</span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value} onChange={e => onChange(Number(e.target.value))} />
    </div>
  )
}
