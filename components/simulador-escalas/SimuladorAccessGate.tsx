"use client";

import React, { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, KeyRound, Lock, Mail, ShieldCheck } from "lucide-react";

interface SimuladorAccessGateProps {
  children: (props: { onLogoutAccess: () => Promise<void> }) => React.ReactNode;
}

type GateStep = "email" | "set_password" | "login" | "vip_code";

export function SimuladorAccessGate({ children }: SimuladorAccessGateProps) {
  const [checking, setChecking] = useState(true);
  const [authorized, setAuthorized] = useState(false);

  const [step, setStep] = useState<GateStep>("email");
  const [email, setEmail] = useState("");
  const [buyerName, setBuyerName] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [vipCode, setVipCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/simulador-escalas/verify", { method: "GET" })
      .then((r) => r.json())
      .then((data) => {
        if (active && data?.authorized) {
          setAuthorized(true);
        }
      })
      .catch(() => {
        // Permanece bloqueado caso falhe
      })
      .finally(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleCheckEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/simulador-escalas/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "check_email", email }),
      });
      const data = await res.json();
      if (res.ok && data?.found) {
        setBuyerName(data.nome || null);
        setPassword("");
        setConfirmPassword("");
        setStep(data.needsPassword ? "set_password" : "login");
      } else {
        setError(data?.error || "E-mail não encontrado.");
      }
    } catch {
      setError("Não foi possível verificar seu e-mail. Tente novamente.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (password.trim().length < 6) {
      setError("Crie uma senha com pelo menos 6 caracteres.");
      return;
    }
    if (password !== confirmPassword) {
      setError("As senhas não coincidem.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/simulador-escalas/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "set_password", email, password }),
      });
      const data = await res.json();
      if (res.ok && data?.authorized) {
        setAuthorized(true);
      } else {
        setError(data?.error || "Erro ao definir senha.");
      }
    } catch {
      setError("Erro ao salvar senha. Tente novamente.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/simulador-escalas/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "login", email, password }),
      });
      const data = await res.json();
      if (res.ok && data?.authorized) {
        setAuthorized(true);
      } else {
        setError(data?.error || "Senha incorreta.");
      }
    } catch {
      setError("Erro ao validar login. Tente novamente.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleVipCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/simulador-escalas/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "code", code: vipCode }),
      });
      const data = await res.json();
      if (res.ok && data?.authorized) {
        setAuthorized(true);
      } else {
        setError(data?.error || "Código VIP inválido.");
      }
    } catch {
      setError("Não foi possível verificar o código. Tente novamente.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogoutAccess = async () => {
    try {
      await fetch("/api/simulador-escalas/verify", { method: "DELETE" });
    } finally {
      setPassword("");
      setConfirmPassword("");
      setVipCode("");
      setStep("email");
      setAuthorized(false);
    }
  };

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#02040D] text-slate-300">
        <div className="text-xs font-semibold uppercase tracking-widest text-[#16C469]">
          Carregando Simulador SmartBid...
        </div>
      </div>
    );
  }

  if (authorized) {
    return <>{children({ onLogoutAccess: handleLogoutAccess })}</>;
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#02040D] px-4 py-10 text-white">
      <div className="w-full max-w-md rounded-2xl border border-[#16C469]/35 bg-gradient-to-b from-[#0A1812] to-[#060A15] p-7 shadow-[0_24px_80px_rgba(22,196,105,0.14)] sm:p-8">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#16C469]/40 bg-[#16C469]/15 font-mono text-base font-black text-[#16C469]">
            SB
          </div>
          <div>
            <div className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#D8AC69]">
              SMARTBID HUB • ACESSO DO COMPRADOR
            </div>
            <h1 className="text-lg font-extrabold tracking-tight text-white">
              Simulador de Escala 5x2 & Carga Horária
            </h1>
          </div>
        </div>

        {step === "email" && (
          <>
            <p className="mt-4 text-xs leading-relaxed text-slate-300">
              Acesse usando <strong className="text-white">o mesmo e-mail da sua compra na Hotmart</strong>. Se for o seu primeiro acesso, você criará sua senha pessoal na próxima tela em 10 segundos.
            </p>

            <form onSubmit={handleCheckEmail} className="mt-5 space-y-3.5">
              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-300">
                  <Mail className="h-3.5 w-3.5 text-[#16C469]" />
                  E-mail da Compra
                </label>
                <input
                  type="email"
                  required
                  autoFocus
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="seuemail@empresa.com.br"
                  className="w-full rounded-lg border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm font-semibold text-white placeholder:text-slate-500 focus:border-[#16C469] focus:outline-none"
                />
              </div>

              {error && (
                <div className="rounded-lg border border-red-500/40 bg-red-950/50 px-3 py-2 text-xs font-medium text-red-200">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#16C469] px-5 py-3 text-xs font-extrabold uppercase tracking-wider text-[#03140A] transition hover:bg-[#22D678] disabled:opacity-50"
              >
                <span>{submitting ? "Verificando..." : "Continuar"}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <div className="mt-4 text-center">
              <button
                type="button"
                onClick={() => {
                  setError("");
                  setStep("vip_code");
                }}
                className="text-[11px] font-semibold text-slate-400 underline underline-offset-4 hover:text-[#D8AC69]"
              >
                Tenho um código de acesso VIP
              </button>
            </div>
          </>
        )}

        {step === "set_password" && (
          <>
            <p className="mt-4 text-xs leading-relaxed text-slate-300">
              {buyerName ? (
                <>
                  Olá, <strong className="text-white">{buyerName}</strong>!{" "}
                </>
              ) : null}
              Compra confirmada para <strong className="text-[#16C469]">{email}</strong>. Crie sua senha pessoal para acessar no celular ou computador:
            </p>

            <form onSubmit={handleSetPassword} className="mt-5 space-y-3.5">
              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-300">
                  <Lock className="h-3.5 w-3.5 text-[#16C469]" />
                  Crie sua Senha (mín. 6 caracteres)
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  autoFocus
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-lg border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm font-semibold text-white placeholder:text-slate-500 focus:border-[#16C469] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-300">
                  <Lock className="h-3.5 w-3.5 text-[#16C469]" />
                  Confirme sua Senha
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-lg border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm font-semibold text-white placeholder:text-slate-500 focus:border-[#16C469] focus:outline-none"
                />
              </div>

              {error && (
                <div className="rounded-lg border border-red-500/40 bg-red-950/50 px-3 py-2 text-xs font-medium text-red-200">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#16C469] px-5 py-3 text-xs font-extrabold uppercase tracking-wider text-[#03140A] transition hover:bg-[#22D678] disabled:opacity-50"
              >
                <span>{submitting ? "Salvando..." : "Criar Senha e Liberar Acesso"}</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setError("");
                  setStep("email");
                }}
                className="inline-flex w-full items-center justify-center gap-1.5 text-[11px] font-semibold text-slate-400 hover:text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Trocar e-mail
              </button>
            </form>
          </>
        )}

        {step === "login" && (
          <>
            <p className="mt-4 text-xs leading-relaxed text-slate-300">
              Bem-vindo de volta{buyerName ? `, ${buyerName}` : ""}! Digite a senha cadastrada para{" "}
              <strong className="text-[#16C469]">{email}</strong>:
            </p>

            <form onSubmit={handleLogin} className="mt-5 space-y-3.5">
              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-300">
                  <Lock className="h-3.5 w-3.5 text-[#16C469]" />
                  Sua Senha
                </label>
                <input
                  type="password"
                  required
                  autoFocus
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-lg border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm font-semibold text-white placeholder:text-slate-500 focus:border-[#16C469] focus:outline-none"
                />
              </div>

              {error && (
                <div className="rounded-lg border border-red-500/40 bg-red-950/50 px-3 py-2 text-xs font-medium text-red-200">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#16C469] px-5 py-3 text-xs font-extrabold uppercase tracking-wider text-[#03140A] transition hover:bg-[#22D678] disabled:opacity-50"
              >
                <span>{submitting ? "Entrando..." : "Entrar no Simulador"}</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setError("");
                  setStep("email");
                }}
                className="inline-flex w-full items-center justify-center gap-1.5 text-[11px] font-semibold text-slate-400 hover:text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Trocar e-mail
              </button>

              <div className="pt-1 text-center">
                <a
                  href={`https://wa.me/5541996672753?text=${encodeURIComponent(
                    `Olá! Esqueci minha senha de acesso ao Simulador de Escalas 5x2. Meu e-mail de compra na Hotmart é: ${email.trim()}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[11px] font-medium text-slate-400 underline underline-offset-4 hover:text-[#16C469]"
                >
                  Esqueceu sua senha? Fale com o suporte no WhatsApp
                </a>
              </div>
            </form>
          </>
        )}

        {step === "vip_code" && (
          <>
            <p className="mt-4 text-xs leading-relaxed text-slate-300">
              Digite abaixo a <strong className="text-white">Chave VIP / Cortesia</strong> para liberar o simulador:
            </p>

            <form onSubmit={handleVipCode} className="mt-5 space-y-3.5">
              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-300">
                  <KeyRound className="h-3.5 w-3.5 text-[#16C469]" />
                  Código VIP
                </label>
                <input
                  type="password"
                  autoFocus
                  value={vipCode}
                  onChange={(e) => setVipCode(e.target.value)}
                  placeholder="Digite seu código VIP..."
                  className="w-full rounded-lg border border-white/15 bg-black/50 px-3.5 py-2.5 font-mono text-sm font-bold tracking-wider text-white placeholder:text-slate-500 focus:border-[#16C469] focus:outline-none"
                />
              </div>

              {error && (
                <div className="rounded-lg border border-red-500/40 bg-red-950/50 px-3 py-2 text-xs font-medium text-red-200">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#16C469] px-5 py-3 text-xs font-extrabold uppercase tracking-wider text-[#03140A] transition hover:bg-[#22D678] disabled:opacity-50"
              >
                <Lock className="h-3.5 w-3.5" />
                <span>{submitting ? "Verificando..." : "Liberar Simulador Web"}</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setError("");
                  setStep("email");
                }}
                className="inline-flex w-full items-center justify-center gap-1.5 text-[11px] font-semibold text-slate-400 hover:text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Voltar para acesso por e-mail
              </button>
            </form>
          </>
        )}

        <div className="mt-5 flex items-center gap-2 border-t border-white/10 pt-4 text-[11px] text-slate-400">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[#D8AC69]" />
          <span>
            Acesso automático para assinantes SmartBid Hub e compradores verificados pela Hotmart.
          </span>
        </div>
      </div>
    </div>
  );
}
