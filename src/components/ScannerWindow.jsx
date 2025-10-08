import { useCallback, useEffect, useRef, useState } from 'react'
import jsQR from 'jsqr'

export default function ScannerWindow({ onClose }) {
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const rafRef = useRef(0)
  const streamRef = useRef(null)

  const [isRunning, setIsRunning] = useState(false)
  const [result, setResult] = useState(null)

  // draw loop that checks frames for QR codes
  const tick = useCallback(() => {
    const video = videoRef.current
    const canvas = canvasRef.current
    if (!video || !canvas) return

    const w = video.videoWidth
    const h = video.videoHeight
    if (w && h) {
      canvas.width = w
      canvas.height = h
      const ctx = canvas.getContext('2d', { willReadFrequently: true })
      ctx.drawImage(video, 0, 0, w, h)
      const imageData = ctx.getImageData(0, 0, w, h)
      const code = jsQR(imageData.data, w, h, { inversionAttempts: 'dontInvert' })
      if (code?.data) {
        setResult(code.data)
        stopScan() // stop immediately after we find one
        return
      }
    }

    rafRef.current = requestAnimationFrame(tick)
  }, [])

  const startScan = useCallback(async () => {
    try {
      // Back camera preference if available
      const constraints = {
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1280 },
          height: { ideal: 720 }
        },
        audio: false
      }
      const stream = await navigator.mediaDevices.getUserMedia(constraints)
      streamRef.current = stream

      const video = videoRef.current
      video.srcObject = stream
      video.setAttribute('playsinline', 'true') // iOS Safari
      video.muted = true                       // no audio anyway
      await video.play()                       // user gesture triggered

      setIsRunning(true)
      rafRef.current = requestAnimationFrame(tick)
    } catch (err) {
      // Common: NotAllowedError (permission), NotFoundError (no camera)
      console.error('Camera error:', err)
      alert(`Unable to access camera: ${err?.name || err}`)
      setIsRunning(false)
    }
  }, [tick])

  const stopScan = useCallback(() => {
    cancelAnimationFrame(rafRef.current)
    rafRef.current = 0

    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop()
      }
      streamRef.current = null
    }
    setIsRunning(false)
  }, [])

  // Clean up when component unmounts
  useEffect(() => {
    return () => {
      stopScan()
    }
  }, [stopScan])

  return (
    <div>
      <div className="stack" style={{marginBottom: '1rem'}}>
        {!isRunning && (
          <button className="btn btn-primary" onClick={startScan}>
            Start Scan
          </button>
        )}
        {isRunning && (
          <button className="btn btn-secondary" onClick={stopScan}>
            Stop
          </button>
        )}
        <button className="btn btn-secondary" onClick={() => { stopScan(); onClose?.() }}>
          Close
        </button>
      </div>

      <div style={{position: 'relative', width: '100%', aspectRatio: '16 / 9', background: '#000', borderRadius: '0.75rem', overflow: 'hidden'}}>
        <video
          ref={videoRef}
          style={{width: '100%', height: '100%', objectFit: 'cover'}}
          playsInline
        />
        {/* Hidden canvas used for decoding */}
        <canvas ref={canvasRef} style={{display: 'none'}} />
        {/* Overlay reticle */}
        <div style={{
          position:'absolute', inset: 0, border: '2px dashed rgba(255,255,255,.35)',
          borderRadius: '0.75rem', pointerEvents: 'none'
        }}/>
      </div>

      {/* Result modal */}
      {result && (
        <Modal onClose={() => setResult(null)} title="QR Code Detected">
          <p style={{wordBreak: 'break-word'}}>{result}</p>
          <div className="stack" style={{marginTop: '1rem'}}>
            <button className="btn btn-primary" onClick={() => { setResult(null); startScan(); }}>
              Scan Another
            </button>
            <button className="btn btn-secondary" onClick={() => setResult(null)}>
              Close
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}

/** Minimal modal component (portal-less) */
function Modal({ title, children, onClose }) {
  return (
    <div style={{
      position:'fixed', inset:0, background:'rgba(0,0,0,.6)',
      display:'grid', placeItems:'center', zIndex: 1000
    }}>
      <div className="card" style={{maxWidth: 600, width: '90%', background:'#181818'}}>
        <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'.5rem'}}>
          <h3 style={{margin:0}}>{title}</h3>
          <button className="btn btn-secondary" onClick={onClose}>×</button>
        </div>
        <div>{children}</div>
      </div>
    </div>
  )
}
