import React from 'react';
import { AsyncSearchableSelect } from '@/components/ui/async-searchable-select';
import { AssignableUser, settingsService } from '@/services/settings';

interface ResponsibleUserSelectProps {
  /** User id; '' means none. */
  value: string;
  /** Name of the current pick, shown before the options are fetched. */
  selectedName?: string;
  /** Called with no user when the pick is cleared. */
  onChange: (user?: AssignableUser) => void;
}

/** الموظف المسؤول — optional picker over the active system users. */
const ResponsibleUserSelect: React.FC<ResponsibleUserSelectProps> = ({ value, selectedName, onChange }) => {
  // The endpoint returns every user, so active-only and the search apply here.
  const fetchUsers = async (search: string) => {
    const term = search.trim().toLowerCase();
    const users = await settingsService.listAssignableUsers();
    return users.filter(u => u.is_active && u.name.toLowerCase().includes(term));
  };

  return (
    <AsyncSearchableSelect
      value={value}
      onSelect={onChange}
      onClear={() => onChange()}
      fetchOptions={fetchUsers}
      optionValue={u => String(u.id)}
      optionLabel={u => u.name}
      selectedLabel={selectedName}
      placeholder="اختر الموظف المسؤول"
      searchPlaceholder="ابحث باسم الموظف..."
      emptyText="لا يوجد موظف مطابق"
    />
  );
};

export default ResponsibleUserSelect;
