import React, { useMemo, useState } from 'react';
import {
  Layers,
  DollarSign,
  Award,
  Plus,
  Trash2,
  AlertCircle,
  CheckCircle2,
  Search,
  Sparkles,
  Tag,
  ShieldCheck,
} from 'lucide-react';
import api from '../../api/axios';
import toast from 'react-hot-toast';

export const FeeSettingsTabs: React.FC<{
  type: 'fee-group' | 'fee-head' | 'fee-concession';
  data: any[];
  groups?: any[]; // For fee-head
  onRefresh: () => void;
}> = ({ type, data, groups = [], onRefresh }) => {
  const [saving, setSaving] = useState(false);

  // Form State
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [groupId, setGroupId] = useState(''); // for fee-head
  const [optional, setOptional] = useState(false); // for fee-head
  const [cType, setCType] = useState('PERCENT'); // for concession
  const [value, setValue] = useState(''); // for concession

  // List Search & Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [headFilter, setHeadFilter] = useState<'ALL' | 'MANDATORY' | 'OPTIONAL'>('ALL');

  const getTitle = () => {
    if (type === 'fee-group') return 'Fee Groups';
    if (type === 'fee-head') return 'Fee Heads';
    return 'Fee Concessions';
  };

  const getSingularTitle = () => {
    if (type === 'fee-group') return 'Fee Group';
    if (type === 'fee-head') return 'Fee Head';
    return 'Concession';
  };

  const getSubtitle = () => {
    if (type === 'fee-head') {
      return 'Types of fees charged, e.g. Tuition, Transport, Exam. Tick "Optional" for fees only some students pay (Book Fee, Tie-Belt ...) — you then choose per student on the admission form or fee collection page.';
    }
    if (type === 'fee-group') {
      return 'Organize related fee heads into logical groups for structured billing and reporting.';
    }
    return 'Define percentage or fixed discount rules that can be applied to eligible students.';
  };

  const getIcon = () => {
    if (type === 'fee-group') return <Layers className="w-5 h-5 text-emerald-600" />;
    if (type === 'fee-head') return <DollarSign className="w-5 h-5 text-indigo-600" />;
    return <Award className="w-5 h-5 text-rose-600" />;
  };

  const groupNameMap = useMemo(() => {
    const map = new Map<string, string>();
    groups.forEach((g) => {
      if (g?.id) map.set(String(g.id), g.name || '');
    });
    return map;
  }, [groups]);

  const stats = useMemo(() => {
    const total = data.length;
    if (type === 'fee-head') {
      const optionalCount = data.filter((d) => Boolean(d.optional)).length;
      const mandatoryCount = total - optionalCount;
      const groupedCount = data.filter((d) => Boolean(d.groupId || d.group?.id)).length;
      return [
        {
          label: 'Total Fee Heads',
          value: total,
          bg: 'bg-blue-50/80 border-blue-200/80',
          text: 'text-blue-700',
          iconBg: 'bg-white text-blue-600 border-blue-100',
          icon: <DollarSign className="w-4 h-4" />,
        },
        {
          label: 'Mandatory (Class-Wide)',
          value: mandatoryCount,
          bg: 'bg-emerald-50/80 border-emerald-200/80',
          text: 'text-emerald-700',
          iconBg: 'bg-white text-emerald-600 border-emerald-100',
          icon: <ShieldCheck className="w-4 h-4" />,
        },
        {
          label: 'Optional (Per-Student)',
          value: optionalCount,
          bg: 'bg-amber-50/80 border-amber-200/80',
          text: 'text-amber-700',
          iconBg: 'bg-white text-amber-600 border-amber-100',
          icon: <Sparkles className="w-4 h-4" />,
        },
        {
          label: 'Linked to Groups',
          value: groupedCount,
          bg: 'bg-indigo-50/80 border-indigo-200/80',
          text: 'text-indigo-700',
          iconBg: 'bg-white text-indigo-600 border-indigo-100',
          icon: <Layers className="w-4 h-4" />,
        },
      ];
    }
    if (type === 'fee-group') {
      const withDesc = data.filter((d) => Boolean(d.description?.trim())).length;
      return [
        {
          label: 'Total Fee Groups',
          value: total,
          bg: 'bg-emerald-50/80 border-emerald-200/80',
          text: 'text-emerald-700',
          iconBg: 'bg-white text-emerald-600 border-emerald-100',
          icon: <Layers className="w-4 h-4" />,
        },
        {
          label: 'Documented Groups',
          value: withDesc,
          bg: 'bg-blue-50/80 border-blue-200/80',
          text: 'text-blue-700',
          iconBg: 'bg-white text-blue-600 border-blue-100',
          icon: <Tag className="w-4 h-4" />,
        },
      ];
    }
    const percentCount = data.filter((d) => d.type === 'PERCENT').length;
    const fixedCount = data.filter((d) => d.type !== 'PERCENT').length;
    return [
      {
        label: 'Total Concessions',
        value: total,
        bg: 'bg-rose-50/80 border-rose-200/80',
        text: 'text-rose-700',
        iconBg: 'bg-white text-rose-600 border-rose-100',
        icon: <Award className="w-4 h-4" />,
      },
      {
        label: 'Percentage Rules',
        value: percentCount,
        bg: 'bg-indigo-50/80 border-indigo-200/80',
        text: 'text-indigo-700',
        iconBg: 'bg-white text-indigo-600 border-indigo-100',
        icon: <Sparkles className="w-4 h-4" />,
      },
      {
        label: 'Fixed Amount Rules',
        value: fixedCount,
        bg: 'bg-emerald-50/80 border-emerald-200/80',
        text: 'text-emerald-700',
        iconBg: 'bg-white text-emerald-600 border-emerald-100',
        icon: <DollarSign className="w-4 h-4" />,
      },
    ];
  }, [data, type]);

  const filteredData = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return data.filter((item) => {
      if (type === 'fee-head') {
        if (headFilter === 'OPTIONAL' && !item.optional) return false;
        if (headFilter === 'MANDATORY' && item.optional) return false;
      }
      if (!q) return true;
      const gName = item.group?.name || (item.groupId ? groupNameMap.get(String(item.groupId)) : '') || '';
      return (
        String(item.name || '').toLowerCase().includes(q) ||
        String(item.description || '').toLowerCase().includes(q) ||
        String(gName).toLowerCase().includes(q)
      );
    });
  }, [data, searchQuery, headFilter, type, groupNameMap]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload: any = { name };
      let endpoint = '';

      if (type === 'fee-group') {
        endpoint = '/api/fees/groups';
        payload.description = description;
      } else if (type === 'fee-head') {
        endpoint = '/api/fees/heads';
        payload.description = description;
        payload.groupId = groupId || null;
        payload.optional = optional;
      } else {
        endpoint = '/api/fees/concessions';
        payload.type = cType;
        payload.value = Number(value);
      }

      await api.post(endpoint, payload);
      toast.success(`${getSingularTitle()} added successfully!`);
      setName('');
      setDescription('');
      setValue('');
      setGroupId('');
      setOptional(false);
      onRefresh();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this item?')) return;
    try {
      const endpoint =
        type === 'fee-group'
          ? '/api/fees/groups'
          : type === 'fee-head'
            ? '/api/fees/heads'
            : '/api/fees/concessions';
      await api.delete(`${endpoint}/${id}`);
      toast.success('Deleted successfully');
      onRefresh();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Delete failed');
    }
  };

  return (
    <div className="min-h-[600px] animate-fade-in space-y-5">
      {/* Page Title & Summary Strip */}
      <div className="flex flex-col gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 shadow-sm flex items-center justify-center shrink-0 mt-0.5">
            {getIcon()}
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">{getTitle()}</h2>
            <p className="text-sm text-slate-500 leading-relaxed max-w-4xl mt-0.5">{getSubtitle()}</p>
          </div>
        </div>

        {/* Pastel KPI Summary Row */}
        <div
          className={`grid gap-3 ${
            stats.length === 4
              ? 'grid-cols-2 lg:grid-cols-4'
              : stats.length === 3
                ? 'grid-cols-1 sm:grid-cols-3'
                : 'grid-cols-2 max-w-xl'
          }`}
        >
          {stats.map((stat) => (
            <div
              key={stat.label}
              className={`rounded-xl border px-4 py-3 flex items-center justify-between transition-all hover:shadow-sm ${stat.bg}`}
            >
              <div>
                <p className="text-xs font-semibold text-slate-600">{stat.label}</p>
                <p className={`text-2xl font-extrabold mt-0.5 ${stat.text}`}>{stat.value}</p>
              </div>
              <div className={`w-9 h-9 rounded-lg border flex items-center justify-center shadow-xs ${stat.iconBg}`}>
                {stat.icon}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Two Column Layout: Left Form (4 cols) + Right List/Table (8 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Add Form Card */}
        <div className="lg:col-span-4 lg:sticky lg:top-6 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="bg-gradient-to-r from-indigo-50/90 via-blue-50/80 to-sky-50/70 px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-white border border-indigo-100 flex items-center justify-center shadow-2xs">
                <Plus className="w-4 h-4 text-indigo-600" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-sm">Add {getSingularTitle()}</h3>
                <p className="text-[11px] text-slate-500">Create a new {getSingularTitle().toLowerCase()}</p>
              </div>
            </div>
          </div>

          <form onSubmit={handleSave} className="p-5 space-y-4">
            {/* Name Field */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50/40 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all text-sm text-slate-900 placeholder:text-slate-400"
                placeholder={
                  type === 'fee-head'
                    ? 'e.g. Tuition Fee'
                    : type === 'fee-group'
                      ? 'e.g. Academic Fees'
                      : 'e.g. Sibling Discount'
                }
              />
            </div>

            {/* Fee Head: Group Selection */}
            {type === 'fee-head' && (
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  Fee Group
                </label>
                <select
                  value={groupId}
                  onChange={(e) => setGroupId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50/40 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all text-sm text-slate-800"
                >
                  <option value="">None (Ungrouped)</option>
                  {groups.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Description for Fee Group and Fee Head */}
            {type !== 'fee-concession' && (
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50/40 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all text-sm text-slate-900 placeholder:text-slate-400 resize-none"
                  placeholder="Optional description..."
                />
              </div>
            )}

            {/* Fee Head: Optional Checkbox */}
            {type === 'fee-head' && (
              <label
                className={`block rounded-xl border p-3.5 cursor-pointer transition-all ${
                  optional
                    ? 'bg-amber-50/70 border-amber-300 shadow-2xs'
                    : 'bg-slate-50/80 border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <input
                    type="checkbox"
                    checked={optional}
                    onChange={(e) => setOptional(e.target.checked)}
                    className="mt-0.5 w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-2 focus:ring-indigo-500/30"
                  />
                  <div className="flex-1">
                    <span className="font-semibold text-sm text-slate-900 block">
                      Optional — select per student
                    </span>
                    <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                      Leave unchecked for mandatory class-wide fees (Tuition, Exam). Tick for per-student add-ons (Books, Uniform, Tie-Belt).
                    </p>
                  </div>
                </div>
              </label>
            )}

            {/* Concession: Type & Value */}
            {type === 'fee-concession' && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                    Type <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={cType}
                    onChange={(e) => setCType(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50/40 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all text-sm text-slate-800"
                  >
                    <option value="PERCENT">Percent (%)</option>
                    <option value="FIXED">Fixed (₹)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                    Value <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    step={cType === 'PERCENT' ? '0.1' : '1'}
                    value={value}
                    onChange={(e) => setValue(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50/40 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all text-sm text-slate-900"
                    placeholder={cType === 'PERCENT' ? '10' : '5000'}
                  />
                </div>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={saving}
              className="w-full px-4 py-2.5 bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 disabled:opacity-60 text-white rounded-xl font-semibold text-sm transition-all flex items-center justify-center gap-2 shadow-sm hover:shadow"
            >
              {saving ? (
                'Adding...'
              ) : (
                <>
                  <Plus className="w-4 h-4" /> Add {getSingularTitle()}
                </>
              )}
            </button>
          </form>
        </div>

        {/* RIGHT COLUMN: List / Table Card */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          {/* Card Header with Search & Filters */}
          <div className="bg-gradient-to-r from-slate-50 via-blue-50/60 to-indigo-50/50 px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <h3 className="font-bold text-slate-900 text-base">{getTitle()}</h3>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-100 text-indigo-700">
                {filteredData.length}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {type === 'fee-head' && (
                <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200">
                  {(['ALL', 'MANDATORY', 'OPTIONAL'] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setHeadFilter(tab)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                        headFilter === tab
                          ? 'bg-white text-indigo-700 shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {tab === 'ALL' ? 'All' : tab === 'MANDATORY' ? 'Mandatory' : 'Optional'}
                    </button>
                  ))}
                </div>
              )}

              <div className="relative flex-1 sm:w-52">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={`Search ${getTitle().toLowerCase()}...`}
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none text-slate-800 placeholder:text-slate-400"
                />
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50/90 border-b border-slate-200">
                <tr className="text-left text-slate-500 uppercase text-[11px] font-bold tracking-wider">
                  <th className="py-3.5 px-5">Name</th>
                  {type === 'fee-head' && <th className="py-3.5 px-4">Group</th>}
                  {type === 'fee-head' && <th className="py-3.5 px-4">Description</th>}
                  {type === 'fee-head' && <th className="py-3.5 px-4 text-center">Type</th>}
                  {type === 'fee-head' && <th className="py-3.5 px-4 text-center">Used In</th>}
                  {type === 'fee-group' && <th className="py-3.5 px-4">Description</th>}
                  {type === 'fee-concession' && (
                    <>
                      <th className="py-3.5 px-4">Type</th>
                      <th className="py-3.5 px-4">Value</th>
                    </>
                  )}
                  <th className="py-3.5 px-5 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredData.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-14 text-center">
                      <div className="flex flex-col items-center gap-2">
                        <div className="w-12 h-12 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-center">
                          <AlertCircle className="w-6 h-6 text-slate-300" />
                        </div>
                        <p className="text-slate-600 font-semibold text-sm">No records found</p>
                        <p className="text-slate-400 text-xs">
                          {searchQuery || headFilter !== 'ALL'
                            ? 'Try adjusting your search or filter criteria.'
                            : `Use the form on the left to add your first ${getSingularTitle().toLowerCase()}.`}
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredData.map((item) => {
                    const resolvedGroup =
                      item.group?.name || (item.groupId ? groupNameMap.get(String(item.groupId)) : '');
                    const structuresCount = item._count?.structures ?? item.structuresCount ?? 0;

                    return (
                      <tr key={item.id} className="hover:bg-slate-50/80 transition-colors group">
                        <td className="py-3.5 px-5">
                          <div className="font-semibold text-slate-900">{item.name}</div>
                        </td>

                        {type === 'fee-head' && (
                          <>
                            <td className="py-3.5 px-4">
                              {resolvedGroup ? (
                                <span className="inline-flex items-center gap-1 bg-indigo-50 text-indigo-700 px-2.5 py-1 rounded-lg text-xs font-semibold border border-indigo-200/80">
                                  <Layers className="w-3 h-3" /> {resolvedGroup}
                                </span>
                              ) : (
                                <span className="text-slate-400 text-xs">—</span>
                              )}
                            </td>
                            <td className="py-3.5 px-4 text-slate-600 max-w-[200px] truncate" title={item.description || ''}>
                              {item.description || <span className="text-slate-400">—</span>}
                            </td>
                            <td className="py-3.5 px-4 text-center">
                              {item.optional ? (
                                <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-700 px-2.5 py-1 rounded-lg text-xs font-bold border border-amber-200">
                                  <CheckCircle2 className="w-3 h-3" /> Optional
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-lg text-xs font-bold border border-emerald-200">
                                  Mandatory
                                </span>
                              )}
                            </td>
                            <td className="py-3.5 px-4 text-center">
                              <span className="inline-flex items-center bg-blue-50 text-blue-700 px-2.5 py-1 rounded-lg text-xs font-bold border border-blue-200/80">
                                {structuresCount} {structuresCount === 1 ? 'structure' : 'structures'}
                              </span>
                            </td>
                          </>
                        )}

                        {type === 'fee-group' && (
                          <td className="py-3.5 px-4 text-slate-600">
                            {item.description || <span className="text-slate-400">—</span>}
                          </td>
                        )}

                        {type === 'fee-concession' && (
                          <>
                            <td className="py-3.5 px-4">
                              <span className="inline-flex bg-purple-50 text-purple-700 px-2.5 py-1 rounded-lg text-xs font-bold border border-purple-200">
                                {item.type}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 font-bold text-slate-900">
                              {item.type === 'PERCENT' ? `${item.value}%` : `₹${item.value}`}
                            </td>
                          </>
                        )}

                        <td className="py-3.5 px-5">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              onClick={() => handleDelete(item.id)}
                              className="p-2 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-xl transition-colors"
                              title="Delete"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
