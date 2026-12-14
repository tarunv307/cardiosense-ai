import React, { useEffect, useState } from 'react';
import { DashboardShell } from '@/components/DashboardShell';
import { useCardio } from '@/context/CardioContext';
import { apiFetch, isApiConfigured } from '@/lib/api';
import type { CaretakerItem } from '@/lib/types';

export function CaretakersPage() {
  const { idToken } = useCardio();
  const [caretakers, setCaretakers] = useState<CaretakerItem[]>([]);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [relationship, setRelationship] = useState('Family');
  const [verifyCode, setVerifyCode] = useState('');
  const [msg, setMsg] = useState<string | null>(null);

  const loadAll = async () => {
    if (!idToken || !isApiConfigured()) return;
    const c = await apiFetch<{ caretakers: CaretakerItem[] }>('/caretakers', { token: idToken }).catch(() => ({ caretakers: [] }));
    setCaretakers(c.caretakers || []);
  };

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idToken]);

  const inviteCaretaker = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!idToken || !isApiConfigured()) {
      setMsg('Sign in with Firebase and configure VITE_API_URL to invite caretakers.');
      return;
    }
    try {
      const res = await apiFetch<{ caretaker: CaretakerItem; verification_code_preview: string }>('/caretakers', {
        method: 'POST',
        token: idToken,
        body: JSON.stringify({ name, phone, email, relationship }),
      });
      setMsg(`Invited ${res.caretaker.name}. Verification code: ${res.verification_code_preview}`);
      setName('');
      setPhone('');
      setEmail('');
      await loadAll();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Invite failed');
    }
  };

  const verify = async (id: string) => {
    if (!idToken) return;
    await apiFetch('/caretakers/verify', {
      method: 'POST',
      token: idToken,
      body: JSON.stringify({ caretaker_id: id, verification_code: verifyCode }),
    });
    setVerifyCode('');
    setMsg('Caretaker verified.');
    await loadAll();
  };

  const revoke = async (id: string) => {
    if (!idToken) return;
    await apiFetch(`/caretakers/${id}`, { method: 'DELETE', token: idToken });
    setMsg('Caretaker access revoked immediately.');
    await loadAll();
  };

  return (
    <DashboardShell title="Caretaker Management">
      <form onSubmit={inviteCaretaker} className="rounded-2xl border border-cs-border bg-cs-surface p-5 space-y-4">
        <h2 className="font-display text-lg font-bold">Invite Authorized Caretaker</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <input required placeholder="Full name" value={name} onChange={(e) => setName(e.target.value)} className="min-h-[44px] rounded-xl border border-cs-border bg-cs-bg px-3 text-sm" />
          <input required placeholder="Phone (+91...)" value={phone} onChange={(e) => setPhone(e.target.value)} className="min-h-[44px] rounded-xl border border-cs-border bg-cs-bg px-3 text-sm" />
          <input required type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} className="min-h-[44px] rounded-xl border border-cs-border bg-cs-bg px-3 text-sm" />
          <input placeholder="Relationship" value={relationship} onChange={(e) => setRelationship(e.target.value)} className="min-h-[44px] rounded-xl border border-cs-border bg-cs-bg px-3 text-sm" />
        </div>
        <button type="submit" className="min-h-[44px] rounded-xl bg-cs-ink px-5 text-xs font-semibold text-white">Send Caretaker Invite</button>
        {msg && <p className="text-xs text-cs-ink">{msg}</p>}
      </form>

      <div className="rounded-2xl border border-cs-border bg-cs-surface p-5 space-y-3">
        <h2 className="font-display text-lg font-bold">Registered Caretakers</h2>
        {caretakers.length === 0 ? (
          <p className="text-sm text-cs-muted">No caretakers added yet.</p>
        ) : (
          <div className="space-y-3">
            {caretakers.map((c) => (
              <div key={c.id} className="rounded-xl border border-cs-border bg-cs-bg p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-sm">{c.name} ({c.relationship})</p>
                  <p className="text-xs text-cs-muted">{c.phone} · {c.email} · {c.revoked ? 'Revoked' : c.verified ? 'Verified' : 'Pending Verification'}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {!c.verified && !c.revoked && (
                    <>
                      <input placeholder="6-digit code" value={verifyCode} onChange={(e) => setVerifyCode(e.target.value)} className="min-h-[44px] w-28 rounded-xl border border-cs-border bg-cs-surface px-3 text-xs" />
                      <button onClick={() => verify(c.id)} className="min-h-[44px] rounded-xl bg-cs-ink px-3 text-xs font-semibold text-white">Verify</button>
                    </>
                  )}
                  {!c.revoked && (
                    <button onClick={() => revoke(c.id)} className="min-h-[44px] rounded-xl border border-cs-red px-3 text-xs font-semibold text-cs-red">Revoke Access</button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
