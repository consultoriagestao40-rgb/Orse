import type { Metadata } from 'next';
import { ScheduleSimulatorDashboard } from '@/components/simulador-escalas/ScheduleSimulatorDashboard';

export const metadata: Metadata = {
  title: 'Simulador de Carga Horária & Escala 5x2 (EC 141/2026) • SmartBid Hub',
  description:
    'Simulador profissional de escalas de trabalho (5x2 42h/40h/36h, 6x1, 12x36) adaptado à EC 141/2026 com cálculo automático de horário de saída, hora noturna reduzida (52m30s), programação mensal de folgas e exportação para Excel e PDF.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function SimuladorEscalasPage() {
  return <ScheduleSimulatorDashboard />;
}
