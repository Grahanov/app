/**
 * Dynamically loads Midtrans Snap JS only when user triggers payment.
 * Prevents Content Security Policy (CSP) blocking on non-payment pages (like Events or Admin).
 */
export function loadMidtransSnap(clientKey = 'SB-Mid-client-xxxx') {
  return new Promise((resolve, reject) => {
    if (window.snap) {
      resolve(window.snap)
      return
    }

    const existingScript = document.getElementById('midtrans-snap-script')
    if (existingScript) {
      existingScript.addEventListener('load', () => resolve(window.snap))
      existingScript.addEventListener('error', (err) => reject(err))
      return
    }

    const script = document.createElement('script')
    script.id = 'midtrans-snap-script'
    script.src = 'https://app.sandbox.midtrans.com/snap/snap.js'
    script.setAttribute('data-client-key', clientKey)
    script.async = true

    script.onload = () => {
      resolve(window.snap)
    }

    script.onerror = (err) => {
      console.error('Failed to load Midtrans snap.js:', err)
      reject(err)
    }

    document.body.appendChild(script)
  })
}
