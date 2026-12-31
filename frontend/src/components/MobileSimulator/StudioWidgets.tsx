import React, { useState } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import * as Tooltip from '@radix-ui/react-tooltip';
import * as AlertDialog from '@radix-ui/react-alert-dialog';
import * as Dialog from '@radix-ui/react-dialog';
import * as Popover from '@radix-ui/react-popover';
import { Command } from 'cmdk';
import {
  AlertTriangle,
  Check,
  GripVertical,
  ImagePlus,
  Palette,
  Plus,
  RefreshCw,
  RotateCcw,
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
  <Tooltip.Root delayDuration={200}>
    <Tooltip.Trigger asChild>{children}</Tooltip.Trigger>
    <Tooltip.Portal>
      <Tooltip.Content
        side={side}
        sideOffset={6}
        className="z-[100] rounded-lg bg-[#0A1638] px-2.5 py-1 text-[10.5px] font-semibold text-white shadow-lg border border-white/10 select-none"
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
            <AlertDialog.Title className="text-base font-bold text-slate-900">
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
              className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer transition"
            >
              Cancel
            </button>
          </AlertDialog.Cancel>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-sm cursor-pointer disabled:opacity-60 transition"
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
              className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1 [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:font-bold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-slate-400"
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
                    className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-semibold text-slate-800 cursor-pointer data-[selected=true]:bg-indigo-50 data-[selected=true]:text-indigo-700"
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="flex-1 truncate">{sc.label}</span>
                    <span className="text-[10px] font-medium text-slate-400">{sc.desc}</span>
                    {isActive && <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
                  </Command.Item>
                );
              })}
            </Command.Group>

            <Command.Group
              heading="Pin / Unpin Modules"
              className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1 [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:font-bold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-slate-400"
            >
              {catalog.map((mod) => {
                const pinned = pinnedSlugs.has(mod.slug);
                return (
                  <Command.Item
                    key={mod.slug}
                    value={`module ${mod.label} ${mod.category}`}
                    onSelect={() => {
                      onToggleModule(mod);
                      onOpenChange(false);
                    }}
                    className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-semibold text-slate-800 cursor-pointer data-[selected=true]:bg-indigo-50 data-[selected=true]:text-indigo-700"
                  >
                    <span
                      className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 ${
                        pinned ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {pinned ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
                    </span>
                    <span className="flex-1 truncate">{mod.label}</span>
                    <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-slate-100 text-slate-500">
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

/* ─────────────────────────── ULTRA-CLEAN 3×3 VISUAL DRAGGABLE TILE CARD ─────────────────────────── */
export const SortablePinnedCard: React.FC<{
  mod: AppModuleItem;
  idx: number;
  isUploading: boolean;
  isDragOver: boolean;
  hasImage: boolean;
  renderThumbnail: () => React.ReactNode;
  onDragOver: (e: React.DragEvent) => void;
  onDragLeave: () => void;
  onDrop: (e: React.DragEvent) => void;
  onTriggerUpload: () => void;
  onUpdate: (patch: Partial<AppModuleItem>) => void;
  onRemove: () => void;
}> = ({
  mod,
  idx,
  isUploading,
  isDragOver,
  hasImage,
  renderThumbnail,
  onDragOver,
  onDragLeave,
  onDrop,
  onTriggerUpload,
  onUpdate,
  onRemove,
}) => {
  const [swatchOpen, setSwatchOpen] = useState(false);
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
    zIndex: isDragging ? 40 : 'auto',
  };

  const activePreset = APP_PASTEL_PRESETS.find((p) => p.bg === mod.bg) || APP_PASTEL_PRESETS[0];
  const isOverflowSlot = idx >= 9;

  return (
    <div
      ref={setNodeRef}
      style={style}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      className={`group relative rounded-2xl border p-2.5 transition-all duration-150 flex flex-col gap-2 ${
        isDragging
          ? 'border-indigo-500 bg-white shadow-2xl ring-2 ring-indigo-400/40 scale-[1.03]'
          : isDragOver
            ? 'border-indigo-500 bg-indigo-50/80 ring-2 ring-indigo-300 border-dashed'
            : isOverflowSlot
              ? 'border-amber-200 bg-amber-50/35 hover:border-amber-300 shadow-xs'
              : 'border-slate-200/90 bg-white hover:border-indigo-300 hover:shadow-[0_10px_24px_-12px_rgba(79,70,229,0.22)] shadow-[0_2px_8px_-4px_rgba(15,23,42,0.08)]'
      }`}
    >
      {/* Top Bar: Drag Handle + Position Slot + Status Pill + Remove */}
      <div className="flex items-center justify-between gap-1">
        <div className="flex items-center gap-1 min-w-0">
          <StudioTooltip label="Drag to reorder">
            <button
              type="button"
              {...attributes}
              {...listeners}
              className="p-1 -ml-1 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 cursor-grab active:cursor-grabbing shrink-0 touch-none outline-none"
            >
              <GripVertical className="w-3.5 h-3.5" />
            </button>
          </StudioTooltip>

          <span
            className={`px-1.5 py-0.5 rounded-md text-[10px] font-extrabold ds-tabular leading-none ${
              isOverflowSlot
                ? 'bg-amber-100 text-amber-800 border border-amber-200'
                : 'bg-[#0E2666]/8 text-[#0E2666]'
            }`}
          >
            #{idx + 1}
          </span>

          {mod.customIconUrl ? (
            <span className="px-1.5 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700 text-[9px] font-bold uppercase leading-none">
              Custom
            </span>
          ) : hasImage ? (
            <span className="px-1.5 py-0.5 rounded-md bg-indigo-50 border border-indigo-100 text-indigo-600 text-[9px] font-bold uppercase leading-none">
              3D
            </span>
          ) : (
            <span className="px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-500 text-[9px] font-bold uppercase leading-none">
              Icon
            </span>
          )}
        </div>

        <StudioTooltip label="Unpin from home">
          <button
            type="button"
            onClick={onRemove}
            className="p-1 rounded-lg text-slate-300 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </StudioTooltip>
      </div>

      {/* Center: Big Crisp Glossy Icon Thumbnail (Click or Drop to Upload!) */}
      <button
        type="button"
        disabled={isUploading}
        onClick={onTriggerUpload}
        className={`relative mx-auto w-[68px] h-[68px] rounded-[18px] border-2 overflow-hidden flex items-center justify-center cursor-pointer transition-transform duration-150 hover:scale-[1.04] active:scale-[0.97] outline-none shadow-sm ${
          mod.customIconUrl
            ? 'border-emerald-400 bg-white'
            : hasImage
              ? 'border-slate-200/90 bg-white'
              : `border-slate-200 ${mod.bg}`
        }`}
      >
        {renderThumbnail()}
        <div
          className={`absolute inset-0 bg-slate-950/55 transition-opacity flex flex-col items-center justify-center gap-0.5 ${
            isUploading ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
          }`}
        >
          {isUploading ? (
            <RefreshCw className="w-4 h-4 text-white animate-spin" />
          ) : (
            <>
              <Upload className="w-3.5 h-3.5 text-white" />
              <span className="text-[8px] font-bold text-white uppercase tracking-wide">
                {mod.customIconUrl ? 'Replace' : 'Upload'}
              </span>
            </>
          )}
        </div>
      </button>

      {/* Clean Tile Label Input */}
      <input
        type="text"
        value={mod.label}
        maxLength={32}
        onChange={(e) => onUpdate({ label: e.target.value })}
        placeholder="Label"
        className="w-full text-center px-2 py-1 rounded-lg border border-transparent hover:border-slate-200 focus:border-indigo-500 bg-slate-50/70 focus:bg-white text-[11.5px] font-bold text-slate-900 outline-none transition-colors truncate"
      />

      {/* Sleek Action Footer — No Cluttered 8 Rainbow Circles or Duplicate Arrows! */}
      <div className="flex items-center justify-between gap-1.5 pt-1.5 border-t border-slate-100">
        <button
          type="button"
          disabled={isUploading}
          onClick={onTriggerUpload}
          className="flex-1 inline-flex items-center justify-center gap-1 h-7 px-2 rounded-lg bg-indigo-50/80 hover:bg-indigo-600 text-indigo-700 hover:text-white border border-indigo-100 text-[10px] font-bold cursor-pointer transition-colors disabled:opacity-60"
        >
          {isUploading ? (
            <RefreshCw className="w-3 h-3 animate-spin" />
          ) : mod.customIconUrl ? (
            <Upload className="w-3 h-3" />
          ) : (
            <ImagePlus className="w-3 h-3" />
          )}
          <span>{isUploading ? 'Saving...' : mod.customIconUrl ? 'Change' : 'Upload'}</span>
        </button>

        {mod.customIconUrl && (
          <StudioTooltip label="Revert to default icon">
            <button
              type="button"
              onClick={() => onUpdate({ customIconUrl: '' })}
              className="h-7 w-7 rounded-lg border border-slate-200 bg-white hover:bg-amber-50 hover:border-amber-300 text-slate-500 hover:text-amber-700 flex items-center justify-center cursor-pointer transition-colors shrink-0"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
          </StudioTooltip>
        )}

        {/* Fallback Tile Color Picker Popover (Clean single dot!) */}
        <Popover.Root open={swatchOpen} onOpenChange={setSwatchOpen}>
          <StudioTooltip label={hasImage ? 'Fallback tint (used if image missing)' : 'Tile background tint'}>
            <Popover.Trigger asChild>
              <button
                type="button"
                aria-label="Fallback color tint"
                className="h-7 w-7 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 flex items-center justify-center cursor-pointer transition-colors shrink-0"
              >
                <span
                  className="w-3.5 h-3.5 rounded-full ring-1 ring-black/10"
                  style={{ backgroundColor: activePreset.swatch }}
                />
              </button>
            </Popover.Trigger>
          </StudioTooltip>
          <Popover.Portal>
            <Popover.Content
              side="top"
              sideOffset={6}
              align="end"
              className="z-[100] w-[196px] rounded-xl bg-white border border-slate-200 p-2.5 shadow-xl space-y-2"
            >
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                <Palette className="w-3 h-3 text-indigo-500" />
                <span>Fallback Tint</span>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {APP_PASTEL_PRESETS.map((preset) => {
                  const isActive = mod.bg === preset.bg;
                  return (
                    <button
                      key={preset.key}
                      type="button"
                      title={preset.label}
                      onClick={() => {
                        onUpdate({ bg: preset.bg });
                        setSwatchOpen(false);
                      }}
                      className={`h-7 rounded-lg cursor-pointer transition-transform flex items-center justify-center ${
                        isActive ? 'ring-2 ring-offset-1 ring-slate-900 scale-105' : 'hover:scale-105'
                      }`}
                      style={{ backgroundColor: preset.swatch }}
                    >
                      {isActive && <Check className="w-3.5 h-3.5 text-white drop-shadow-sm" />}
                    </button>
                  );
                })}
              </div>
              {hasImage && (
                <p className="text-[9.5px] text-slate-400 leading-snug">
                  Shown only when this module has no PNG icon image.
                </p>
              )}
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>
      </div>
    </div>
  );
};
