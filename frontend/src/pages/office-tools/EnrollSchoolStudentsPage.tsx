import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, GraduationCap } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { PageHeader } from '../../components/UI/PageHeader';
import { LoadingSpinner } from '../../components/UI/LoadingSpinner';
import { SchoolStudentEnrollModal } from './SchoolStudentEnrollModal';
import type { SchoolBrandingInfo, TalentTestConfigData } from './talentTestPdf';
import { SCHOOL_NAME } from '../../config/branding';

export const EnrollSchoolStudentsPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const eventId = searchParams.get('eventId') || '1';
  const fromTarget = searchParams.get('from') || '';

  const [loading, setLoading] = useState(true);
  const [config, setConfig] = useState<TalentTestConfigData>({
    id: eventId,
    title: 'Srinivasa Ramanujan Talent Test',
    examDate: '',
    examTime: '',
    registrationFee: 50,
    isRegistrationOpen: true,
    passTitle: 'Hall Ticket',
  });
  const [school, setSchool] = useState<SchoolBrandingInfo>({
    schoolName: SCHOOL_NAME,
    schoolAddress: '',
    schoolPhone: '',
    schoolLogo: '',
  });

  useEffect(() => {
    let mounted = true;
    const loadEventMeta = async () => {
      try {
        setLoading(true);
        const res: any = await api.get(`/api/talent-test/events/${encodeURIComponent(eventId)}/registrations?limit=1`);
        if (!mounted) return;
        const payload = res?.data || {};
        if (payload.event || payload.config) setConfig(payload.event || payload.config);
        if (payload.school) setSchool(payload.school);
      } catch {
        toast.error('Failed to load event details');
      } finally {
        if (mounted) setLoading(false);
      }
    };
    loadEventMeta();
    return () => {
      mounted = false;
    };
  }, [eventId]);

  const backUrl =
    fromTarget === 'studio'
      ? `/office-tools/ramanujan-talent-test?eventId=${encodeURIComponent(eventId)}`
      : `/office-tools/ramanujan-talent-test/registrations?eventId=${encodeURIComponent(eventId)}&filter=ALL`;
  const backLabel = fromTarget === 'studio' ? 'Back to Event Studio' : 'Back to Registrations';

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center bg-[#F4F7FC]">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="h-[calc(100vh-64px)] flex flex-col bg-[#F4F7FC] text-slate-800 overflow-hidden">
      <PageHeader
        title="Enroll School Students"
        icon={<GraduationCap className="w-5 h-5" />}
        action={
          <button
            type="button"
            onClick={() => navigate(backUrl)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/20 text-xs font-extrabold cursor-pointer transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{backLabel}</span>
          </button>
        }
      />

      <div className="flex-1 min-h-0 flex flex-col p-3 sm:p-4 overflow-hidden">
        <SchoolStudentEnrollModal
          asPage
          open
          onClose={() => navigate(backUrl)}
          eventId={eventId}
          config={config}
          school={school}
          passLabel={config.passTitle || 'Hall Ticket'}
          onEnrolledSuccess={() => {}}
        />
      </div>
    </div>
  );
};

export default EnrollSchoolStudentsPage;
