import React, { useEffect, useState } from 'react';
import { Loader2, X } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { MultiSearchableSelect, SearchableSelectOption } from '@/components/ui/searchable-select';
import { toast } from 'sonner';
import { useLookups } from '@/contexts/LookupsContext';
import { Client } from '@/types';
import { ApiError } from '@/services/api';
import { ClientPreferences, clientsService } from '@/services/clients';
import { BuildingStatus, PropertyCat, settingsService } from '@/services/settings';

interface ClientPreferencesDialogProps {
  /** The client whose preferences are shown; null keeps the dialog closed. */
  client: Client | null;
  onClose: () => void;
}

/** Rental and sale keep separate categories that often share a name, so the side is spelled out. */
const catLabel = (c: PropertyCat) =>
  c.for_rental === c.for_sale ? c.name : `${c.name} (${c.for_rental ? 'إيجار' : 'بيع'})`;

interface PreferenceFieldProps {
  label: string;
  placeholder: string;
  searchPlaceholder: string;
  options: SearchableSelectOption[];
  value: string[];
  onChange: (value: string[]) => void;
}

/** One multi-select with its picks listed under it, since the trigger only shows a count. */
const PreferenceField: React.FC<PreferenceFieldProps> = ({ label, placeholder, searchPlaceholder, options, value, onChange }) => (
  <div className="space-y-1.5">
    <Label>{label}</Label>
    <MultiSearchableSelect
      value={value}
      onValueChange={onChange}
      options={options}
      placeholder={placeholder}
      searchPlaceholder={searchPlaceholder}
    />
    {value.length > 0 && (
      <div className="flex flex-wrap gap-1.5 pt-1">
        {options.filter(o => value.includes(o.value)).map(o => (
          <Badge key={o.value} variant="secondary" className="gap-1 font-normal">
            {o.label}
            <button
              type="button"
              aria-label={`إزالة ${o.label}`}
              className="rounded-full hover:text-destructive"
              onClick={() => onChange(value.filter(v => v !== o.value))}
            >
              <X size={12} />
            </button>
          </Badge>
        ))}
      </div>
    )}
  </div>
);

/** مفضلات العميل — view and set the areas, building statuses and categories a client prefers. */
const ClientPreferencesDialog: React.FC<ClientPreferencesDialogProps> = ({ client, onClose }) => {
  const { areas, governorates } = useLookups();
  const [buildingStatuses, setBuildingStatuses] = useState<BuildingStatus[]>([]);
  const [propertyCats, setPropertyCats] = useState<PropertyCat[]>([]);
  // null until loaded, so a failed load can never be saved over the stored lists.
  const [prefs, setPrefs] = useState<ClientPreferences | null>(null);
  const [saving, setSaving] = useState(false);

  const clientId = client?.id;

  // Statuses and categories are edited from the settings page, so they are read
  // fresh here rather than from the lookups loaded once at startup.
  useEffect(() => {
    if (!clientId) return;
    let cancelled = false;
    setPrefs(null);
    Promise.all([
      clientsService.preferences(clientId),
      settingsService.listBuildingStatuses(),
      settingsService.listPropertyCats(),
    ])
      .then(([loaded, statuses, cats]) => {
        if (cancelled) return;
        setBuildingStatuses(statuses);
        setPropertyCats(cats);
        setPrefs(loaded);
      })
      .catch(() => {
        if (cancelled) return;
        toast.error('تعذّر تحميل مفضلات العميل');
        onClose();
      });
    return () => { cancelled = true; };
    // onClose is an inline closure; depending on it would reload on every parent render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clientId]);

  const update = (key: keyof ClientPreferences, value: string[]) =>
    setPrefs(prev => (prev ? { ...prev, [key]: value } : prev));

  const handleSave = async () => {
    if (!clientId || !prefs) return;
    setSaving(true);
    try {
      await clientsService.savePreferences(clientId, prefs);
      toast.success('تم حفظ مفضلات العميل');
      onClose();
    } catch (e) {
      toast.error((e as ApiError)?.message ?? 'فشل حفظ مفضلات العميل');
    } finally {
      setSaving(false);
    }
  };

  // The select matches on labels, so an area name used in two governorates needs telling apart.
  const areaOptions = areas.map(a => ({
    value: String(a.id),
    label: areas.some(x => x.id !== a.id && x.name === a.name)
      ? `${a.name} (${governorates.find(g => g.id === a.governorate_id)?.name ?? a.id})`
      : a.name,
  }));

  return (
    <Dialog open={!!client} onOpenChange={open => !open && !saving && onClose()}>
      <DialogContent dir="rtl" className="w-[95vw] sm:max-w-lg max-h-[90vh] overflow-y-auto [&>button]:right-auto [&>button]:left-4">
        <DialogHeader className="text-right sm:text-right">
          <DialogTitle>مفضلات العميل</DialogTitle>
          <DialogDescription>{client?.full_name}</DialogDescription>
        </DialogHeader>

        {!prefs ? (
          <div className="py-10 text-center text-muted-foreground">
            <Loader2 className="mx-auto animate-spin" size={28} />
          </div>
        ) : (
          <div className="space-y-4">
            <PreferenceField
              label="المنطقة"
              placeholder="اختر المناطق"
              searchPlaceholder="بحث عن منطقة..."
              options={areaOptions}
              value={prefs.area_ids}
              onChange={v => update('area_ids', v)}
            />
            <PreferenceField
              label="حالة البناء"
              placeholder="اختر حالات البناء"
              searchPlaceholder="بحث عن حالة بناء..."
              options={buildingStatuses.map(s => ({ value: String(s.id), label: s.name }))}
              value={prefs.building_status_ids}
              onChange={v => update('building_status_ids', v)}
            />
            <PreferenceField
              label="التصنيف"
              placeholder="اختر التصنيفات"
              searchPlaceholder="بحث عن تصنيف..."
              options={propertyCats.map(c => ({ value: String(c.id), label: catLabel(c) }))}
              value={prefs.property_cat_ids}
              onChange={v => update('property_cat_ids', v)}
            />
          </div>
        )}

        <DialogFooter className="gap-2 sm:space-x-0">
          <Button variant="ghost" onClick={onClose} disabled={saving}>إلغاء</Button>
          <Button onClick={handleSave} disabled={!prefs || saving}>{saving ? 'جاري الحفظ...' : 'حفظ'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default ClientPreferencesDialog;
