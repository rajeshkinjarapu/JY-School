import React, { useState } from 'react';
import { Layers, DollarSign, Award, Plus, Trash2, Edit3, X, Save, AlertCircle, CheckCircle2 } from 'lucide-react';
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

  const getTitle = () => {
    if (type === 'fee-group') return 'Fee Groups';
    if (type === 'fee-head') return 'Fee Heads';
    return 'Fee Concessions';
  };

  const getSubtitle = () => {
    if (type === 'fee-head') return 'Types of fees charged, e.g. Tuition, Transport, Exam. Tick "Optional" for fees only some students pay (Book Fee, Tie-Belt ...) — you then choose per student on the admission form or fee collection page.';
    if (type === 'fee-group') return 'Group similar fees together for better organization';
    return 'Define discount rules that can be applied to students';
  };

  const getIcon = () => {
    if (type === 'fee-group') return <Layers className="w-5 h-5 text-emerald-600" />;
    if (type === 'fee-head') return <DollarSign className="w-5 h-5 text-blue-600" />;
    return <Award className="w-5 h-5 text-rose-600" />;
  };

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
      toast.success(`${getTitle().slice(0, -1)} added successfully!`);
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
      const endpoint = type === 'fee-group' ? '/api/fees/groups' : type === 'fee-head' ? '/api/fees/heads' : '/api/fees/concessions';
      await api.delete(`${endpoint}/${id}`);
      toast.success('Deleted successfully');
      onRefresh();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Delete failed');
    }
  };

  return (
    <div className="min-h-[600px] animate-fade-in">
      {/* Header */}
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-1">{getTitle()}</h2>
        <p className="text-sm text-gray-500 leading-relaxed max-w-4xl">
          {getSubtitle()}
        </p>
      </div>

      {/* Two Column Layout */}
      <div className="grid lg:grid-cols-[380px,1fr] gap-6">
        {/* LEFT: Add Form Card */}
        <div className="bg-white rounded-xl border-2 border-gray-200 shadow-sm h-fit">
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 px-5 py-4 border-b-2 border-gray-200">
            <h3 className="font-bold text-gray-900 text-base">
              Add {type === 'fee-group' ? 'Fee Group' : type === 'fee-head' ? 'Fee Head' : 'Concession'}
            </h3>
          </div>
          
          <form onSubmit={handleSave} className="p-5 space-y-4">
            {/* Name Field */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 outline-none transition-all text-sm"
                placeholder={type === 'fee-head' ? 'e.g. Tuition Fee' : type === 'fee-group' ? 'e.g. Academic Fees' : 'e.g. Sibling Discount'}
              />
            </div>

            {/* Fee Head: Group Selection */}
            {type === 'fee-head' && (
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Group</label>
                <select
                  value={groupId}
                  onChange={(e) => setGroupId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 outline-none transition-all text-sm"
                >
                  <option value="">None</option>
                  {groups.map(g => (
                    <option key={g.id} value={g.id}>{g.name}</option>
                  ))}
                </select>
              </div>
            )}

            {/* Description for Fee Group and Fee Head */}
            {type !== 'fee-concession' && (
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Description</label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 outline-none transition-all text-sm resize-none"
                  placeholder="Optional description"
                />
              </div>
            )}

            {/* Fee Head: Optional Checkbox */}
            {type === 'fee-head' && (
              <div className="bg-blue-50/50 border border-blue-100 rounded-lg p-3.5">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={optional}
                    onChange={(e) => setOptional(e.target.checked)}
                    className="mt-0.5 w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500/30"
                  />
                  <div className="flex-1">
                    <span className="font-semibold text-sm text-gray-900 block">Optional — select per student</span>
                    <p className="text-xs text-gray-600 mt-0.5 leading-relaxed">
                      Leave it off for a fee the whole class pays (Tuition, Exam ...) as soon as it is in the class's fee structure. 
                      Tick it for a fee applied only in the students ticket on the admission form or the Collect Fee page.
                    </p>
                  </div>
                </label>
              </div>
            )}

            {/* Concession: Type & Value */}
            {type === 'fee-concession' && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">Type <span className="text-red-500">*</span></label>
                  <select
                    value={cType}
                    onChange={(e) => setCType(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 outline-none transition-all text-sm"
                  >
                    <option value="PERCENT">Percent (%)</option>
                    <option value="FIXED">Fixed (₹)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">Value <span className="text-red-500">*</span></label>
                  <input
                    type="number"
                    required
                    min="0"
                    step={cType === 'PERCENT' ? '0.1' : '1'}
                    value={value}
                    onChange={(e) => setValue(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 outline-none transition-all text-sm"
                    placeholder={cType === 'PERCENT' ? '10' : '5000'}
                  />
                </div>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={saving}
              className="w-full px-4 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white rounded-lg font-semibold transition-all flex items-center justify-center gap-2 shadow-sm"
            >
              {saving ? (
                'Adding...'
              ) : (
                <>
                  <Plus className="w-4 h-4" /> Add
                </>
              )}
            </button>
          </form>
        </div>

        {/* RIGHT: List Card */}
        <div className="bg-white rounded-xl border-2 border-gray-200 shadow-sm overflow-hidden">
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 px-5 py-4 border-b-2 border-gray-200">
            <h3 className="font-bold text-gray-900 text-base">{getTitle()}</h3>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-100 border-b border-gray-200">
                <tr className="text-left text-gray-600 uppercase text-xs tracking-wide">
                  <th className="py-3 px-4 font-bold">Name</th>
                  {type === 'fee-head' && <th className="py-3 px-4 font-bold">Description</th>}
                  {type === 'fee-head' && <th className="py-3 px-4 font-bold text-center">Optional</th>}
                  {type === 'fee-head' && <th className="py-3 px-4 font-bold text-center">Used In</th>}
                  {type === 'fee-group' && <th className="py-3 px-4 font-bold">Description</th>}
                  {type === 'fee-concession' && (
                    <>
                      <th className="py-3 px-4 font-bold">Type</th>
                      <th className="py-3 px-4 font-bold">Value</th>
                    </>
                  )}
                  <th className="py-3 px-4 font-bold text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {data.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center">
                      <div className="flex flex-col items-center gap-2">
                        <AlertCircle className="w-12 h-12 text-gray-300" />
                        <p className="text-gray-400 font-medium">No records found.</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  data.map((item) => (
                    <tr key={item.id} className="hover:bg-gray-50/70 transition-colors">
                      <td className="py-3 px-4 font-semibold text-gray-900">{item.name}</td>
                      
                      {type === 'fee-head' && (
                        <>
                          <td className="py-3 px-4 text-gray-600 max-w-xs truncate">
                            {item.description || <span className="text-gray-400">—</span>}
                          </td>
                          <td className="py-3 px-4 text-center">
                            {item.optional ? (
                              <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-700 px-2.5 py-1 rounded-md text-xs font-bold border border-amber-200">
                                <CheckCircle2 className="w-3 h-3" /> Yes
                              </span>
                            ) : (
                              <span className="text-gray-400 text-xs">—</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <span className="inline-flex items-center bg-blue-50 text-blue-700 px-2.5 py-1 rounded-md text-xs font-bold border border-blue-200">
                              0 structures
                            </span>
                          </td>
                        </>
                      )}
                      
                      {type === 'fee-group' && (
                        <td className="py-3 px-4 text-gray-600">{item.description || <span className="text-gray-400">—</span>}</td>
                      )}
                      
                      {type === 'fee-concession' && (
                        <>
                          <td className="py-3 px-4">
                            <span className="inline-flex bg-purple-50 text-purple-700 px-2.5 py-1 rounded-md text-xs font-bold border border-purple-200">
                              {item.type}
                            </span>
                          </td>
                          <td className="py-3 px-4 font-semibold text-gray-900">
                            {item.type === 'PERCENT' ? `${item.value}%` : `₹${item.value}`}
                          </td>
                        </>
                      )}
                      
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-center gap-1">
                          <button 
                            onClick={() => handleDelete(item.id)} 
                            className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
