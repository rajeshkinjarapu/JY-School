import React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import * as Tooltip from '@radix-ui/react-tooltip';
import * as AlertDialog from '@radix-ui/react-alert-dialog';
import * as Dialog from '@radix-ui/react-dialog';
import { Command } from 'cmdk';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Check,
  GripVertical,
  ImagePlus,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { APP_PASTEL_PRESETS, type AppModuleItem, type AppModuleScope } from '../../config/appModulesCatalog';

/* ─────────────────────────── RADIX TOOLTIP ─────────────────────────── */
export const StudioTooltip: React.FC<{
  label: string;
  children: React.ReactNode;
  side?: 'top' | 'bottom' | 'left' | 'right';
}> = ({ label, children, side = 'top' }) => (
  <Tooltip.Root delayDuration={220}>
    <Tooltip.Trigger asChild>{children}</Tooltip.Trigger>
    <Tooltip.Portal>
      <Tooltip.Content
        side={side}
        sideOffset={6}
        className="z-[100] rounded-lg bg-[#0A1638] px-2.5 py-1 text-[10.5px] font-bold text-white shadow-lg border border-white/10 select-none animate-in fade-in-0 zoom-in-95"
      >
        {label}
        <Tooltip.Arrow className="fill-[#0A1638]" />
      </Tooltip.Content>
    </Tooltip.Portal>
  </Tooltip.Root>
);

