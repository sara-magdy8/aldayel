import * as React from "react";
import { Check, ChevronDown, Loader2, Minus, X } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";

interface AsyncMultiSelectProps<T> {
  /** The picked options themselves, so they stay labelled when a search hides them. */
  value: T[];
  onValueChange: (options: T[]) => void;
  /** Queries the backend. Runs once when the popover opens, then debounced per keystroke. */
  fetchOptions: (search: string) => Promise<T[]>;
  optionValue: (option: T) => string;
  optionLabel: (option: T) => string;
  /** Secondary text at the far side of the row, laid out LTR (e.g. a phone number). */
  optionHint?: (option: T) => string;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyText?: string;
  loadingText?: string;
  /** Noun after the footer's count, e.g. "عميل". */
  itemNoun?: string;
  disabled?: boolean;
}

const CheckBox = ({ state }: { state: boolean | "mixed" }) => (
  <span
    aria-hidden
    className={cn(
      "flex h-5 w-5 shrink-0 items-center justify-center rounded border",
      state ? "border-primary bg-primary text-primary-foreground" : "border-input bg-background",
    )}
  >
    {state === "mixed" ? <Minus className="!h-3.5 !w-3.5" /> : state ? <Check className="!h-3.5 !w-3.5" /> : null}
  </span>
);

/**
 * The multi-pick counterpart to AsyncSearchableSelect: picks show as removable
 * chips, and "تحديد الكل" covers the rows currently listed — so after a search
 * it adds only the matches, on top of what was already picked.
 */
