'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { HeartHandshake, Search, ShieldCheck, UserPlus, Users } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import type { PublicAlumniMember } from '@/types/database';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'JV';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function MembershipDirectoryClient({
  members,
}: {
  members: PublicAlumniMember[];
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [decadeFilter, setDecadeFilter] = useState<string>('all');

  const decades = useMemo(() => {
    const set = new Set<string>();
    for (const m of members) {
      const y = Number(m.madhyamikYear || m.enrolledYear);
      if (!Number.isNaN(y) && y >= 1950) {
        set.add(`${Math.floor(y / 10) * 10}s`);
      }
    }
    return Array.from(set).sort();
  }, [members]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return members.filter((member) => {
      if (decadeFilter !== 'all') {
        const y = Number(member.madhyamikYear || member.enrolledYear);
        const decade = !Number.isNaN(y) && y >= 1950 ? `${Math.floor(y / 10) * 10}s` : '';
        if (decade !== decadeFilter) return false;
      }

      if (q) {
        const hay = [
          member.fullName,
          member.enrolledYear,
          member.madhyamikYear,
          member.madhyamikSchool,
          member.hsYear ?? '',
          member.hsSchool ?? '',
          member.rememberedTeachers ?? '',
          member.memories ?? '',
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [members, searchQuery, decadeFilter]);

  return (
    <div className="space-y-6">
      {/* Sub-Navigation Pills */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#438BC4]/25 bg-[#FFF8E7]/70 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/alumni"
            className="inline-flex items-center gap-2 rounded-full border border-[#438BC4]/35 bg-white px-4 py-2 text-xs font-bold text-[#12284B] transition-colors hover:border-[#0055A0] hover:bg-[#8CC1E9]/20"
          >
            <UserPlus className="h-3.5 w-3.5 text-[#0055A0]" aria-hidden="true" />
            <span>Welcome Back • Register</span>
          </Link>
          <Link
            href="/alumni/membership"
            className="inline-flex items-center gap-2 rounded-full bg-[#12284B] px-4 py-2 text-xs font-bold text-white shadow-xs"
          >
            <Users className="h-3.5 w-3.5 text-[#8CC1E9]" aria-hidden="true" />
            <span>Membership Records</span>
          </Link>
          <Link
            href="/donate"
            className="inline-flex items-center gap-2 rounded-full border border-[#438BC4]/35 bg-white px-4 py-2 text-xs font-bold text-[#12284B] transition-colors hover:border-[#0055A0] hover:bg-[#8CC1E9]/20"
          >
            <HeartHandshake className="h-3.5 w-3.5 text-[#0055A0]" aria-hidden="true" />
            <span>Donate &amp; Support</span>
          </Link>
        </div>

        <Badge variant="default" className="px-3 py-1 text-xs">
          Record Found: {filtered.length}
        </Badge>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#438BC4]/25 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-md">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#438BC4]"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by alumnus name, batch year, teachers, or memories..."
            className="pl-9"
          />
        </div>

        {decades.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setDecadeFilter('all')}
              className={`cursor-pointer rounded-full px-3 py-1.5 text-xs font-bold transition-colors ${
                decadeFilter === 'all'
                  ? 'bg-[#0055A0] text-white'
                  : 'border border-[#438BC4]/30 bg-slate-50 text-[#12284B] hover:border-[#0055A0]'
              }`}
            >
              All Batches
            </button>
            {decades.map((dec) => (
              <button
                key={dec}
                type="button"
                onClick={() => setDecadeFilter(dec)}
                className={`cursor-pointer rounded-full px-3 py-1.5 text-xs font-bold transition-colors ${
                  decadeFilter === dec
                    ? 'bg-[#0055A0] text-white'
                    : 'border border-[#438BC4]/30 bg-slate-50 text-[#12284B] hover:border-[#0055A0]'
                }`}
              >
                {dec}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Directory Content */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#438BC4]/25 bg-[#FFF8E7]/50 p-10 text-center">
          <Users className="mx-auto h-8 w-8 text-[#0055A0]" aria-hidden="true" />
          <h2 className="mt-3 font-editorial text-xl font-bold text-[#12284B]">
            {members.length === 0
              ? 'Approved Alumni Directory Is Ready'
              : 'No Matching Alumni Records'}
          </h2>
          <p className="mx-auto mt-2 max-w-lg text-sm text-[#12284B]/75">
            {members.length === 0
              ? 'Verified alumni approved by the Headmaster or School Admin appear here. Register now to join the official directory.'
              : 'Try clearing your search or selecting All Batches above.'}
          </p>
          <Link
            href="/alumni"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#0055A0] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#12284B]"
          >
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            <span>Register as an Alumnus</span>
          </Link>
        </div>
      ) : (
        <>
          {/* Desktop Structured Table matching membership.aspx columns */}
          <div className="hidden overflow-hidden rounded-2xl border border-[#438BC4]/30 bg-white shadow-xs md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#438BC4]/25 bg-[#12284B] text-xs font-bold uppercase tracking-wider text-white">
                  <tr>
                    <th className="px-5 py-3.5">Name</th>
                    <th className="px-4 py-3.5">Enrolled @ JV</th>
                    <th className="px-4 py-3.5">Years @ JV</th>
                    <th className="px-4 py-3.5">Madhyamik</th>
                    <th className="px-4 py-3.5">H.S.</th>
                    <th className="px-5 py-3.5">Memories @ JV</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#438BC4]/15">
                  {filtered.map((member) => (
                    <tr key={member.id} className="align-top transition-colors hover:bg-[#FFF8E7]/45">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          {member.photoUrl ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={member.photoUrl}
                              alt={member.fullName}
                              className="h-10 w-10 shrink-0 rounded-full border border-[#438BC4]/35 object-cover"
                            />
                          ) : (
                            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#12284B] text-xs font-bold text-[#FFF8E7]">
                              {getInitials(member.fullName)}
                            </span>
                          )}
                          <div>
                            <div className="font-bold text-[#12284B]">{member.fullName}</div>
                            {member.rememberedTeachers && (
                              <div className="mt-0.5 text-[11px] text-[#0055A0]">
                                Teachers: {member.rememberedTeachers}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4 font-semibold text-[#12284B]">
                        {member.enrolledYear}
                      </td>
                      <td className="px-4 py-4 font-semibold text-[#12284B]">
                        {member.yearsAtJv}
                      </td>
                      <td className="px-4 py-4 text-xs text-[#12284B]">
                        <div className="font-bold text-[#0055A0]">[{member.madhyamikYear}]</div>
                        <div>{member.madhyamikSchool}</div>
                      </td>
                      <td className="px-4 py-4 text-xs text-[#12284B]">
                        {member.hsYear ? (
                          <>
                            <div className="font-bold text-[#0055A0]">[{member.hsYear}]</div>
                            <div>{member.hsSchool || 'Jadavpur Vidyapith'}</div>
                          </>
                        ) : (
                          <span className="text-[#12284B]/45">—</span>
                        )}
                      </td>
                      <td className="max-w-md px-5 py-4 text-xs leading-relaxed text-[#12284B]/85">
                        {member.memories || <span className="text-[#12284B]/45">—</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Responsive Cards */}
          <div className="grid gap-4 md:hidden">
            {filtered.map((member) => (
              <div
                key={member.id}
                className="space-y-3 rounded-2xl border border-[#438BC4]/25 bg-white p-4 shadow-xs"
              >
                <div className="flex items-center gap-3">
                  {member.photoUrl ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={member.photoUrl}
                      alt={member.fullName}
                      className="h-11 w-11 shrink-0 rounded-full border border-[#438BC4]/35 object-cover"
                    />
                  ) : (
                    <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#12284B] text-xs font-bold text-[#FFF8E7]">
                      {getInitials(member.fullName)}
                    </span>
                  )}
                  <div>
                    <h3 className="font-bold text-[#12284B]">{member.fullName}</h3>
                    <p className="text-xs font-semibold text-[#0055A0]">
                      Enrolled {member.enrolledYear} • {member.yearsAtJv} yrs @ JV
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#FFF8E7]/60 p-3 text-xs">
                  <div>
                    <span className="block text-[10px] font-bold uppercase text-[#0055A0]">
                      Madhyamik
                    </span>
                    <span className="font-bold text-[#12284B]">[{member.madhyamikYear}]</span>{' '}
                    <span className="text-[#12284B]/85">{member.madhyamikSchool}</span>
                  </div>
                  <div>
                    <span className="block text-[10px] font-bold uppercase text-[#0055A0]">H.S.</span>
                    {member.hsYear ? (
                      <>
                        <span className="font-bold text-[#12284B]">[{member.hsYear}]</span>{' '}
                        <span className="text-[#12284B]/85">
                          {member.hsSchool || 'Jadavpur Vidyapith'}
                        </span>
                      </>
                    ) : (
                      <span className="text-[#12284B]/45">—</span>
                    )}
                  </div>
                </div>

                {member.rememberedTeachers && (
                  <p className="text-xs text-[#0055A0]">
                    <strong>Remembered Teachers:</strong> {member.rememberedTeachers}
                  </p>
                )}

                {member.memories && (
                  <p className="text-xs leading-relaxed text-[#12284B]/85">{member.memories}</p>
                )}
              </div>
            ))}
          </div>
        </>
      )}

      {/* Privacy Disclaimer matching reference membership.aspx / alumni.aspx */}
      <div className="flex items-start gap-3 rounded-2xl border border-[#438BC4]/25 bg-[#FFF8E7]/60 p-4 text-xs leading-relaxed text-[#12284B]/85">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#0055A0]" aria-hidden="true" />
        <p>
          <strong>Confidentiality Note:</strong> Private contact details (mobile numbers, email
          addresses, residential addresses, occupation, and submitted marksheets) are never
          published here. To reach a registered alumnus, contact the School Office via{' '}
          <Link href="/contact" className="font-bold text-[#0055A0] underline">
            Contact Us
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
