import React, { useEffect, useRef, useState } from 'react';
import { Loader2, MessageCircle, Plus, Trash2, Users } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { AsyncMultiSelect } from '@/components/ui/async-multi-select';
import { toast } from 'sonner';
import { formatDateTime } from '@/lib/utils';
import { Property } from '@/types';
import { ApiError } from '@/services/api';
import { ClientOption, clientsService } from '@/services/clients';
import { Prospect, prospectsService } from '@/services/prospects';
import QuickAddClientDialog from './QuickAddClientDialog';
import { formatPhone, telHref } from '@/lib/phone';
import { propertyWhatsAppHref } from '@/lib/propertyShare';

interface PropertyProspectsDialogProps {
  /** The property whose prospects are shown; null keeps the dialog closed. */
  property: Property | null;
  onClose: () => void;
}

/** The options endpoint's ceiling, so "تحديد الكل" covers every client rather than the default 50. */
const CLIENTS_LIMIT = 500;

/**
 * العملاء المحتملون — clients added by hand and, on عقارات البيع only, those whose
 * preferences suit the property. Rentals hide the columns that tell the two apart.
 */
const PropertyProspectsDialog: React.FC<PropertyProspectsDialogProps> = ({ property, onClose }) => {
  const [prospects, setProspects] = useState<Prospect[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [picked, setPicked] = useState<ClientOption[]>([]);
  const [adding, setAdding] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Prospect | null>(null);
  // Only the latest request may write the list, so a slow response for one
  // property never lands in the dialog of the next.
  const latestLoad = useRef(0);

  const propertyId = property?.id;
  const hasSuggestions = property?.listing_type === 'بيع';

  const load = async (id: string) => {
    const ticket = ++latestLoad.current;
    setLoading(true);
    setError(false);
    try {
      const rows = await prospectsService.list(id);
      if (ticket === latestLoad.current) setProspects(rows);
    } catch {
      if (ticket === latestLoad.current) setError(true);
    } finally {
      if (ticket === latestLoad.current) setLoading(false);
    }
  };

  useEffect(() => {
    setProspects([]);
    setPicked([]);
    if (propertyId) load(propertyId);
    else latestLoad.current++;
  }, [propertyId]);

  const handleAdd = async () => {
    if (!propertyId || picked.length === 0) return;
    setAdding(true);
    try {
      const { added, skipped } = await prospectsService.add(propertyId, picked.map(c => c.id));
      if (added > 0) toast.success(added === 1 ? 'تمت إضافة العميل المحتمل' : `تمت إضافة العملاء المحتملين (${added})`);
      if (skipped > 0) toast.info(`عملاء مضافون مسبقًا تم تخطيهم (${skipped})`);
      setPicked([]);
      await load(propertyId);
    } catch (e) {
      toast.error((e as ApiError)?.message ?? 'فشل إضافة العميل المحتمل');
    } finally {
      setAdding(false);
    }
  };

  const handleDelete = async () => {
    if (!propertyId || !deleteTarget?.prospect_id) return;
    try {
      await prospectsService.remove(deleteTarget.prospect_id);
      toast.success('تم حذف العميل المحتمل');
      // Reloaded, not filtered out: the client may still be a suggestion.
      await load(propertyId);
    } catch (e) {
      toast.error((e as ApiError)?.message ?? 'فشل حذف العميل المحتمل');
    } finally {
      setDeleteTarget(null);
    }
  };

  return (
    <>
      <Dialog open={!!property} onOpenChange={open => !open && onClose()}>
        <DialogContent dir="rtl" className="w-[95vw] max-w-5xl max-h-[90vh] overflow-y-auto [&>button]:right-auto [&>button]:left-4">
          <DialogHeader className="text-right sm:text-right border-b pb-4">
            <DialogTitle>العملاء المحتملون</DialogTitle>
            <DialogDescription>كود العقار: {property?.property_code || '—'}</DialogDescription>
          </DialogHeader>

          <div className="space-y-1.5 rounded-lg border bg-muted/50 p-4">
            <div className="flex min-h-6 items-center justify-between">
              <Label>إضافة عملاء محتملين</Label>
              {picked.length > 0 && <Badge variant="secondary" className="bg-primary/10 text-primary">{picked.length} محدد</Badge>}
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="min-w-0 flex-1">
                <AsyncMultiSelect
                  value={picked}
                  onValueChange={setPicked}
                  fetchOptions={search => clientsService.options({
                    search: search || undefined,
                    status: ['نشط'],
                    not_prospect_of: propertyId,
                    limit: CLIENTS_LIMIT,
                  })}
                  optionValue={c => c.id}
                  optionLabel={c => c.full_name}
                  optionHint={c => formatPhone(c.phone)}
                  itemNoun="عميل"
                  disabled={adding}
                  placeholder="اختر من العملاء"
                  searchPlaceholder="ابحث بالاسم أو رقم الهاتف..."
                  emptyText="لا يوجد بيانات مطابقة"
                />
              </div>
              <Button onClick={handleAdd} disabled={picked.length === 0 || adding}>
                {adding ? 'جاري الإضافة...' : 'إضافة'}
                {!adding && picked.length > 0 && (
                  <span className="ms-2 rounded-full bg-primary-foreground/20 px-2 text-xs leading-5">{picked.length}</span>
                )}
              </Button>
            </div>
            <Button variant="link" size="sm" className="p-0 h-auto text-primary" onClick={() => setQuickAddOpen(true)}>
              <Plus size={14} className="ml-1" />
              إضافة عميل جديد
            </Button>
          </div>

          {loading ? (
            <div className="py-10 text-center text-muted-foreground">
              <Loader2 className="mx-auto animate-spin" size={28} />
            </div>
          ) : error ? (
            <div className="py-10 text-center text-muted-foreground">
              <p className="mb-3">تعذّر تحميل العملاء المحتملين</p>
              <Button variant="outline" size="sm" onClick={() => propertyId && load(propertyId)}>إعادة المحاولة</Button>
            </div>
          ) : prospects.length === 0 ? (
            <div className="py-10 text-center text-muted-foreground">
              <Users size={48} className="mx-auto mb-3 opacity-40" />
              لا يوجد عملاء محتملون لهذا العقار
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table className="min-w-[760px]">
                <TableHeader>
                  <TableRow>
                    <TableHead>العميل</TableHead>
                    <TableHead>رقم الهاتف</TableHead>
                    {hasSuggestions && <TableHead>المصدر</TableHead>}
                    {hasSuggestions && <TableHead>المفضلات المطابقة</TableHead>}
                    <TableHead>أُضيف بواسطة</TableHead>
                    <TableHead>تاريخ الإضافة</TableHead>
                    <TableHead>الإجراءات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {prospects.map(p => (
                    <TableRow key={p.client_id}>
                      <TableCell className="font-medium">{p.client_name}</TableCell>
                      <TableCell dir="ltr" className="text-right">
                        {p.client_phone
                          ? (
                            <a
                              // `property` is already null on the render that closes the dialog, while the rows are still here.
                              href={(property && propertyWhatsAppHref(p.client_phone, property, p.client_name)) ?? telHref(p.client_phone)}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="إرسال العقار عبر واتساب"
                              className="inline-flex items-center gap-1.5 text-primary hover:underline"
                              dir="ltr"
                            >
                              <MessageCircle size={14} />
                              {formatPhone(p.client_phone)}
                            </a>
                          )
                          : '-'}
                      </TableCell>
                      {hasSuggestions && (
                        <TableCell>
                          <Badge variant={p.prospect_id ? 'default' : 'secondary'}>{p.prospect_id ? 'إضافة يدوية' : 'حسب المفضلات'}</Badge>
                        </TableCell>
                      )}
                      {hasSuggestions && (
                        <TableCell>
                          {p.matched.length === 0 ? '-' : (
                            <div className="flex flex-wrap gap-1">
                              {p.matched.map(m => <Badge key={m} variant="outline" className="font-normal">{m}</Badge>)}
                            </div>
                          )}
                        </TableCell>
                      )}
                      <TableCell>{p.added_by_name || '-'}</TableCell>
                      <TableCell dir="ltr" className="text-right whitespace-nowrap">{formatDateTime(p.added_at)}</TableCell>
                      <TableCell>
                        {p.prospect_id ? (
                          <Button
                            variant="ghost"
                            size="icon"
                            title="حذف"
                            className="text-destructive hover:text-destructive"
                            onClick={() => setDeleteTarget(p)}
                          >
                            <Trash2 size={16} />
                          </Button>
                        ) : '-'}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <QuickAddClientDialog open={quickAddOpen} onOpenChange={setQuickAddOpen} onClientAdded={c => setPicked(prev => [...prev, c])} />

      <AlertDialog open={!!deleteTarget} onOpenChange={open => !open && setDeleteTarget(null)}>
        <AlertDialogContent dir="rtl">
          <AlertDialogHeader className="text-right sm:text-right">
            <AlertDialogTitle>تأكيد الحذف</AlertDialogTitle>
            <AlertDialogDescription>
              هل تريد حذف «{deleteTarget?.client_name}» من العملاء المحتملين لهذا العقار؟ لن يُحذف العميل نفسه.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 sm:space-x-0">
            <AlertDialogCancel>إلغاء</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">حذف</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export default PropertyProspectsDialog;
