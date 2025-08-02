export async function logAction(action: any) {
  const payload = {
    ...action,
    ts: new Date().toISOString(),
  }

  // 1) Console log (for dev)
  console.log('[AUDIT]', JSON.stringify(payload))

  // 2) Send to QLDB local
  try {
    await fetch('http://localhost:8080/ledger/osscillator/table/actions/document', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
  } catch (e) {
    // ignore offline simulator
  }
}