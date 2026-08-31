import { FormEvent, useMemo, useState } from 'react';
import type { PurchaseRequest, SpendPolicy } from '@abrid/types';

type Decision = { approved?: boolean; reasons?: string[]; [key: string]: unknown };

const policy: SpendPolicy = {
  projectId: 'proj1',
  maxPerPurchase: 200,
  dailyLimit: 500,
  weeklyLimit: 1500,
  vendorAllowlist: ['HomeDepot', 'Lowes'],
  mccAllowlist: ['5211', '1520'],
  timeWindow: { hours: [8,9,10,11,12,13,14,15,16,17,18], days: [1,2,3,4,5], timezone: 'America/Los_Angeles' },
  requirePreauth: true,
  requireReceipt: true,
  blockCashWithdrawals: true
};

export default function Home() {
  const [amount, setAmount] = useState('120');
  const [vendor, setVendor] = useState('HomeDepot');
  const [description, setDescription] = useState('Primer + Caulk');
  const [dayTotal, setDayTotal] = useState('50');
  const [weekTotal, setWeekTotal] = useState('200');
  const [result, setResult] = useState<Decision | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const remaining = useMemo(() => Math.max(0, policy.dailyLimit - Number(dayTotal || 0)), [dayTotal]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    setResult(null);

    const req: PurchaseRequest = {
      id: `ui-${Date.now()}`,
      employeeId: 'emp1',
      employeeRole: 'EMPLOYEE',
      project: { id: 'proj1', name: 'Main House' },
      timestamp: new Date().toISOString(),
      amount: Number(amount),
      vendor,
      mcc: vendor === 'HomeDepot' || vendor === 'Lowes' ? '5211' : '0000',
      method: 'CARD',
      description
    };

    try {
      const response = await fetch('/api/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ request: req, policy, employeeSpend: { dayTotal: Number(dayTotal), weekTotal: Number(weekTotal) } })
      });
      if (!response.ok) throw new Error(`Evaluation failed (${response.status})`);
      setResult(await response.json());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to evaluate purchase');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main style={{ maxWidth: 980, margin: '40px auto', padding: '0 20px', fontFamily: 'Inter, ui-sans-serif, system-ui', color: '#172033' }}>
      <header style={{ marginBottom: 28 }}>
        <div style={{ fontSize: 13, fontWeight: 700, letterSpacing: 1.5, textTransform: 'uppercase', color: '#667085' }}>Abrid · Field Spend Control</div>
        <h1 style={{ margin: '8px 0', fontSize: 36 }}>Purchase Approval Console</h1>
        <p style={{ margin: 0, color: '#667085' }}>Evaluate a field purchase against the active project policy before money is spent.</p>
      </header>

      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, marginBottom: 24 }}>
        <Metric label="Per-purchase limit" value={`$${policy.maxPerPurchase}`} />
        <Metric label="Daily remaining" value={`$${remaining}`} />
        <Metric label="Weekly limit" value={`$${policy.weeklyLimit}`} />
        <Metric label="Approved vendors" value={String(policy.vendorAllowlist?.length ?? 0)} />
      </section>

      <form onSubmit={submit} style={{ border: '1px solid #e4e7ec', borderRadius: 16, padding: 24, boxShadow: '0 8px 30px rgba(16,24,40,.06)' }}>
        <h2 style={{ marginTop: 0 }}>New purchase request</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 16 }}>
          <Field label="Amount ($)"><input type="number" min="0" step="0.01" required value={amount} onChange={e => setAmount(e.target.value)} style={inputStyle} /></Field>
          <Field label="Vendor"><select value={vendor} onChange={e => setVendor(e.target.value)} style={inputStyle}><option>HomeDepot</option><option>Lowes</option><option>Other Vendor</option></select></Field>
          <Field label="Spent today ($)"><input type="number" min="0" value={dayTotal} onChange={e => setDayTotal(e.target.value)} style={inputStyle} /></Field>
          <Field label="Spent this week ($)"><input type="number" min="0" value={weekTotal} onChange={e => setWeekTotal(e.target.value)} style={inputStyle} /></Field>
        </div>
        <Field label="Description"><input required value={description} onChange={e => setDescription(e.target.value)} style={{ ...inputStyle, width: '100%', boxSizing: 'border-box' }} /></Field>
        <button disabled={loading} type="submit" style={{ marginTop: 18, padding: '12px 18px', border: 0, borderRadius: 10, background: '#172033', color: 'white', fontWeight: 700, cursor: 'pointer' }}>{loading ? 'Checking…' : 'Evaluate purchase'}</button>
      </form>

      {error && <div style={{ marginTop: 18, padding: 16, borderRadius: 12, background: '#fff1f0', color: '#b42318' }}>{error}</div>}
      {result && (
        <section style={{ marginTop: 18, padding: 20, borderRadius: 14, border: '1px solid #e4e7ec' }}>
          <div style={{ fontSize: 13, color: '#667085', textTransform: 'uppercase', fontWeight: 700 }}>Decision</div>
          <h2 style={{ margin: '6px 0 10px' }}>{result.approved === false ? 'Blocked / needs approval' : 'Approved'}</h2>
          {Array.isArray(result.reasons) && result.reasons.length > 0 && <ul>{result.reasons.map((reason, i) => <li key={i}>{reason}</li>)}</ul>}
          <details><summary>Evaluation details</summary><pre style={{ whiteSpace: 'pre-wrap' }}>{JSON.stringify(result, null, 2)}</pre></details>
        </section>
      )}
    </main>
  );
}

const inputStyle = { padding: '11px 12px', border: '1px solid #d0d5dd', borderRadius: 9, fontSize: 15 } as const;

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label style={{ display: 'grid', gap: 7, marginTop: 12, fontWeight: 600, fontSize: 14 }}>{label}{children}</label>;
}

function Metric({ label, value }: { label: string; value: string }) {
  return <div style={{ border: '1px solid #e4e7ec', borderRadius: 12, padding: 16 }}><div style={{ color: '#667085', fontSize: 13 }}>{label}</div><strong style={{ display: 'block', marginTop: 5, fontSize: 22 }}>{value}</strong></div>;
}
