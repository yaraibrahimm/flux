import React from 'react'
import logo from '/logo.svg'

const NAV = [
  { id:'dashboard', label:'Dashboard', section:'Analytics',
    icon:<svg viewBox="0 0 16 16" fill="none"><rect x="0" y="0" width="6.5" height="6.5" fill="currentColor" opacity="0.8"/><rect x="9" y="0" width="6.5" height="6.5" fill="currentColor" opacity="0.8"/><rect x="0" y="9" width="6.5" height="6.5" fill="currentColor" opacity="0.8"/><rect x="9" y="9" width="6.5" height="6.5" fill="currentColor" opacity="0.3"/></svg> },
  { id:'products',  label:'Products',
    icon:<svg viewBox="0 0 16 16" fill="none"><path d="M8 1L15 4.5V11.5L8 15L1 11.5V4.5L8 1Z" stroke="currentColor" strokeWidth="1.3" fill="none"/></svg> },
  { id:'inventory', label:'Inventory Risk',
    icon:<svg viewBox="0 0 16 16" fill="none"><rect x="0" y="2" width="16" height="3" fill="currentColor" opacity="0.5"/><rect x="0" y="7" width="16" height="2.5" fill="currentColor" opacity="0.35"/><rect x="0" y="11.5" width="16" height="2" fill="currentColor" opacity="0.2"/></svg> },
  { id:'simulate',  label:'What-If Simulator', section:'Simulation',
    icon:<svg viewBox="0 0 16 16" fill="none"><path d="M2 14V7M5.5 14V3.5M9 14V6M12.5 14V1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="square"/></svg> },
  { id:'recommend', label:'Rec. + Profit Leaks',
    icon:<svg viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.3"/><path d="M5.5 8L7.5 10L11 6" stroke="currentColor" strokeWidth="1.3" strokeLinecap="square"/></svg> },
  { id:'newprod',   label:'New Product',
    icon:<svg viewBox="0 0 16 16" fill="none"><path d="M8 1V15M1 8H15" stroke="currentColor" strokeWidth="1.5" strokeLinecap="square"/></svg> },
]

export default function Sidebar({ activePage, onNav }) {
  let lastSection = null
  return (
    <div className="sidebar">
      <div className="sb-logo">
        <div className="sb-wordmark">
          <img src={logo} alt="Flux" className="sb-logo-img" />
          <span>Flux</span>
        </div>
        <div className="sb-tag">Inventory Intelligence</div>
      </div>

      {NAV.map(item => {
        const showSection = item.section && item.section !== lastSection
        if (item.section) lastSection = item.section
        return (
          <React.Fragment key={item.id}>
            {showSection && (
              <div className="sb-section">
                <div className="sb-lbl">{item.section}</div>
              </div>
            )}
            <div style={{ padding: item.section ? '0 18px 2px' : '0 18px 2px' }}>
              <button
                className={`nav-btn${activePage === item.id ? ' active' : ''}`}
                onClick={() => onNav(item.id)}
              >
                <span className="nb-ico">{item.icon}</span>
                {item.label}
              </button>
            </div>
          </React.Fragment>
        )
      })}

      <div className="sb-foot">
        Flux v3.0<br />
        <span style={{ opacity: 0.5 }}>Target Corp. · FY 2025</span>
      </div>
    </div>
  )
}
