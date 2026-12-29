import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  FileCheck2,
  ShieldCheck,
  FileOutput,
  Award,
  HeartHandshake,
  ReceiptIndianRupee,
  Palette,
  ScrollText,
  ChevronRight,
  ArrowUpRight,
} from 'lucide-react';
import api from '../../api/axios';
import { PageHeader } from '../../components/UI/PageHeader';
import { Badge } from '../../components/shadcn';
import { cn } from '../../lib/utils';

interface CertHubCard {
  id: string;
  title: string;
  badge?: string;
  badgeVariant?: 'default' | 'secondary' | 'success' | 'warning' | 'info';
  icon: React.ReactElement;
  iconGrad: string;
  accentBar: string;
  glow: string;
  route: string;
  isExternal?: boolean;
}

const EASE_OUT: [number, number, number, number] = [0.16, 1, 0.3, 1];

export const CertificateManagementPage: React.FC = () => {
  const navigate = useNavigate();
  const [issuedCount, setIssuedCount] = useState<number | null>(null);
  const [templateCount, setTemplateCount] = useState<number | null>(null);

  useEffect(() => {
    Promise.all([
      api.get('/api/certificates', { params: { limit: 1 } }).catch(() => null),
      api.get('/api/certificates/templates').catch(() => null),
    ]).then(([certRes, tplRes]: any[]) => {
      const stats = certRes?.data?.data?.stats || certRes?.data?.stats;
      if (stats?.total != null) setIssuedCount(Number(stats.total));
      const tpls = tplRes?.data?.data || tplRes?.data;
      if (Array.isArray(tpls)) setTemplateCount(tpls.length);
    });
  }, []);

  const cards: CertHubCard[] = [
    {
      id: 'study',
      title: 'Study Certificate',
      badge: 'A4',
      badgeVariant: 'info',
      icon: <FileCheck2 />,
      iconGrad: 'from-sky-500 to-blue-600',
      accentBar: 'from-sky-500 via-blue-500 to-indigo-500',
      glow: 'rgba(14, 165, 233, 0.42)',
      route: '/office-tools/study-certificate?mode=STUDY_CONDUCT',
    },
    {
      id: 'bonafide',
      title: 'Bonafide Certificate',
      badge: 'A4',
      badgeVariant: 'default',
      icon: <ShieldCheck />,
      iconGrad: 'from-indigo-600 to-violet-600',
      accentBar: 'from-indigo-500 via-violet-500 to-purple-500',
      glow: 'rgba(99, 102, 241, 0.42)',
      route: '/office-tools/study-certificate?mode=BONAFIDE',
    },
    {
      id: 'transfer',
      title: 'Transfer Certificate',
      badge: 'TC / RS',
      badgeVariant: 'warning',
      icon: <FileOutput />,
      iconGrad: 'from-amber-500 to-orange-600',
      accentBar: 'from-amber-500 via-orange-500 to-rose-500',
      glow: 'rgba(245, 158, 11, 0.42)',
      route: '/office-tools/transfer-certificate',
    },
    {
      id: 'conduct',
      title: 'Conduct Certificate',
      badge: 'QR + PDF',
      badgeVariant: 'success',
      icon: <Award />,
      iconGrad: 'from-emerald-500 to-teal-600',
      accentBar: 'from-emerald-500 via-teal-500 to-cyan-500',
      glow: 'rgba(16, 185, 129, 0.42)',
      route: '/certificates/issue?type=CONDUCT',
    },
    {
      id: 'character',
      title: 'Character Certificate',
      badge: 'QR + PDF',
      badgeVariant: 'info',
      icon: <HeartHandshake />,
      iconGrad: 'from-cyan-500 to-sky-600',
      accentBar: 'from-cyan-500 via-sky-500 to-blue-500',
      glow: 'rgba(6, 182, 212, 0.42)',
      route: '/certificates/issue?type=CHARACTER',
    },
    {
      id: 'fee',
      title: 'Fee Certificate',
      badge: '80C / Dues',
      badgeVariant: 'success',
      icon: <ReceiptIndianRupee />,
      iconGrad: 'from-green-500 to-emerald-600',
      accentBar: 'from-green-500 via-emerald-500 to-teal-500',
      glow: 'rgba(34, 197, 94, 0.42)',
      route: '/certificates/issue?type=FEE',
    },
    {
      id: 'designer',
      title: 'Custom Designer',
      badge: templateCount != null ? `${templateCount} Saved` : 'Builder',
      badgeVariant: 'default',
      icon: <Palette />,
      iconGrad: 'from-fuchsia-600 to-pink-600',
      accentBar: 'from-fuchsia-500 via-pink-500 to-rose-500',
      glow: 'rgba(217, 70, 239, 0.42)',
      route: '/certificates/designer',
    },
    {
      id: 'register',
      title: 'Issued Register',
      badge: issuedCount != null ? `${issuedCount}` : 'Log',
      badgeVariant: 'secondary',
      icon: <ScrollText />,
      iconGrad: 'from-slate-700 to-indigo-700',
      accentBar: 'from-slate-600 via-indigo-500 to-blue-500',
      glow: 'rgba(71, 85, 105, 0.4)',
      route: '/certificates/register',
    },
  ];

  return (
    <div className="relative flex flex-col h-full min-h-0 bg-[#F8FAFC] overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.42]"
        style={{
          backgroundImage: 'radial-gradient(#cbd5e1 0.85px, transparent 0.85px)',
          backgroundSize: '22px 22px',
        }}
      />

      <PageHeader title="Certificate Management" icon={<Award className="w-5 h-5" />} />

      <div className="relative flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 lg:p-6">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-4 max-w-[1320px]">
          {cards.map((card, idx) => (
            <motion.button
              key={card.id}
              type="button"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, ease: EASE_OUT, delay: Math.min(idx * 0.03, 0.22) }}
              whileHover={{ y: -3 }}
              whileTap={{ scale: 0.975 }}
              onClick={() => navigate(card.route)}
              className="group relative text-left bg-white/95 backdrop-blur rounded-2xl border border-slate-200/85 hover:border-indigo-300 shadow-[0_2px_10px_-4px_rgba(15,23,42,0.08)] hover:shadow-[0_14px_30px_-14px_rgba(79,70,229,0.24)] overflow-hidden flex flex-col cursor-pointer transition-all duration-200"
            >
              <div className={cn('relative h-[3px] w-full bg-gradient-to-r', card.accentBar)} />
              <div className="relative p-4 flex flex-col gap-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="relative shrink-0">
                    <div
                      aria-hidden
                      className="absolute -inset-1 rounded-[18px] opacity-55 blur-md transition-opacity duration-300 group-hover:opacity-90"
                      style={{ background: card.glow }}
                    />
                    <div
                      className={cn(
                        'relative w-14 h-14 rounded-2xl bg-gradient-to-br text-white flex items-center justify-center ring-1 ring-inset ring-white/35 shadow-[0_10px_22px_-8px_rgba(15,23,42,0.35),inset_0_-3px_6px_rgba(0,0,0,0.16)] overflow-hidden transition-all duration-300 ease-out group-hover:scale-110 group-hover:-rotate-2',
                        card.iconGrad
                      )}
                    >
                      <div
                        aria-hidden
                        className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/35 via-white/10 to-transparent"
                      />
                      {React.cloneElement(card.icon as React.ReactElement<any>, {
                        className: 'relative z-10 w-7 h-7 drop-shadow-[0_2px_4px_rgba(15,23,42,0.28)]',
                        strokeWidth: 2,
                      })}
                    </div>
                  </div>
                  {card.badge ? (
                    <Badge variant={card.badgeVariant || 'default'} className="tabular-nums px-2 py-0.5 text-[10px]">
                      {card.badge}
                    </Badge>
                  ) : (
                    <ArrowUpRight className="w-4 h-4 text-slate-400" />
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 min-w-0">
                  <h3 className="text-[13px] sm:text-[13.5px] font-bold tracking-tight text-slate-900 group-hover:text-indigo-700 truncate">
                    {card.title}
                  </h3>
                  <ChevronRight className="w-3.5 h-3.5 text-indigo-500 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200 shrink-0" />
                </div>
              </div>
            </motion.button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default CertificateManagementPage;
