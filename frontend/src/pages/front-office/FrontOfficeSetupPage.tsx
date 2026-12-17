import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Building2, Plus, RefreshCw, Tags, Trash2, UserCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { PageHeader } from '../../components/UI/PageHeader';

interface MasterItem {
  id: string;
  name: string;
  description: string | null;
  isActive: boolean;
}

type SetupTab = 'ENQUIRY_TYPES' | 'VISITOR_PURPOSES';

const TAB_CONFIG: Record<SetupTab, { endpoint: string; label: string; placeholder: string }> = {
  ENQUIRY_TYPES: {
    endpoint: '/api/front-office/enquiry-types',
    label: 'Enquiry Type',
    placeholder: 'e.g. Admission Enquiry',
  },
  VISITOR_PURPOSES: {
    endpoint: '/api/front-office/visitor-purposes',
    label: 'Visitor Purpose',
    placeholder: 'e.g. Meeting with Principal',
  },
};

export const FrontOfficeSetupPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const paramTab = (searchParams.get('tab')?.toUpperCase() as SetupTab) || 'ENQUIRY_TYPES';
  const activeTab: SetupTab = paramTab in TAB_CONFIG ? paramTab : 'ENQUIRY_TYPES';

  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<MasterItem[]>([]);
  const [form, setForm] = useState({ name: '', description: '' });
  const [saving, setSaving] = useState(false);

  const config = TAB_CONFIG[activeTab];

  const loadItems = async () => {
    try {
      setLoading(true);
      const res: any = await api.get(TAB_CONFIG[activeTab].endpoint);
      setItems(Array.isArray(res?.data) ? res.data : []);
    } catch {
      toast.error(`Failed to load ${config.label}s`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadItems();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  const switchTab = (tab: SetupTab) => {
    setForm({ name: '', description: '' });
    setSearchParams({ tab });
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    try {
      setSaving(true);
      await api.post(config.endpoint, { name: form.name.trim(), description: form.description.trim() });
      toast.success(`${config.label} added`);
      setForm({ name: '', description: '' });
      await loadItems();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || `Failed to add ${config.label.toLowerCase()}`);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (item: MasterItem) => {
    try {
      await api.put(`${config.endpoint}/${item.id}`, { isActive: !item.isActive });
      setItems((prev) => prev.map((i) => (i.id === item.id ? { ...i, isActive: !i.isActive } : i)));
    } catch {
      toast.error('Failed to update status');
    }
  };

  const handleDelete = async (item: MasterItem) => {
    if (!window.confirm(`Delete "${item.name}"?`)) return;
    try {
      await api.delete(`${config.endpoint}/${item.id}`);
      setItems((prev) => prev.filter((i) => i.id !== item.id));
      toast.success(`${config.label} deleted`);
    } catch {
      toast.error(`Failed to delete ${config.label.toLowerCase()}`);
    }
  };

  return (
    <div className="flex-1 overflow-auto bg-[#F4F7FC]" style={{ minHeight: 'calc(100vh - 64px)' }}>
      <PageHeader
        title="Front Office Setup"
        icon={<Building2 className="w-5 h-5" />}
        action={
          <button
            type="button"
            onClick={loadItems}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 text-xs font-bold cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        }
      />

      <div className="p-4 sm:p-6 space-y-5">
        <div className="bg-white rounded-2xl border border-slate-200/90 p-2 shadow-2xs flex flex-wrap gap-2">
          {([
            { key: 'ENQUIRY_TYPES' as SetupTab, label: 'Enquiry Types', icon: Tags },
            { key: 'VISITOR_PURPOSES' as SetupTab, label: 'Visitor Purposes', icon: UserCheck },
          ]).map((t) => {
            const Icon = t.icon;
            const isActive = activeTab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => switchTab(t.key)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                  isActive
                    ? 'bg-[#0B63CE] text-white shadow-xs'
                    : 'bg-slate-50 text-slate-700 hover:bg-indigo-50 hover:text-indigo-700'
                }`}
              >
                <Icon className="w-4 h-4" />
                {t.label}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <form
            onSubmit={handleCreate}
            className="lg:col-span-4 bg-white rounded-3xl border border-slate-200/90 p-5 shadow-xs space-y-3.5 h-fit"
          >
            <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
              <Plus className="w-4 h-4 text-[#0B63CE]" />
              Add New {config.label}
            </h3>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Name *</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                placeholder={config.placeholder}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Description</label>
              <input
                type="text"
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                placeholder="Optional note"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="w-full py-2.5 rounded-xl bg-[#0B63CE] hover:bg-[#0952AD] text-white text-xs font-black cursor-pointer disabled:opacity-60"
            >
              {saving ? 'Saving...' : `Create ${config.label}`}
            </button>
          </form>

          <div className="lg:col-span-8 bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
            <div className="px-5 py-3.5 bg-[#EFF6FF] border-b border-slate-200 text-xs font-black text-[#1E293B]">
              Configured {config.label}s ({items.length})
            </div>
            {loading ? (
              <div className="py-14 text-center text-xs font-bold text-slate-400">Loading...</div>
            ) : items.length === 0 ? (
              <div className="py-14 text-center space-y-2">
                <Tags className="w-9 h-9 text-slate-300 mx-auto" />
                <p className="text-sm font-black text-slate-700">No {config.label.toLowerCase()}s configured yet</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {items.map((item) => (
                  <div key={item.id} className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-sm text-slate-900">{item.name}</span>
                        <span
                          className={`px-2 py-0.5 rounded-full border text-[10px] font-black ${
                            item.isActive
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-slate-100 text-slate-500 border-slate-200'
                          }`}
                        >
                          {item.isActive ? 'ACTIVE' : 'INACTIVE'}
                        </span>
                      </div>
                      {item.description && (
                        <p className="text-xs text-slate-500 mt-0.5 truncate">{item.description}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleToggleActive(item)}
                        className="px-2.5 py-1 rounded-full bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 text-[11px] font-extrabold cursor-pointer"
                      >
                        {item.isActive ? 'Disable' : 'Enable'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item)}
                        className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default FrontOfficeSetupPage;
