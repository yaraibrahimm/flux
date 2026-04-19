import React from 'react'
import logo from '/logo.svg'

export default function Welcome({ onStart }) {
  return (
    <div style={{
      position:'fixed', inset:0, zIndex:9999,
      background:'#F6F1E9',
      display:'flex', alignItems:'center', justifyContent:'center',
      fontFamily:"'DM Sans', system-ui, sans-serif",
    }}>
      <div style={{ textAlign:'center', maxWidth:580, padding:'48px 40px' }}>
        <img
          src={logo}
          alt="Flux logo"
          style={{ width:80, height:80, objectFit:'contain', marginBottom:28, display:'block', marginLeft:'auto', marginRight:'auto' }}
        />
        <div style={{
          fontFamily:"'Libre Baskerville', Georgia, serif",
          fontSize:46, fontWeight:700, color:'#1C1A17',
          letterSpacing:'-0.03em', lineHeight:1.12, marginBottom:18,
        }}>
          Welcome to<br />Flux.
        </div>
        <div style={{ fontSize:19, color:'#8C857A', fontWeight:300, lineHeight:1.65, marginBottom:44, maxWidth:460, marginLeft:'auto', marginRight:'auto' }}>
          See the impact before you decide.
        </div>
        <div style={{ fontSize:12, color:'#C8C0B4', letterSpacing:'0.12em', textTransform:'uppercase', marginBottom:22, fontWeight:400 }}>
          Inventory &middot; Profit &middot; Simulation
        </div>
        <button
          onClick={onStart}
          style={{
            background:'#1C1A17', color:'#F6F1E9',
            border:'none', cursor:'pointer',
            fontFamily:"'DM Sans', system-ui, sans-serif",
            fontSize:14, fontWeight:500,
            letterSpacing:'0.07em',
            padding:'16px 52px',
            transition:'background 0.2s',
            borderRadius:2,
          }}
          onMouseOver={e => e.currentTarget.style.background='#1B3A52'}
          onMouseOut={e => e.currentTarget.style.background='#1C1A17'}
        >
          Get Started &rarr;
        </button>
        <div style={{ marginTop:30, fontSize:11, color:'#C8C0B4', letterSpacing:'0.07em', textTransform:'uppercase' }}>
          Target Corp. &middot; FY 2025
        </div>
      </div>
    </div>
  )
}
