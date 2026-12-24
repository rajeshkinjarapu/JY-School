import React, { useState, useEffect } from "react";
import { Trash2, CheckSquare, Briefcase, Edit3, X } from "lucide-react";
import toast from "react-hot-toast";

const DEFAULT_LEAVE_TYPES = [
  { id: "1", name: "Casual Leave", code: "CASUAL", maxDays: 12, role: "Staff", status: "Active", desc: "Personal & urgent needs" },
  { id: "2", name: "Sick Leave", code: "SICK", maxDays: 10, role: "Staff", status: "Active", desc: "Medical & health emergencies" },
  { id: "3", name: "Earned Leave", code: "EARNED", maxDays: 15, role: "Staff", status: "Active", desc: "Privilege / earned annual leave" },
];

const inferDefaultDays = (t: any): number => {
  if (typeof t.maxDays === "number" && !isNaN(t.maxDays)) return t.maxDays;
  const code = String(t.code || t.name || "").toUpperCase();
  if (code.includes("CASUAL")) return 12;
  if (code.includes("SICK")) return 10;
  if (code.includes("EARNED")) return 15;
  return 0;
};

const LeaveTypeTab: React.FC = () => {
  const [leaveTypes, setLeaveTypes] = useState<any[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formName, setFormName] = useState("");
  const [formMaxDays, setFormMaxDays] = useState<string>("12");
  const [formRole, setFormRole] = useState("Staff");
  const [formStatus, setFormStatus] = useState("Active");
  const [formDesc, setFormDesc] = useState("");

  useEffect(() => {
    const stored = localStorage.getItem("fin_leave_types");
    if (stored) {
      const parsed = JSON.parse(stored);
      const normalized = Array.isArray(parsed)
        ? parsed.map((t: any) => ({ ...t, maxDays: inferDefaultDays(t) }))
        : DEFAULT_LEAVE_TYPES;
      setLeaveTypes(normalized);
      localStorage.setItem("fin_leave_types", JSON.stringify(normalized));
    } else {
      setLeaveTypes(DEFAULT_LEAVE_TYPES);
      localStorage.setItem("fin_leave_types", JSON.stringify(DEFAULT_LEAVE_TYPES));
    }
  }, []);

  const saveTypes = (updated: any[]) => {
    setLeaveTypes(updated);
    localStorage.setItem("fin_leave_types", JSON.stringify(updated));
  };

  const resetForm = () => {
    setEditingId(null);
    setFormName("");
    setFormMaxDays("12");
    setFormRole("Staff");
    setFormStatus("Active");
    setFormDesc("");
  };

  const handleEdit = (t: any) => {
    setEditingId(t.id);
    setFormName(t.name || "");
    setFormMaxDays(String(t.maxDays ?? 0));
    setFormRole(t.role || "Staff");
    setFormStatus(t.status || "Active");
    setFormDesc(t.desc || "");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) {
      toast.error("Name is required");
      return;
    }
    const maxDaysNum = Math.max(0, parseInt(formMaxDays || "0", 10) || 0);
    if (editingId) {
      const updated = leaveTypes.map((t) =>
        t.id === editingId
          ? {
              ...t,
              name: formName.trim(),
              maxDays: maxDaysNum,
              role: formRole,
              status: formStatus,
              desc: formDesc.trim() || "Standard school leave policy",
            }
          : t
      );
      saveTypes(updated);
      toast.success("Leave Type updated successfully!");
      resetForm();
      return;
    }
    const newType = {
      id: Date.now().toString(),
      name: formName.trim(),
      maxDays: maxDaysNum,
      role: formRole,
      status: formStatus,
      desc: formDesc.trim() || "Standard school leave policy",
    };
    saveTypes([...leaveTypes, newType]);
    toast.success("Leave Type added successfully!");
    resetForm();
  };

  const handleDelete = (id: string) => {
    if (confirm("Are you sure you want to delete this leave type?")) {
      const updated = leaveTypes.filter((t) => t.id !== id);
      saveTypes(updated);
      toast.success("Leave Type deleted successfully!");
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Add Leave Type Card */}
      <div className="bg-white rounded-[24px] border border-[#DDD7F3] shadow-[0_6px_22px_-8px_rgba(79,70,229,0.1)] p-6 space-y-5">
        <div className="flex items-center gap-3 pb-3.5 border-b border-indigo-50">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#F2EDFF] to-[#DDD2FF] border border-[#D8CEF6] text-[#5B21B6] flex items-center justify-center">
            <Briefcase className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-base font-black text-[#1E1B4B]">
              {editingId ? "Edit Leave Type" : "Add Leave Type"}
            </h4>
            <p className="text-[11px] font-bold text-slate-400">
              {editingId ? "Update annual limit & policy" : "Configure policy categories"}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[11px] font-black text-slate-600 uppercase tracking-wider mb-1.5">
              Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              placeholder="e.g. Maternity Leave"
              className="w-full px-4 py-2.5 bg-[#F8FAFF] border border-indigo-100 rounded-xl text-sm font-bold text-[#1E1B4B] outline-none focus:border-[#5B21B6]"
              value={formName}
              onChange={(e) => setFormName(e.target.value)}
              required
            />
          </div>

          <div>
            <label className="block text-[11px] font-black text-slate-600 uppercase tracking-wider mb-1.5">
              Max Days / Year <span className="text-rose-500">*</span>
            </label>
            <input
              type="number"
              min={0}
              max={365}
              placeholder="e.g. 12"
              className="w-full px-4 py-2.5 bg-[#F8FAFF] border border-indigo-100 rounded-xl text-sm font-bold text-[#1E1B4B] outline-none focus:border-[#5B21B6]"
              value={formMaxDays}
              onChange={(e) => setFormMaxDays(e.target.value)}
              required
            />
          </div>

          <div>
            <label className="block text-[11px] font-black text-slate-600 uppercase tracking-wider mb-1.5">Applicable Role</label>
            <select
              className="w-full px-4 py-2.5 bg-[#F8FAFF] border border-indigo-100 rounded-xl text-sm font-bold text-[#1E1B4B] outline-none focus:border-[#5B21B6]"
              value={formRole}
              onChange={(e) => setFormRole(e.target.value)}
            >
              <option value="Staff">Staff</option>
              <option value="Teacher">Teacher</option>
              <option value="Student">Student</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-black text-slate-600 uppercase tracking-wider mb-1.5">
              Status <span className="text-rose-500">*</span>
            </label>
            <select
              className="w-full px-4 py-2.5 bg-[#F8FAFF] border border-indigo-100 rounded-xl text-sm font-bold text-[#1E1B4B] outline-none focus:border-[#5B21B6]"
              value={formStatus}
              onChange={(e) => setFormStatus(e.target.value)}
              required
            >
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-black text-slate-600 uppercase tracking-wider mb-1.5">Description</label>
            <textarea
              placeholder="Describe eligibility & limits..."
              rows={3}
              className="w-full px-4 py-2.5 bg-[#F8FAFF] border border-indigo-100 rounded-xl text-sm font-semibold text-[#1E1B4B] outline-none focus:border-[#5B21B6]"
              value={formDesc}
              onChange={(e) => setFormDesc(e.target.value)}
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="flex-1 py-3 bg-gradient-to-r from-[#5B21B6] to-[#7C3AED] hover:opacity-95 text-white font-black rounded-xl text-xs uppercase tracking-wider transition-all shadow-md flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <CheckSquare className="w-4 h-4" />
              {editingId ? "Update Leave Type" : "Save Leave Type"}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="py-3 px-3.5 bg-slate-100 hover:bg-slate-200 text-slate-600 font-black rounded-xl text-xs transition-all flex items-center justify-center cursor-pointer"
                title="Cancel Edit"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Existing Leave Types Table */}
      <div className="lg:col-span-2 bg-white rounded-[24px] border border-[#DDD7F3] shadow-[0_6px_22px_-8px_rgba(79,70,229,0.1)] overflow-hidden">
        <div className="px-6 py-4 border-b border-indigo-50 flex items-center justify-between">
          <h4 className="text-base font-black text-[#1E1B4B]">Configured Leave Types</h4>
          <span className="px-3 py-1 rounded-full bg-[#F2EDFF] text-[#5B21B6] border border-[#DDD7F3] text-xs font-black">
            {leaveTypes.length} Types
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="student-grid-table w-full text-sm text-left border-collapse">
            <thead>
              <tr className="bg-gradient-to-r from-[#7D3CEF] via-[#6D38EA] to-[#5B21B6]">
                <th className="py-3.5 px-4 font-black !text-white text-xs uppercase tracking-wider">#</th>
                <th className="py-3.5 px-4 font-black !text-white text-xs uppercase tracking-wider">Leave Name</th>
                <th className="py-3.5 px-4 font-black !text-white text-xs uppercase tracking-wider">Max / Yr</th>
                <th className="py-3.5 px-4 font-black !text-white text-xs uppercase tracking-wider">Policy Description</th>
                <th className="py-3.5 px-4 font-black !text-white text-xs uppercase tracking-wider">Role</th>
                <th className="py-3.5 px-4 font-black !text-white text-xs uppercase tracking-wider">Status</th>
                <th className="py-3.5 px-4 font-black !text-white text-xs uppercase tracking-wider text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-indigo-50">
              {leaveTypes.map((t, index) => (
                <tr key={t.id} className="hover:bg-[#F8FAFF] transition-colors">
                  <td className="py-3.5 px-4 font-bold text-slate-400 text-xs">{index + 1}</td>
                  <td className="py-3.5 px-4 font-black text-[#1E1B4B]">{t.name}</td>
                  <td className="py-3.5 px-4">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg bg-[#F2EDFF] text-[#5B21B6] border border-[#DDD7F3] text-[11px] font-black whitespace-nowrap">
                      {t.maxDays ?? 0} days/yr
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-slate-600 text-xs font-semibold">{t.desc}</td>
                  <td className="py-3.5 px-4">
                    <span className="px-2.5 py-0.5 rounded-lg bg-indigo-50 text-indigo-700 text-[11px] font-black">{t.role}</span>
                  </td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-black border ${t.status === "Active"
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                        : "bg-rose-50 text-rose-700 border-rose-200"
                        }`}
                    >
                      {t.status}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleEdit(t)}
                        className="p-2 rounded-xl bg-[#F8FAFF] hover:bg-[#EDE9FE] text-slate-400 hover:text-[#5B21B6] border border-indigo-100 transition-colors cursor-pointer"
                        title="Edit"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(t.id)}
                        className="p-2 rounded-xl bg-[#F8FAFF] hover:bg-rose-50 text-slate-400 hover:text-rose-600 border border-indigo-100 transition-colors cursor-pointer"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {leaveTypes.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400 font-bold text-sm">
                    No leave types configured.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default LeaveTypeTab;