/* ─────────────────────────── RADIX ALERT DIALOG ─────────────────────────── */
export const StudioConfirmDialog: React.FC<{
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel?: string;
  busy?: boolean;
  onConfirm: () => void;
}> = ({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = 'Yes, Reset',
  busy = false,
  onConfirm,
}) => (
  <AlertDialog.Root open={open} onOpenChange={onOpenChange}>
    <AlertDialog.Portal>
      <AlertDialog.Overlay className="fixed inset-0 z-[90] bg-slate-950/50 backdrop-blur-[2px]" />
      <AlertDialog.Content className="fixed left-1/2 top-1/2 z-[95] w-[92vw] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 outline-none">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <AlertDialog.Title className="text-base font-black text-slate-900">
              {title}
            </AlertDialog.Title>
            <AlertDialog.Description className="mt-1.5 text-xs font-medium text-slate-600 leading-relaxed">
              {description}
            </AlertDialog.Description>
          </div>
        </div>
        <div className="mt-5 flex items-center justify-end gap-2">
          <AlertDialog.Cancel asChild>
            <button
              type="button"
              disabled={busy}
              className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-extrabold text-slate-700 cursor-pointer transition"
            >
              Cancel
            </button>
          </AlertDialog.Cancel>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black shadow-sm cursor-pointer disabled:opacity-60 transition"
          >
            {busy && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
            <span>{busy ? 'Resetting...' : confirmLabel}</span>
          </button>
        </div>
      </AlertDialog.Content>
    </AlertDialog.Portal>
  </AlertDialog.Root>
);

/* ─────────────────────────── CMDK COMMAND PALETTE (Ctrl+K) ─────────────────────────── */
export const StudioCommandPalette: React.FC<{
  open: boolean;
  onOpenChange: (open: boolean) => void;
  scopes: Array<{ id: AppModuleScope; label: string; desc: string; icon: React.ElementType }>;
  activeScope: AppModuleScope;
  onSelectScope: (scope: AppModuleScope) => void;
  catalog: AppModuleItem[];
  pinnedSlugs: Set<string>;
  onToggleModule: (item: AppModuleItem) => void;
}> = ({
  open,
  onOpenChange,
  scopes,
  activeScope,
  onSelectScope,
  catalog,
  pinnedSlugs,
  onToggleModule,
}) => (
  <Dialog.Root open={open} onOpenChange={onOpenChange}>
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 z-[90] bg-slate-950/45 backdrop-blur-[2px]" />
      <Dialog.Content className="fixed left-1/2 top-[16%] z-[95] w-[92vw] max-w-lg -translate-x-1/2 rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden outline-none">
        <Dialog.Title className="sr-only">Quick Jump Studio Command Palette</Dialog.Title>
        <Command className="w-full" label="Studio Quick Jump">
          <div className="flex items-center gap-2.5 border-b border-slate-200 px-3.5 py-3">
            <Search className="w-4 h-4 text-indigo-600 shrink-0" />
            <Command.Input
              placeholder="Switch app or pin/unpin any module..."
              className="flex-1 bg-transparent text-sm font-semibold text-slate-900 placeholder:text-slate-400 outline-none"
            />
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <Command.List className="max-h-[340px] overflow-y-auto p-2 space-y-2">
            <Command.Empty className="py-8 text-center text-xs font-semibold text-slate-500">
              No matching apps or modules found.
            </Command.Empty>

            <Command.Group
              heading="Switch Mobile App"
              className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1 [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:font-black [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-slate-400"
            >
              {scopes.map((sc) => {
                const Icon = sc.icon;
                const isActive = sc.id === activeScope;
                return (
                  <Command.Item
                    key={sc.id}
                    value={`app ${sc.label} ${sc.desc}`}
                    onSelect={() => {
                      onSelectScope(sc.id);
                      onOpenChange(false);
                    }}
                    className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-bold text-slate-800 cursor-pointer data-[selected=true]:bg-indigo-50 data-[selected=true]:text-indigo-700"
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="flex-1 truncate">{sc.label}</span>
                    <span className="text-[10px] font-semibold text-slate-400">{sc.desc}</span>
                    {isActive && <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
                  </Command.Item>
                );
              })}
            </Command.Group>

            <Command.Group
              heading="Pin / Unpin Modules"
              className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1 [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:font-black [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-slate-400"
            >
              {catalog.map((mod) => {
                const pinned = pinnedSlugs.has(mod.slug);
                return (
                  <Command.Item
                    key={mod.slug}
                    value={`module ${mod.label} ${mod.category} ${mod.subtitle || ''}`}
                    onSelect={() => {
                      onToggleModule(mod);
                      onOpenChange(false);
                    }}
                    className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-bold text-slate-800 cursor-pointer data-[selected=true]:bg-indigo-50 data-[selected=true]:text-indigo-700"
                  >
                    <span
                      className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 ${
                        pinned ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {pinned ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
                    </span>
                    <span className="flex-1 truncate">{mod.label}</span>
                    <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-500">
                      {mod.category}
                    </span>
                  </Command.Item>
                );
              })}
            </Command.Group>
          </Command.List>
          <div className="border-t border-slate-100 bg-slate-50 px-3 py-1.5 flex items-center justify-between text-[10px] font-semibold text-slate-500">
            <span>↑↓ Navigate • Enter Select</span>
            <span>ESC Close</span>
          </div>
        </Command>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>
);

/* ─────────────────────────── DND-KIT SORTABLE PINNED CARD ─────────────────────────── */
export const SortablePinnedCard: React.FC<{
  mod: AppModuleItem;
  idx: number;
  total: number;
  isUploading: boolean;
  isDragOver: boolean;
  renderThumbnail: () => React.ReactNode;
  onDragOver: (e: React.DragEvent) => void;
  onDragLeave: () => void;
  onDrop: (e: React.DragEvent) => void;
  onTriggerUpload: () => void;
  onUpdate: (patch: Partial<AppModuleItem>) => void;
  onMove: (delta: -1 | 1) => void;
  onRemove: () => void;
}> = ({
  mod,
  idx,
  total,
  isUploading,
  isDragOver,
  renderThumbnail,
  onDragOver,
  onDragLeave,
  onDrop,
  onTriggerUpload,
  onUpdate,
  onMove,
  onRemove,
}) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: mod.slug });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 30 : 'auto',
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      className={`p-2 rounded-xl border transition-colors space-y-1.5 ${
        isDragging
          ? 'border-indigo-500 bg-indigo-50/90 shadow-xl ring-2 ring-indigo-300 scale-[1.01]'
          : isDragOver
            ? 'border-indigo-500 bg-indigo-50 ring-2 ring-indigo-200 border-dashed'
            : 'border-slate-200 bg-white hover:border-indigo-200 shadow-xs'
      }`}
    >
      <div className="flex items-center gap-1.5">
        <StudioTooltip label="Drag to reorder">
          <button
            type="button"
            {...attributes}
            {...listeners}
            className="p-1 -ml-0.5 rounded-md text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 cursor-grab active:cursor-grabbing shrink-0 touch-none outline-none"
          >
            <GripVertical className="w-3.5 h-3.5" />
          </button>
        </StudioTooltip>

        <span className="w-5 h-5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-black flex items-center justify-center shrink-0">
          {idx + 1}
        </span>

        <StudioTooltip label="Click or drop image (512×512 PNG/WebP)">
          <button
            type="button"
            onClick={onTriggerUpload}
            className={`relative w-11 h-11 rounded-xl border-2 overflow-hidden shrink-0 flex items-center justify-center cursor-pointer group outline-none ${
              mod.customIconUrl
                ? 'border-emerald-400 bg-white'
                : 'border-slate-200 bg-white'
            }`}
          >
            {renderThumbnail()}
            <div className="absolute inset-0 bg-slate-900/55 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
              <Upload className="w-3.5 h-3.5 text-white" />
            </div>
          </button>
        </StudioTooltip>

        <div className="flex-1 min-w-0 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
          <input
            type="text"
            value={mod.label}
            maxLength={32}
            onChange={(e) => onUpdate({ label: e.target.value })}
            placeholder="Tile Label"
            className="w-full px-2 py-1 rounded-lg border border-slate-200 bg-[#F8FAFC] focus:bg-white text-[11.5px] font-black text-slate-900 outline-none focus:border-indigo-500"
          />
          <input
            type="text"
            value={mod.subtitle || ''}
            maxLength={48}
            onChange={(e) => onUpdate({ subtitle: e.target.value })}
            placeholder="Subtitle (optional)"
            className="w-full px-2 py-1 rounded-lg border border-slate-200/70 focus:border-indigo-400 bg-[#F8FAFC]/60 focus:bg-white text-[10.5px] font-semibold text-slate-600 outline-none"
          />
        </div>

        <div className="flex gap-1 shrink-0">
          <StudioTooltip label="Move up">
            <button
              type="button"
              disabled={idx === 0}
              onClick={() => onMove(-1)}
              className="p-1 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
            >
              <ArrowUp className="w-3 h-3" />
            </button>
          </StudioTooltip>
          <StudioTooltip label="Move down">
            <button
              type="button"
              disabled={idx === total - 1}
              onClick={() => onMove(1)}
              className="p-1 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
            >
              <ArrowDown className="w-3 h-3" />
            </button>
          </StudioTooltip>
          <StudioTooltip label="Remove from home">
            <button
              type="button"
              onClick={onRemove}
              className="p-1 rounded-lg border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </StudioTooltip>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1 border-t border-slate-100">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={isUploading}
            onClick={onTriggerUpload}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-[10px] font-extrabold cursor-pointer transition disabled:opacity-60"
          >
            {isUploading ? (
              <RefreshCw className="w-2.5 h-2.5 animate-spin" />
            ) : mod.customIconUrl ? (
              <Upload className="w-2.5 h-2.5" />
            ) : (
              <ImagePlus className="w-2.5 h-2.5" />
            )}
            <span>{isUploading ? 'Uploading...' : mod.customIconUrl ? 'Change' : 'Upload Icon'}</span>
          </button>
          {mod.customIconUrl && (
            <button
              type="button"
              onClick={() => onUpdate({ customIconUrl: '' })}
              className="px-1.5 py-0.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-600 text-[9.5px] font-bold cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>

        <div className="flex items-center gap-1">
          {APP_PASTEL_PRESETS.map((preset) => {
            const isActive = mod.bg === preset.bg;
            return (
              <StudioTooltip key={preset.key} label={preset.label}>
                <button
                  type="button"
                  onClick={() => onUpdate({ bg: preset.bg })}
                  className={`w-3.5 h-3.5 rounded-full cursor-pointer transition-transform ${
                    isActive ? 'ring-2 ring-offset-1 ring-slate-900 scale-110' : 'opacity-75 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: preset.swatch }}
                />
              </StudioTooltip>
            );
          })}
        </div>
      </div>
    </div>
  );
};
