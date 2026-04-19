import React, { useState, useMemo } from 'react'
import Welcome        from './components/Welcome.jsx'
import Sidebar        from './components/Sidebar.jsx'
import Dashboard      from './components/Dashboard.jsx'
import Products       from './components/Products.jsx'
import Inventory      from './components/Inventory.jsx'
import Simulator      from './components/Simulator.jsx'
import Recommendations from './components/Recommendations.jsx'
import NewProduct     from './components/NewProduct.jsx'
import { getMP, MONTHS, BASE_IDX } from './data/products.js'

const PAGE_LABELS = {
  dashboard: 'Dashboard',
  products:  'Products',
  inventory: 'Inventory Risk',
  simulate:  'What-If Simulator',
  recommend: 'Rec. + Profit Leaks',
  newprod:   'New Product',
}

export default function App() {
  const [started,       setStarted]       = useState(false)
  const [page,          setPage]          = useState('dashboard')
  const [curMonthIdx,   setCurMonthIdx]   = useState(BASE_IDX)

  const curProds = useMemo(() => getMP(curMonthIdx), [curMonthIdx])

  const isFuture = curMonthIdx > BASE_IDX
  const yr  = 2025 + Math.floor(curMonthIdx / 12)
  const mo  = MONTHS[curMonthIdx % 12]
  const monthLabel = `${mo} ${yr}`

  function changeMonth(dir) {
    setCurMonthIdx(prev => Math.max(0, Math.min(17, prev + dir)))
  }

  if (!started) {
    return <Welcome onStart={() => setStarted(true)} />
  }

  const pageProps = { prods: curProds, curMonthIdx, onNav: setPage }

  return (
    <div className="shell">
      <Sidebar activePage={page} onNav={setPage} />

      <div className="main">
        {/* TOPBAR */}
        <div className="topbar">
          <div className="bc">
            Analytics &rsaquo; <strong>{PAGE_LABELS[page]}</strong>
          </div>
          <div className="tb-r">
            <div className="month-nav">
              <button onClick={() => changeMonth(-1)}>&#8592;</button>
              <span className="month-display">{monthLabel}</span>
              <button onClick={() => changeMonth(1)}>&#8594;</button>
            </div>
            {isFuture && <span className="pred-badge">Predicted</span>}
            <span className="store-tag">TARGET CORP.</span>
          </div>
        </div>

        {/* PAGE CONTENT */}
        <div className="content">
          {page === 'dashboard'  && <Dashboard      {...pageProps} />}
          {page === 'products'   && <Products        {...pageProps} />}
          {page === 'inventory'  && <Inventory       {...pageProps} />}
          {page === 'simulate'   && <Simulator       {...pageProps} />}
          {page === 'recommend'  && <Recommendations {...pageProps} />}
          {page === 'newprod'    && <NewProduct />}
        </div>
      </div>
    </div>
  )
}
