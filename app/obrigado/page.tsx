import type { Metadata } from 'next';
import Link from 'next/link';
import { Sora } from 'next/font/google';
import { ArrowRight, CheckCircle2, Mail, MessageCircle, ShieldCheck } from 'lucide-react';

export const dynamic = 'force-static';

const sora = Sora({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Compra Confirmada · SmartBid Hub',
  description:
    'Obrigado pela sua compra! Confira seu e-mail para acessar seus materiais da Hotmart imediatamente.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function ObrigadoPage() {
  return (
    <div
      className={`${sora.className} min-h-screen bg-[#02040D] text-white flex items-center justify-center px-4 py-12`}
    >
      <div className="w-full max-w-xl rounded-3xl border border-[#16C469]/40 bg-gradient-to-b from-[#0A1812] to-[#060A15] p-8 text-center shadow-[0_24px_80px_rgba(22,196,105,0.16)] sm:p-10">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#16C469]/15 border border-[#16C469]/40">
          <CheckCircle2 className="h-9 w-9 text-[#16C469]" />
        </div>

        <div className="mt-5 text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#D8AC69]">
          COMPRA CONFIRMADA COM SUCESSO
        </div>

        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
          Seu acesso já foi enviado!
        </h1>

        <p className="mt-3 text-sm leading-relaxed text-slate-300">
          Obrigado por escolher a <strong className="text-white">SmartBid</strong>. A Hotmart acabou
          de enviar o link oficial para baixar seus arquivos (e/ou acessar as aulas) diretamente no
          e-mail que você cadastrou na compra.
        </p>

        <div className="mt-6 rounded-2xl border border-white/10 bg-black/40 p-5 text-left space-y-3 text-xs sm:text-sm text-slate-300">
          <div className="flex items-start gap-3">
            <Mail className="h-5 w-5 shrink-0 text-[#16C469] mt-0.5" />
            <div>
              <strong className="text-white">1. Verifique sua Caixa de Entrada (ou Spam):</strong>{' '}
              procure pelo remetente <strong>Hotmart</strong> para fazer o download imediato.
            </div>
          </div>
          <div className="flex items-start gap-3">
            <ShieldCheck className="h-5 w-5 shrink-0 text-[#D8AC69] mt-0.5" />
            <div>
              <strong className="text-white">2. Acesso Vitalício & Garantia:</strong> você pode
              baixar e usar seus arquivos sempre que precisar em <em>consumer.hotmart.com</em>.
            </div>
          </div>
        </div>

        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <a
            href="https://consumer.hotmart.com"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#16C469] hover:bg-[#22D678] px-6 py-3.5 text-xs font-extrabold uppercase tracking-[0.07em] text-[#03140A] transition-colors"
          >
            <span>Acessar Minha Conta Hotmart</span>
            <ArrowRight className="h-4 w-4" />
          </a>

          <a
            href="https://wa.me/5541996672753?text=Ol%C3%A1!%20Acabei%20de%20comprar%20a%20Planilha%20FPV%20SmartBid%20e%20preciso%20de%20suporte."
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 px-5 py-3.5 text-xs font-bold text-slate-200 transition-colors"
          >
            <MessageCircle className="h-4 w-4 text-[#16C469]" />
            <span>Suporte no WhatsApp</span>
          </a>
        </div>

        <div className="mt-7 border-t border-white/10 pt-5 text-xs text-slate-400">
          Quer automatizar suas FPVs e propostas em nuvem?{' '}
          <Link href="/" className="font-bold text-[#F0CE99] underline underline-offset-4">
            Conheça o SmartBid Hub
          </Link>
        </div>
      </div>
    </div>
  );
}
