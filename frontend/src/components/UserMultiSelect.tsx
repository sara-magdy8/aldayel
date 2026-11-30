import * as React from 'react';
import { Check, ChevronDown, PhoneOff } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import type { AssignableUser } from '@/services/settings';

/** A user may be assigned only once a phone number is on file. */
const hasPhone = (user: { phone: string | null }) => !!user.phone && user.phone.trim() !== '';

interface UserMultiSelectProps {
  users: AssignableUser[];
  /** Ids of the users currently selected. */
  value: number[];
  onValueChange: (ids: number[]) => void;
  /**
   * Called instead of selecting when the picked user has no phone number. The
   * parent decides how to tell the user (the settings page opens a popup);
   * `select` completes the pick once a phone has been recorded.
   */
  onUserWithoutPhone: (user: AssignableUser, select: () => void) => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
}

/**
 * A multi-select of system users. Each pick toggles the user in `value`; a user
 * with no phone cannot be added and is handed to `onUserWithoutPhone` instead.
 * Built from Popover + cmdk like SearchableSelect so typing filters by name.
 */
export function UserMultiSelect({
  users, value, onValueChange, onUserWithoutPhone,
  placeholder = 'اختر المستخدمين...', className, disabled,
}: UserMultiSelectProps) {
  const [open, setOpen] = React.useState(false);
  const selected = users.filter(u => value.includes(u.id));

  const toggle = (user: AssignableUser) => {
    if (value.includes(user.id)) {
      onValueChange(value.filter(id => id !== user.id));
      return;
    }
    if (!hasPhone(user)) {
      onUserWithoutPhone(user, () => onValueChange([...value, user.id]));
      return;
    }
    onValueChange([...value, user.id]);
  };

  const summary = selected.length === 0
    ? placeholder
    : selected.length <= 2
      ? selected.map(u => u.name).join('، ')
      : `${selected.length} مستخدمين`;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          disabled={disabled}
          className={cn(
            'flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm',
            'ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2',
            'disabled:cursor-not-allowed disabled:opacity-50',
            selected.length === 0 && 'text-muted-foreground',
            className,
          )}
        >
          <span className="truncate">{summary}</span>
          <ChevronDown className="h-4 w-4 opacity-50 shrink-0" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="p-0 w-[var(--radix-popover-trigger-width)] min-w-[16rem]" align="start" dir="rtl">
        <Command>
          <CommandInput placeholder="بحث باسم المستخدم..." />
          <CommandList>
            <CommandEmpty>لا توجد نتائج</CommandEmpty>
            <CommandGroup>
              {users.map(user => {
                const checked = value.includes(user.id);
                return (
                  <CommandItem key={user.id} value={user.name} onSelect={() => toggle(user)} className="gap-2">
                    <span className={cn(
                      'flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border border-primary',
                      checked ? 'bg-primary text-primary-foreground' : 'opacity-50',
                    )}>
                      {checked && <Check className="h-3 w-3" />}
                    </span>
                    <span className="flex-1 truncate">{user.name}</span>
                    {!user.is_active && <span className="text-xs text-muted-foreground">غير نشط</span>}
                    {!hasPhone(user) && (
                      <PhoneOff className="h-3.5 w-3.5 text-destructive shrink-0" aria-label="بدون رقم هاتف" />
                    )}
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
