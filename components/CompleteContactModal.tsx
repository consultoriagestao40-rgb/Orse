'use client';

import React, { useEffect, useState } from 'react';
import { Phone, Building2, ArrowRight, Loader2, ShieldCheck } from 'lucide-react';

function maskPhone(value: string): string {
  const d = value.replace(/\D/g, '').slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

export default function CompleteContactModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [nome, setNome] = useState('');
  const [empresa, setEmpresa] = useState('');
  const [isEmpresaGenerica, setIsEmpresaGenerica] = useState(false);
  const [celular, setCelular] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    let active = true;

    const check = async () => {
      try {
        const res = await fetch('/api/auth/complete-contact', { cache: 'no-store' });
        if (!res.ok) return;
        const data = await res.json();
        if (active && data?.needsContact) {
          setNome(data.nome || '');
          setEmpresa(data.empresa || '');
          setIsEmpresaGenerica(Boolean(data.isEmpresaGenerica));
          setIsOpen(true);
        }
      } catch {
        // ignora erro de rede silenciosamente
      }
    };

    check();
    return () => {
      active = false;
    };
  }, []);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const digits = celular.replace(/\D/g, '');
    if (digits.length < 10) {
      setError('Informe seu WhatsApp com DDD (ex.: (41) 99999-9999).');
      return;
    }
    if (isEmpresaGenerica && empresa.trim().length < 2) {
      setError('Informe o nome da sua empresa para personalizar sua conta.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/complete-contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          celular: digits,
          empresa: empresa.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Não foi possível salvar. Tente novamente.');
        setLoading(false);
        return;
      }

      setIsOpen(false);
      // Recarrega para refletir o nome da empresa atualizado no menu/cabeçalho
      window.location.reload();
    } catch {
      setError('Erro de conexão. Tente novamente.');
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[99998] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 overflow-hidden animate-fadeIn">
        <div className="bg-[#1B4D3E] px-6 py-5 text-white">
          <div className="flex items-center gap-2 text-emerald-200 text-[11px] font-bold uppercase tracking-wider mb-1">
            <ShieldCheck size={14} />
            Conclusão do Cadastro
          </div>
          <h2 className="text-lg font-black leading-snug">
            {nome ? `Olá, ${nome.split(' ')[0]}! ` : ''}Falta só 1 passo para liberar seu acesso
          </h2>
          <p className="text-xs text-emerald-100/90 mt-1">
            Informe seu WhatsApp para suporte rápido durante os 30 dias de teste e alertas da sua conta.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2.5">
              {error}
            </div>
          )}

          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1.5">
              WhatsApp com DDD <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <Phone size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="tel"
                inputMode="numeric"
                required
                autoFocus
                value={celular}
                onChange={(e) => setCelular(maskPhone(e.target.value))}
                placeholder="(11) 99999-9999"
                className="w-full pl-9 pr-3 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-[#1B4D3E] focus:ring-2 focus:ring-[#1B4D3E]/15"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1.5">
              Nome da sua Empresa {isEmpresaGenerica && <span className="text-red-500">*</span>}
            </label>
            <div className="relative">
              <Building2 size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                required={isEmpresaGenerica}
                value={empresa}
                onChange={(e) => setEmpresa(e.target.value)}
                placeholder="Ex.: Alfa Facilities Ltda"
                className="w-full pl-9 pr-3 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-[#1B4D3E] focus:ring-2 focus:ring-[#1B4D3E]/15"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#1B4D3E] hover:bg-[#143d31] text-white font-bold py-3 px-4 rounded-xl text-sm flex items-center justify-center gap-2 shadow-md transition-all disabled:opacity-60 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Salvando...
              </>
            ) : (
              <>
                Liberar meu acesso
                <ArrowRight size={16} />
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