export function AsyncMultiSelect<T>({
  value,
  onValueChange,
  fetchOptions,
  optionValue,
  optionLabel,
  optionHint,
  placeholder = "اختر...",
  searchPlaceholder = "بحث...",
  emptyText = "لا توجد نتائج",
  loadingText = "جاري البحث...",
  itemNoun = "",
  disabled,
}: AsyncMultiSelectProps<T>) {
  const [open, setOpen] = React.useState(false);
  const [search, setSearch] = React.useState("");
  const [options, setOptions] = React.useState<T[]>([]);
  const [loading, setLoading] = React.useState(false);
  // Size of the unfiltered list, for the footer; a search must not shrink it.
  const [total, setTotal] = React.useState(0);

  // Held in a ref so callers can pass an inline closure without the fetch
  // effect re-firing on every parent render.
  const fetchRef = React.useRef(fetchOptions);
  React.useEffect(() => {
    fetchRef.current = fetchOptions;
  });

  React.useEffect(() => {
    if (!open) {
      setSearch("");
      return;
    }
    let cancelled = false;
    setLoading(true);
    const t = setTimeout(async () => {
      try {
        const res = await fetchRef.current(search);
        if (cancelled) return;
        setOptions(res);
        if (!search) setTotal(res.length);
      } catch {
        if (!cancelled) setOptions([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, search ? 300 : 0);

    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [open, search]);

  const pickedIds = new Set(value.map(optionValue));
  const unpicked = options.filter(o => !pickedIds.has(optionValue(o)));
  const allState: boolean | "mixed" =
    options.length === 0 || unpicked.length === options.length ? false : unpicked.length === 0 ? true : "mixed";

  const remove = (id: string) => onValueChange(value.filter(o => optionValue(o) !== id));
  const toggle = (o: T) => (pickedIds.has(optionValue(o)) ? remove(optionValue(o)) : onValueChange([...value, o]));
  const toggleAll = () => {
    if (unpicked.length > 0) {
      onValueChange([...value, ...unpicked]);
      return;
    }
    const listed = new Set(options.map(optionValue));
    onValueChange(value.filter(o => !listed.has(optionValue(o))));
  };

  // cmdk turns Enter anywhere inside it into "pick the highlighted row"; the
  // header and footer buttons need their own Enter.
  const keepEnter = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") e.stopPropagation();
  };

  return (
    <Popover open={open} onOpenChange={o => !disabled && setOpen(o)}>
      <PopoverTrigger asChild>
        {/* A div, not a button: the chips hold buttons of their own. */}
        <div
          role="combobox"
          aria-expanded={open}
          aria-disabled={disabled}
          aria-label={placeholder}
          tabIndex={disabled ? -1 : 0}
          onKeyDown={e => {
            if (disabled || e.target !== e.currentTarget) return;
            if (e.key === "Enter" || e.key === " " || e.key === "ArrowDown") {
              e.preventDefault();
              setOpen(true);
            }
          }}
          className={cn(
            "flex min-h-10 w-full cursor-pointer items-center justify-between gap-2 rounded-md border border-input bg-background px-3 py-1.5 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
            open && "border-primary ring-2 ring-primary/20",
            disabled && "cursor-not-allowed opacity-50",
          )}
        >
          <div className="flex max-h-28 min-w-0 flex-1 flex-wrap items-center gap-1.5 overflow-y-auto">
            {value.map(o => {
              const id = optionValue(o);
              return (
                <span key={id} className="inline-flex max-w-full items-center gap-1 rounded bg-primary/10 py-0.5 pe-1 ps-2 text-primary">
                  <span className="truncate">{optionLabel(o)}</span>
                  <button
                    type="button"
                    disabled={disabled}
                    aria-label={`إزالة ${optionLabel(o)}`}
                    className="rounded p-0.5 hover:bg-primary/20"
                    onClick={e => {
                      e.stopPropagation();
                      remove(id);
                    }}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </span>
              );
            })}
            <span className="text-muted-foreground">{value.length ? "إضافة المزيد..." : placeholder}</span>
          </div>
          <ChevronDown className={cn("h-4 w-4 shrink-0 opacity-50 transition-transform", open && "rotate-180")} />
        </div>
      </PopoverTrigger>
      <PopoverContent className="w-[--radix-popover-trigger-width] min-w-[16rem] p-0" align="start" dir="rtl">
        {/* shouldFilter={false}: the server already decided what matches. */}
        <Command dir="rtl" shouldFilter={false}>
          <CommandInput placeholder={searchPlaceholder} value={search} onValueChange={setSearch} />

          <div className="flex items-center justify-between border-b bg-muted/50 px-3 py-2 text-sm" onKeyDown={keepEnter}>
            <button
              type="button"
              role="checkbox"
              aria-checked={allState}
              disabled={loading || options.length === 0}
              onClick={toggleAll}
              className="flex items-center gap-2 font-medium disabled:opacity-50"
            >
              <CheckBox state={allState} />
              تحديد الكل{!loading && ` (${options.length})`}
            </button>
            {value.length > 0 && (
              <button type="button" onClick={() => onValueChange([])} className="text-primary hover:underline">
                مسح التحديد
              </button>
            )}
          </div>

          {/* Sized to the space beside the trigger so the footer never leaves the screen. */}
          <CommandList className="max-h-[clamp(6rem,calc(var(--radix-popover-content-available-height)-9.5rem),18rem)]">
            {loading ? (
              <div className="flex items-center justify-center py-6 text-sm text-muted-foreground">
                <Loader2 className="me-2 h-4 w-4 animate-spin" /> {loadingText}
              </div>
            ) : (
              <>
                <CommandEmpty>{emptyText}</CommandEmpty>
                <CommandGroup>
                  {options.map(o => {
                    const id = optionValue(o);
                    const checked = pickedIds.has(id);
                    return (
                      <CommandItem
                        key={id}
                        value={id}
                        onSelect={() => toggle(o)}
                        className={cn("cursor-pointer gap-2 py-2", checked && "bg-primary/10")}
                      >
                        <CheckBox state={checked} />
                        <span className="min-w-0 flex-1 truncate">
                          {optionLabel(o)}
                          {checked && <span className="sr-only"> (محدد)</span>}
                        </span>
                        {optionHint && <span dir="ltr" className="shrink-0 opacity-70">{optionHint(o)}</span>}
                      </CommandItem>
                    );
                  })}
                </CommandGroup>
              </>
            )}
          </CommandList>

          <div className="flex items-center justify-between border-t px-3 py-2" onKeyDown={keepEnter}>
            <span className="text-sm text-muted-foreground">
              تم تحديد {value.length}{total >= value.length && total > 0 ? ` من ${total}` : ""} {itemNoun}
            </span>
            <Button type="button" variant="outline" size="sm" onClick={() => setOpen(false)}>تم</Button>
          </div>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
