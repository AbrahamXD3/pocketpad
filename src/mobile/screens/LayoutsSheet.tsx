import { Check, Copy, Pencil, Plus, Trash2, X } from 'lucide-react'
import { getModel, getSkin } from '../../shared/catalog'
import { cls } from '../../shared/cls'
import { WidgetArt } from '../pad/parts'
import { studioPadBackground } from '../PhotoPad'
import { deleteLayout, saveLayout, setSettings, useSettings } from '../store'
import { newLayout, type CustomLayout } from '../layouts'

// Choix de la disposition des touches : la manette d'origine ou une manette créée par l'utilisateur.

const PW = 216
const PH = 100

export function LayoutsSheet({ onClose, onEdit, accent }: { onClose: () => void; onEdit: (l: CustomLayout) => void; accent: string }) {
  const s = useSettings()
  const model = getModel(s.modelId)
  const skin = getSkin(model, s.skins[model.id])
  const card = (active: boolean) => cls('group relative shrink-0 overflow-hidden rounded-2xl border p-2 text-left transition', active ? 'border-[var(--a)] bg-white/[0.07]' : 'border-white/10 bg-white/[0.03] hover:border-white/30')

  return (
    <div className="animate-fade fixed inset-0 z-50 grid place-items-center bg-black/55 p-4 backdrop-blur-md short:p-2" onClick={onClose}>
      <div className="animate-rise flex max-h-full w-[min(900px,100%)] flex-col overflow-hidden rounded-[28px] border border-white/10 bg-[#0d0e13]/95 text-white shadow-[0_40px_120px_-20px_rgba(0,0,0,0.8)] short:rounded-2xl" style={{ ['--a' as string]: accent }} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-4 px-6 pt-5 short:px-4 short:pt-3">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight short:text-lg">Disposition des touches</h2>
            <p className="mt-1 text-sm text-white/55 short:text-xs">La manette d'origine, ou la vôtre : chaque touche placée où vous voulez.</p>
          </div>
          <button aria-label="Fermer" onClick={onClose} className="grid size-9 shrink-0 place-items-center rounded-full bg-white/5 text-white/70 hover:bg-white/10 short:size-7">
            <X className="size-4" />
          </button>
        </div>
        <div className="no-scrollbar flex gap-3 overflow-x-auto px-6 pb-6 pt-4 short:px-4 short:pb-4 short:pt-3">
          <button onClick={() => setSettings({ layoutId: 'photo' })} className={card(s.layoutId === 'photo')}>
            <span className="relative grid place-items-center overflow-hidden rounded-xl" style={{ width: PW, height: PH, background: studioPadBackground(skin) }}>
              <img src={skin.thumb} alt="" className="max-h-[88%] max-w-[78%] object-contain" />
            </span>
            <span className="mt-2 flex items-center justify-between gap-2 px-1">
              <span>
                <span className="block text-sm font-semibold">Manette d'origine</span>
                <span className="block text-[11px] text-white/45">Les touches de la vraie manette</span>
              </span>
              {s.layoutId === 'photo' && <Check className="size-4 text-[var(--a)]" />}
            </span>
          </button>

          {s.layouts.map((l) => {
            const active = s.layoutId === l.id
            return (
              <div key={l.id} className={card(active)}>
                <button onClick={() => setSettings({ layoutId: l.id })} className="block text-left">
                  <span className="relative block overflow-hidden rounded-xl" style={{ width: PW, height: PH, background: studioPadBackground(skin) }}>
                    {l.widgets.map((w) => (
                      <WidgetArt key={w.type} widget={w} W={PW} H={PH} model={model} skin={skin} />
                    ))}
                  </span>
                </button>
                <span className="mt-2 flex items-center justify-between gap-2 px-1">
                  <button onClick={() => setSettings({ layoutId: l.id })} className="min-w-0 text-left">
                    <span className="block truncate text-sm font-semibold">{l.name}</span>
                    <span className="block text-[11px] text-white/45">{l.widgets.length} touches</span>
                  </button>
                  <span className="flex shrink-0 items-center gap-0.5">
                    {active && <Check className="mr-1 size-4 text-[var(--a)]" />}
                    <button aria-label="Modifier" onClick={() => onEdit(l)} className="grid size-8 place-items-center rounded-full text-white/70 hover:bg-white/10 hover:text-white">
                      <Pencil className="size-3.5" />
                    </button>
                    <button aria-label="Dupliquer" onClick={() => saveLayout({ ...newLayout(`${l.name} (copie)`, l.widgets) })} className="grid size-8 place-items-center rounded-full text-white/70 hover:bg-white/10 hover:text-white">
                      <Copy className="size-3.5" />
                    </button>
                    <button aria-label="Supprimer" onClick={() => deleteLayout(l.id)} className="grid size-8 place-items-center rounded-full text-white/70 hover:bg-rose-500/15 hover:text-rose-300">
                      <Trash2 className="size-3.5" />
                    </button>
                  </span>
                </span>
              </div>
            )
          })}

          <button onClick={() => onEdit(newLayout(s.layouts.length ? `Ma manette ${s.layouts.length + 1}` : 'Ma manette'))} className="flex shrink-0 flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-white/20 p-2 text-white/70 transition hover:border-white/50 hover:text-white" style={{ width: PW + 18 }}>
            <span className="grid size-12 place-items-center rounded-full bg-white/10">
              <Plus className="size-5" />
            </span>
            <span className="text-sm font-semibold">Créer ma manette</span>
            <span className="text-[11px] text-white/45">Placez chaque touche librement</span>
          </button>
        </div>
      </div>
    </div>
  )
}
