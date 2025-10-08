import { useState } from 'react'
import ScannerWindow from './components/ScannerWindow.jsx'

export default function App() {
  const [showScanner, setShowScanner] = useState(false)

  return (
    <div className="container">
      <h1>QR Scanner Demo</h1>
      <p>This example opens the camera on demand and scans for a QR code.</p>

      <div className="stack" style={{margin: '1rem 0'}}>
        <button className="btn btn-primary" onClick={() => setShowScanner(true)}>
          Scan QR
        </button>
        {showScanner && (
          <button className="btn btn-secondary" onClick={() => setShowScanner(false)}>
            Close Scanner
          </button>
        )}
      </div>

      <div className="card">
        <h3>Scanner</h3>
        {!showScanner && <p>Click “Scan QR” to open your camera.</p>}
        {showScanner && <ScannerWindow onClose={() => setShowScanner(false)} />}
      </div>

      <footer style={{marginTop: '2rem', opacity: 0.7}}>
        <small>Tip: works best on HTTPS (or <code>http://localhost</code>).</small>
      </footer>
    </div>
  )
}
