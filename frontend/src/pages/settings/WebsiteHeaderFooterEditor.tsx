import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  Eye,
  EyeOff,
  Layout,
  Link2,
  Menu,
  PanelBottom,
  Plus,
  RotateCcw,
  Save,
  Trash2,
} from 'lucide-react';
import {
  DEFAULT_FOOTER_CONFIG,
  DEFAULT_HEADER_CONFIG,
  type FooterColumn,
  type FooterLinkItem,
  type HeaderMenuItem,
  type HeaderSubItem,
  type WebsiteFooterConfig,
  type WebsiteHeaderConfig,
} from './websiteCmsTypes';

interface HeaderEditorProps {
  headerConfig: WebsiteHeaderConfig;
  setHeaderConfig: (cfg: WebsiteHeaderConfig) => void;
  saving: boolean;
  onSave: () => void;
  onReset: () => void;
}

export const WebsiteHeaderEditor: React.FC<HeaderEditorProps> = ({
  headerConfig,
  setHeaderConfig,
  saving,
  onSave,
  onReset,
}) => {
  const [expandedMenuId, setExpandedMenuId] = useState<string | null>('student-portal');

  const updateField = <K extends keyof WebsiteHeaderConfig>(key: K, val: WebsiteHeaderConfig[K]) => {
    setHeaderConfig({ ...headerConfig, [key]: val });
  };

  const moveNavItem = (index: number, dir: -1 | 1) => {
    const next = [...headerConfig.navItems];
    const target = index + dir;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    updateField('navItems', next);
  };

  const updateNavItem = (id: string, patch: Partial<HeaderMenuItem>) => {
    updateField(
      'navItems',
      headerConfig.navItems.map((m) => (m.id === id ? { ...m, ...patch } : m))
    );
  };

  const addTopMenu = () => {
    const newItem: HeaderMenuItem = {
      id: `menu-${Date.now()}`,
      label: 'New Menu',
      route: '/home',
      icon: 'fa-star',
      visible: true,
      dropdownTitle: 'Quick Links',
      children: [],
    };
    updateField('navItems', [...headerConfig.navItems, newItem]);
    setExpandedMenuId(newItem.id);
  };

  const deleteTopMenu = (id: string) => {
    if (!confirm('Delete this header menu item and its dropdown links?')) return;
    updateField(
      'navItems',
      headerConfig.navItems.filter((m) => m.id !== id)
    );
  };

  const addSubItem = (menuId: string) => {
    const sub: HeaderSubItem = {
      id: `sub-${Date.now()}`,
      label: 'New Option',
      route: '/home',
      icon: 'fa-circle-dot',
      visible: true,
    };
    updateField(
      'navItems',
      headerConfig.navItems.map((m) =>
        m.id === menuId ? { ...m, children: [...(m.children || []), sub] } : m
      )
    );
  };

  const updateSubItem = (menuId: string, subId: string, patch: Partial<HeaderSubItem>) => {
    updateField(
      'navItems',
      headerConfig.navItems.map((m) =>
        m.id === menuId
          ? {
              ...m,
              children: (m.children || []).map((c) => (c.id === subId ? { ...c, ...patch } : c)),
            }
          : m
      )
    );
  };

  const moveSubItem = (menuId: string, idx: number, dir: -1 | 1) => {
    updateField(
      'navItems',
      headerConfig.navItems.map((m) => {
        if (m.id !== menuId) return m;
        const arr = [...(m.children || [])];
        const target = idx + dir;
        if (target < 0 || target >= arr.length) return m;
        [arr[idx], arr[target]] = [arr[target], arr[idx]];
        return { ...m, children: arr };
      })
    );
  };

  const deleteSubItem = (menuId: string, subId: string) => {
    updateField(
      'navItems',
      headerConfig.navItems.map((m) =>
        m.id === menuId
          ? { ...m, children: (m.children || []).filter((c) => c.id !== subId) }
          : m
      )
    );
  };

  return (
    <div className="space-y-5 text-xs">
      {/* Row 1 Header Utility & Identity Controls */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center">
              <Layout className="w-5 h-5" />
            </span>
            <div>
              <h3 className="text-base font-black text-slate-900">
                Top Header Identity, Quick Buttons &amp; Visibility
              </h3>
              <p className="text-[11px] font-medium text-slate-500">
                Show, hide, rename, or change the destination link of every option in the website top header.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (confirm('Reset Header & Menus back to factory defaults?')) {
                  setHeaderConfig(DEFAULT_HEADER_CONFIG);
                  onReset();
                }
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Default
            </button>
            <button
              type="button"
              onClick={onSave}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white font-black shadow-xs cursor-pointer disabled:opacity-60"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? 'Saving...' : 'Save Header Live'}
            </button>
          </div>
        </div>

        {/* 3-line School Name Identity */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 p-4 rounded-2xl bg-slate-50/70 border border-slate-200">
          <div>
            <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1.5">
              Top Super Title
            </label>
            <input
              type="text"
              value={headerConfig.schoolSuperTitle}
              onChange={(e) => updateField('schoolSuperTitle', e.target.value)}
              className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl font-semibold text-slate-800 placeholder:text-slate-400 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20 transition"
            />
          </div>
          <div>
            <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1.5">
              Main Highlight School Name
            </label>
            <input
              type="text"
              value={headerConfig.schoolMainTitle}
              onChange={(e) => updateField('schoolMainTitle', e.target.value)}
              className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl font-semibold text-slate-800 placeholder:text-slate-400 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20 transition"
            />
          </div>
          <div>
            <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1.5">
              Campus Location Subtitle
            </label>
            <input
              type="text"
              value={headerConfig.schoolSubTitle}
              onChange={(e) => updateField('schoolSubTitle', e.target.value)}
              className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl font-semibold text-slate-800 placeholder:text-slate-400 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20 transition"
            />
          </div>
        </div>

        {/* Center Tagline Pill & Toggle Row */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center p-4 rounded-2xl bg-slate-50/70 border border-slate-200">
          <div className="lg:col-span-3 space-y-2">
            <label className="inline-flex items-center gap-2 font-black text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={headerConfig.showTaglinePill}
                onChange={(e) => updateField('showTaglinePill', e.target.checked)}
                className="w-4 h-4 accent-indigo-600"
              />
              <span>Show Center Tagline Pill</span>
            </label>
            <label className="flex items-center gap-2 font-black text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={headerConfig.showSocialIcons}
                onChange={(e) => updateField('showSocialIcons', e.target.checked)}
                className="w-4 h-4 accent-indigo-600"
              />
              <span>Show Header Social Icons</span>
            </label>
            <label className="flex items-center gap-2 font-black text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={headerConfig.showNavbarRow}
                onChange={(e) => updateField('showNavbarRow', e.target.checked)}
                className="w-4 h-4 accent-indigo-600"
              />
              <span>Show Blue Navigation Bar</span>
            </label>
          </div>
          <div className="lg:col-span-9 grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1.5">
                Tagline Pill Line 1
              </label>
              <input
                type="text"
                value={headerConfig.taglineTitle}
                onChange={(e) => updateField('taglineTitle', e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl font-semibold text-slate-800 placeholder:text-slate-400 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20 transition"
              />
            </div>
            <div>
              <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1.5">
                Tagline Pill Line 2
              </label>
              <input
                type="text"
                value={headerConfig.taglineSubtitle}
                onChange={(e) => updateField('taglineSubtitle', e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl font-semibold text-slate-800 placeholder:text-slate-400 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20 transition"
              />
            </div>
          </div>
        </div>

        {/* 3 Action Buttons: Pay Fees, Apply Now, Login */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          <div className="p-3.5 rounded-2xl bg-emerald-50/60 border border-emerald-200 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-black text-emerald-900">Button 1: Pay Fees</span>
              <input
                type="checkbox"
                checked={headerConfig.showPayFeesBtn}
                onChange={(e) => updateField('showPayFeesBtn', e.target.checked)}
                className="w-4 h-4 accent-emerald-600 cursor-pointer"
              />
            </div>
            <input
              type="text"
              placeholder="Button Label"
              value={headerConfig.payFeesLabel}
              onChange={(e) => updateField('payFeesLabel', e.target.value)}
              className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl font-semibold text-slate-800 placeholder:text-slate-400 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20 transition"
            />
            <input
              type="text"
              placeholder="Route (e.g. /pay-fees)"
              value={headerConfig.payFeesRoute}
              onChange={(e) => updateField('payFeesRoute', e.target.value)}
              className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl font-mono text-[11px] font-semibold text-slate-800 placeholder:text-slate-400 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20 transition"
            />
          </div>

          <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-black text-amber-900">Button 2: Apply Now</span>
              <input
                type="checkbox"
                checked={headerConfig.showApplyNowBtn}
                onChange={(e) => updateField('showApplyNowBtn', e.target.checked)}
                className="w-4 h-4 accent-amber-600 cursor-pointer"
              />
            </div>
            <input
              type="text"
              placeholder="Button Label"
              value={headerConfig.applyNowLabel}
              onChange={(e) => updateField('applyNowLabel', e.target.value)}
              className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl font-semibold text-slate-800 placeholder:text-slate-400 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20 transition"
            />
            <input
              type="text"
              placeholder="Route (e.g. /admission/register)"
              value={headerConfig.applyNowRoute}
              onChange={(e) => updateField('applyNowRoute', e.target.value)}
              className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl font-mono text-[11px] font-semibold text-slate-800 placeholder:text-slate-400 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20 transition"
            />
          </div>

          <div className="p-3.5 rounded-2xl bg-indigo-50/60 border border-indigo-200 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-black text-indigo-900">Button 3: Login</span>
              <input
                type="checkbox"
                checked={headerConfig.showLoginBtn}
                onChange={(e) => updateField('showLoginBtn', e.target.checked)}
                className="w-4 h-4 accent-indigo-600 cursor-pointer"
              />
            </div>
            <input
              type="text"
              placeholder="Button Label"
              value={headerConfig.loginLabel}
              onChange={(e) => updateField('loginLabel', e.target.value)}
              className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl font-semibold text-slate-800 placeholder:text-slate-400 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20 transition"
            />
            <input
              type="text"
              placeholder="URL (e.g. /login or https://yourschool.edu.in/login)"
              value={headerConfig.loginUrl}
              onChange={(e) => updateField('loginUrl', e.target.value)}
              className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl font-mono text-[11px] font-semibold text-slate-800 placeholder:text-slate-400 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20 transition"
            />
          </div>
        </div>
      </div>

      {/* Row 2: Complete Top Nav Bar Menus + Nested Sub-Menus */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center">
              <Menu className="w-5 h-5" />
            </span>
            <div>
              <h3 className="text-base font-black text-slate-900">
                Main Navigation Menus &amp; Dropdown Sub-Options ({headerConfig.navItems.length})
              </h3>
              <p className="text-[11px] text-slate-500 font-medium">
                Toggle the Eye icon to show/hide any menu or sub-item. Applies to Desktop Navbar &amp; Mobile Drawer.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={addTopMenu}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-black shadow-xs cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add New Top Menu
          </button>
        </div>

        <div className="space-y-2.5">
          {headerConfig.navItems.map((menu, idx) => {
            const isExpanded = expandedMenuId === menu.id;
            const visibleSubCount = (menu.children || []).filter((c) => c.visible !== false).length;
            return (
              <div
                key={menu.id}
                className={`rounded-2xl border transition ${
                  menu.visible !== false
                    ? 'bg-[#FAF9FF] border-indigo-200/80'
                    : 'bg-slate-50 border-slate-200 opacity-70'
                }`}
              >
                <div className="p-3 sm:p-3.5 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => updateNavItem(menu.id, { visible: menu.visible === false })}
                    title={menu.visible !== false ? 'Visible (Click to Hide)' : 'Hidden (Click to Show)'}
                    className={`p-2 rounded-xl border cursor-pointer transition ${
                      menu.visible !== false
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                        : 'bg-rose-50 border-rose-200 text-rose-600'
                    }`}
                  >
                    {menu.visible !== false ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  </button>

                  <input
                    type="text"
                    value={menu.label}
                    onChange={(e) => updateNavItem(menu.id, { label: e.target.value })}
                    placeholder="Menu Label"
                    className="w-40 px-2.5 py-1.5 bg-white border border-slate-200 rounded-xl font-black text-slate-900 outline-none focus:border-indigo-500"
                  />

                  <input
                    type="text"
                    value={menu.route}
                    onChange={(e) => updateNavItem(menu.id, { route: e.target.value })}
                    placeholder="Route (e.g. /about/vision or #page/slug)"
                    className="flex-1 min-w-[160px] px-2.5 py-1.5 bg-white border border-slate-200 rounded-xl font-mono text-[11px] outline-none focus:border-indigo-500"
                  />

                  <input
                    type="text"
                    value={menu.icon}
                    onChange={(e) => updateNavItem(menu.id, { icon: e.target.value })}
                    placeholder="fa-house"
                    title="FontAwesome Icon Class"
                    className="w-28 px-2.5 py-1.5 bg-white border border-slate-200 rounded-xl font-mono text-[11px] outline-none"
                  />

                  <button
                    type="button"
                    onClick={() => setExpandedMenuId(isExpanded ? null : menu.id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white border border-indigo-200 text-indigo-700 font-extrabold cursor-pointer hover:bg-indigo-50"
                  >
                    {isExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                    <span>Sub-Items ({visibleSubCount}/{(menu.children || []).length})</span>
                  </button>

                  <div className="flex items-center gap-1 ml-auto">
                    <button
                      type="button"
                      onClick={() => moveNavItem(idx, -1)}
                      disabled={idx === 0}
                      className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 disabled:opacity-40 cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveNavItem(idx, 1)}
                      disabled={idx === headerConfig.navItems.length - 1}
                      className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 disabled:opacity-40 cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteTopMenu(menu.id)}
                      className="p-1.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-600 hover:bg-rose-100 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="px-4 pb-4 pt-2 border-t border-indigo-100 space-y-2.5 bg-white rounded-b-2xl">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-black uppercase text-slate-500">Dropdown Title:</span>
                        <input
                          type="text"
                          value={menu.dropdownTitle || ''}
                          onChange={(e) => updateNavItem(menu.id, { dropdownTitle: e.target.value })}
                          placeholder="Dropdown Header"
                          className="px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg text-[11px] font-bold outline-none"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => addSubItem(menu.id)}
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 font-black cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                        Add Sub-Option
                      </button>
                    </div>

                    {(menu.children || []).length === 0 ? (
                      <p className="text-[11px] text-slate-400 italic py-1">
                        No dropdown sub-items (this item works as a direct click link). Click &ldquo;+ Add Sub-Option&rdquo; to turn it into a dropdown.
                      </p>
                    ) : (
                      <div className="space-y-1.5">
                        {(menu.children || []).map((sub, sIdx) => (
                          <div
                            key={sub.id}
                            className={`flex flex-wrap items-center gap-2 p-2 rounded-xl border ${
                              sub.visible !== false
                                ? 'bg-slate-50/70 border-slate-200'
                                : 'bg-rose-50/30 border-rose-200 opacity-65'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => updateSubItem(menu.id, sub.id, { visible: sub.visible === false })}
                              className={`p-1.5 rounded-lg border cursor-pointer ${
                                sub.visible !== false
                                  ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                                  : 'bg-rose-50 border-rose-200 text-rose-600'
                              }`}
                            >
                              {sub.visible !== false ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                            </button>
                            <input
                              type="text"
                              value={sub.label}
                              onChange={(e) => updateSubItem(menu.id, sub.id, { label: e.target.value })}
                              placeholder="Sub-item Label"
                              className="w-44 px-2.5 py-1 bg-white border border-slate-200 rounded-lg font-bold outline-none"
                            />
                            <input
                              type="text"
                              value={sub.route}
                              onChange={(e) => updateSubItem(menu.id, sub.id, { route: e.target.value })}
                              placeholder="/route or https://..."
                              className="flex-1 min-w-[150px] px-2.5 py-1 bg-white border border-slate-200 rounded-lg font-mono text-[11px] outline-none"
                            />
                            <input
                              type="text"
                              value={sub.badgeText || ''}
                              onChange={(e) => updateSubItem(menu.id, sub.id, { badgeText: e.target.value })}
                              placeholder="Badge (e.g. Open)"
                              className="w-24 px-2 py-1 bg-white border border-slate-200 rounded-lg text-[10.5px] font-bold outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => moveSubItem(menu.id, sIdx, -1)}
                              disabled={sIdx === 0}
                              className="p-1 rounded bg-white border border-slate-200 text-slate-500 disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowUp className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveSubItem(menu.id, sIdx, 1)}
                              disabled={sIdx === (menu.children || []).length - 1}
                              className="p-1 rounded bg-white border border-slate-200 text-slate-500 disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowDown className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteSubItem(menu.id, sub.id)}
                              className="p-1 rounded bg-rose-50 text-rose-600 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

interface FooterEditorProps {
  footerConfig: WebsiteFooterConfig;
  setFooterConfig: (cfg: WebsiteFooterConfig) => void;
  saving: boolean;
  onSave: () => void;
  onReset: () => void;
}

export const WebsiteFooterEditor: React.FC<FooterEditorProps> = ({
  footerConfig,
  setFooterConfig,
  saving,
  onSave,
  onReset,
}) => {
  const updateField = <K extends keyof WebsiteFooterConfig>(key: K, val: WebsiteFooterConfig[K]) => {
    setFooterConfig({ ...footerConfig, [key]: val });
  };

  const addColumn = () => {
    const col: FooterColumn = {
      id: `col-${Date.now()}`,
      title: 'Quick Links',
      accentColor: 'indigo',
      visible: true,
      links: [],
    };
    updateField('columns', [...footerConfig.columns, col]);
  };

  const updateColumn = (colId: string, patch: Partial<FooterColumn>) => {
    updateField(
      'columns',
      footerConfig.columns.map((c) => (c.id === colId ? { ...c, ...patch } : c))
    );
  };

  const deleteColumn = (colId: string) => {
    if (!confirm('Delete this entire footer column?')) return;
    updateField(
      'columns',
      footerConfig.columns.filter((c) => c.id !== colId)
    );
  };

  const addLinkToColumn = (colId: string) => {
    const item: FooterLinkItem = {
      id: `fl-${Date.now()}`,
      label: 'New Footer Link',
      url: '/home',
      visible: true,
      highlight: 'none',
    };
    updateField(
      'columns',
      footerConfig.columns.map((c) =>
        c.id === colId ? { ...c, links: [...c.links, item] } : c
      )
    );
  };

  const updateLinkInColumn = (colId: string, linkId: string, patch: Partial<FooterLinkItem>) => {
    updateField(
      'columns',
      footerConfig.columns.map((c) =>
        c.id === colId
          ? { ...c, links: c.links.map((l) => (l.id === linkId ? { ...l, ...patch } : l)) }
          : c
      )
    );
  };

  const deleteLinkFromColumn = (colId: string, linkId: string) => {
    updateField(
      'columns',
      footerConfig.columns.map((c) =>
        c.id === colId ? { ...c, links: c.links.filter((l) => l.id !== linkId) } : c
      )
    );
  };

  return (
    <div className="space-y-5 text-xs">
      {/* Footer Identity & Contact Card Settings */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center">
              <PanelBottom className="w-5 h-5" />
            </span>
            <div>
              <h3 className="text-base font-black text-slate-900">
                Institutional Footer Branding, Contact Card &amp; Legal Bar
              </h3>
              <p className="text-[11px] font-medium text-slate-500">
                Customize every line inside the public website footer. Footer remains hidden on screen load and reveals cleanly when scrolling down.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (confirm('Reset Footer back to factory defaults?')) {
                  setFooterConfig(DEFAULT_FOOTER_CONFIG);
                  onReset();
                }
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Default
            </button>
            <button
              type="button"
              onClick={onSave}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white font-black shadow-xs cursor-pointer disabled:opacity-60"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? 'Saving...' : 'Save Footer Live'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1.5">
              School Description / Tagline
            </label>
            <textarea
              rows={2}
              value={footerConfig.tagline}
              onChange={(e) => updateField('tagline', e.target.value)}
              className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl font-semibold text-slate-800 placeholder:text-slate-400 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20 transition"
            />
          </div>
          <div>
            <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1.5">
              Campus Address (Shown in Footer)
            </label>
            <textarea
              rows={2}
              value={footerConfig.addressText}
              onChange={(e) => updateField('addressText', e.target.value)}
              className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl font-semibold text-slate-800 placeholder:text-slate-400 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20 transition"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div>
            <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1.5">
              Helpline Phone
            </label>
            <input
              type="text"
              value={footerConfig.phoneText}
              onChange={(e) => updateField('phoneText', e.target.value)}
              className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl font-semibold text-slate-800 placeholder:text-slate-400 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20 transition"
            />
          </div>
          <div>
            <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1.5">
              Official Email
            </label>
            <input
              type="text"
              value={footerConfig.emailText}
              onChange={(e) => updateField('emailText', e.target.value)}
              className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl font-semibold text-slate-800 placeholder:text-slate-400 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20 transition"
            />
          </div>
          <div>
            <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1.5">
              Office Hours
            </label>
            <input
              type="text"
              value={footerConfig.officeHoursText}
              onChange={(e) => updateField('officeHoursText', e.target.value)}
              className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl font-semibold text-slate-800 placeholder:text-slate-400 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20 transition"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 pt-2 border-t border-slate-100">
          <div>
            <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1.5">
              Copyright Text
            </label>
            <input
              type="text"
              value={footerConfig.copyrightText}
              onChange={(e) => updateField('copyrightText', e.target.value)}
              className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl font-semibold text-slate-800 placeholder:text-slate-400 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20 transition"
            />
          </div>
          <div>
            <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1.5">
              Bottom Location Badge
            </label>
            <input
              type="text"
              value={footerConfig.locationBadgeText}
              onChange={(e) => updateField('locationBadgeText', e.target.value)}
              className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl font-semibold text-slate-800 placeholder:text-slate-400 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20 transition"
            />
          </div>
          <div>
            <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1.5">
              WhatsApp Helpdesk Button Text
            </label>
            <input
              type="text"
              value={footerConfig.whatsAppLabel}
              onChange={(e) => updateField('whatsAppLabel', e.target.value)}
              className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl font-semibold text-slate-800 placeholder:text-slate-400 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20 transition"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-5 pt-1">
          <label className="inline-flex items-center gap-2 font-black text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={footerConfig.showSocialIcons}
              onChange={(e) => updateField('showSocialIcons', e.target.checked)}
              className="w-4 h-4 accent-indigo-600"
            />
            <span>Show Social Media Icons</span>
          </label>
          <label className="inline-flex items-center gap-2 font-black text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={footerConfig.showWhatsAppHelpdesk}
              onChange={(e) => updateField('showWhatsAppHelpdesk', e.target.checked)}
              className="w-4 h-4 accent-emerald-600"
            />
            <span>Show WhatsApp Helpdesk Button</span>
          </label>
          <label className="inline-flex items-center gap-2 font-black text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={footerConfig.showPrivacyPolicy}
              onChange={(e) => updateField('showPrivacyPolicy', e.target.checked)}
              className="w-4 h-4 accent-indigo-600"
            />
            <span>Show Privacy Policy Link</span>
          </label>
        </div>
      </div>

      {/* Footer Navigation Columns Full CRUD */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center">
              <Link2 className="w-5 h-5" />
            </span>
            <div>
              <h3 className="text-base font-black text-slate-900">
                Footer Columns &amp; Links ({footerConfig.columns.length})
              </h3>
              <p className="text-[11px] text-slate-500 font-medium">
                Rename columns, hide sections, or add/edit/remove any link inside any footer column.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={addColumn}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-black cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Footer Column
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {footerConfig.columns.map((col) => (
            <div
              key={col.id}
              className={`rounded-2xl border p-4 space-y-3 ${
                col.visible !== false
                  ? 'bg-[#FAF9FF] border-indigo-200/80'
                  : 'bg-slate-50 border-slate-200 opacity-70'
              }`}
            >
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => updateColumn(col.id, { visible: col.visible === false })}
                  className={`p-1.5 rounded-lg border cursor-pointer ${
                    col.visible !== false
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                      : 'bg-rose-50 border-rose-200 text-rose-600'
                  }`}
                >
                  {col.visible !== false ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                </button>
                <input
                  type="text"
                  value={col.title}
                  onChange={(e) => updateColumn(col.id, { title: e.target.value })}
                  className="flex-1 px-2.5 py-1.5 bg-white border border-slate-200 rounded-xl font-black text-slate-900 outline-none"
                />
                <button
                  type="button"
                  onClick={() => deleteColumn(col.id)}
                  className="p-1.5 rounded-lg bg-rose-50 text-rose-600 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="space-y-2">
                {col.links.map((lk) => (
                  <div
                    key={lk.id}
                    className={`p-2 rounded-xl border bg-white space-y-1.5 ${
                      lk.visible !== false ? 'border-slate-200' : 'border-rose-200 opacity-60'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => updateLinkInColumn(col.id, lk.id, { visible: lk.visible === false })}
                        className={`p-1 rounded border cursor-pointer ${
                          lk.visible !== false
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                            : 'bg-rose-50 border-rose-200 text-rose-600'
                        }`}
                      >
                        {lk.visible !== false ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                      </button>
                      <input
                        type="text"
                        value={lk.label}
                        onChange={(e) => updateLinkInColumn(col.id, lk.id, { label: e.target.value })}
                        placeholder="Link Label"
                        className="flex-1 px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg font-bold outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => deleteLinkFromColumn(col.id, lk.id)}
                        className="p-1 rounded bg-rose-50 text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                    <input
                      type="text"
                      value={lk.url}
                      onChange={(e) => updateLinkInColumn(col.id, lk.id, { url: e.target.value })}
                      placeholder="/route or https://..."
                      className="w-full px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg font-mono text-[10.5px] outline-none"
                    />
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => addLinkToColumn(col.id)}
                className="w-full py-2 rounded-xl bg-white hover:bg-indigo-50 text-indigo-700 border border-dashed border-indigo-300 font-black cursor-pointer flex items-center justify-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add Link to {col.title}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
