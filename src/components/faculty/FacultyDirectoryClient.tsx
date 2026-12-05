'use client';

import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { SchoolImagePlaceholder } from '@/components/shared/SchoolImagePlaceholder';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import type { PlaceholderId } from '@/lib/media/placeholders';
import type { FacultyMember } from '@/types/database';

type FacultyFilter = 'all' | 'leadership' | 'teaching' | 'support';

export function FacultyDirectoryClient({ faculty }: { faculty: FacultyMember[] }) {
  const [filter, setFilter] = useState<FacultyFilter>('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return faculty.filter((member) => {
      const designation = member.designation.toLowerCase();
      if (filter === 'leadership' && !designation.includes('headmaster')) {
        return false;
      }
      if (
        filter === 'teaching' &&
        (designation.includes('non-teaching') || designation.includes('office staff'))
      ) {
        return false;
      }
      if (
        filter === 'support' &&
        !designation.includes('non-teaching') &&
        !designation.includes('office staff')
      ) {
        return false;
      }
      if (q) {
        const hay = `${member.full_name} ${member.designation} ${member.department} ${member.qualification ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [faculty, filter, query]);

  const filterTabs: { id: FacultyFilter; label: string }[] = [
    { id: 'all', label: `All Members (${faculty.length})` },
    { id: 'leadership', label: 'Leadership' },
    { id: 'teaching', label: 'Teaching Faculty' },
    { id: 'support', label: 'Office & Support Staff' },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-3 rounded-2xl border border-[#438BC4]/25 bg-[#FFF8E7]/50 p-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:p-4">
        <div className="no-scrollbar flex flex-nowrap gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
          {filterTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold transition-colors cursor-pointer sm:py-1.5 ${
                filter === tab.id
                  ? 'bg-[#0055A0] text-white'
                  : 'border border-[#438BC4]/30 bg-white text-[#12284B] hover:border-[#0055A0]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full min-w-0 sm:w-64">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#438BC4]"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search teacher or subject..."
            className="pl-9 text-xs"
          />
        </div>
      </div>

      <div data-motion-skip-batch="true" className="grid gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {filtered.map((member, idx) => {
          const slot =
            (member.placeholder_id as PlaceholderId | undefined) ?? 'FACULTY_SCIENCE_DEPT';
          const isHeadmaster = member.designation.toLowerCase().includes('headmaster');

          return (
            <article
              key={member.id}
              className="overflow-hidden rounded-2xl border border-[#438BC4]/25 bg-white shadow-sm transition-shadow hover:shadow-md"
            >
              <SchoolImagePlaceholder
                placeholderId={slot}
                overrideSrc={member.photo_path}
                alt={member.full_name}
                objectPosition={isHeadmaster ? 'center 18%' : 'center top'}
                priority={idx < 4}
                className="aspect-[4/5] w-full"
              />
              <div className="p-4">
                <Badge variant={isHeadmaster ? 'navy' : 'clouds'} className="mb-2">
                  {member.designation}
                </Badge>
                <h2 className="text-base font-bold text-[#12284B]">{member.full_name}</h2>
                <p className="mt-1 text-xs font-semibold text-[#0055A0]">{member.department}</p>
                {member.qualification && (
                  <p className="mt-1.5 text-xs text-[#12284B]/70">{member.qualification}</p>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
