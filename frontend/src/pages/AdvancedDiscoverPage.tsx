import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Award, Bookmark, BookmarkCheck, Check, Clock3, Compass, MapPin, RefreshCw, Repeat, SlidersHorizontal, Sparkles, Users } from 'lucide-react';
import { AppPageShell } from '../components/ui/AppPageShell';
import { Button } from '../components/ui/Button';
import { ProposeExchangeModal } from '../components/exchange/ProposeExchangeModal';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { UserSummary } from '../types';

type DiscoverySkill = {
  id?: number;
  skill_name: string;
  category: string;
  experience_level: string;
  skill_type: 'OFFERED' | 'NEEDED';
  description?: string;
};

type DiscoveryMember = UserSummary & {
  availability?: string;
  reliability_score?: number;
  completed_exchanges_count?: number;
  skills_offered: string[];
  skills_needed: string[];
  skills_detail: DiscoverySkill[];
  skill_categories: string[];
};

type BookmarkedSkill = {
  key: string;
  skill_name: string;
  category: string;
  experience_level: string;
  user_id: number;
  user_name: string;
  avatar_url?: string;
};

type Collection = 'DISCOVER' | 'SAVED' | 'BOOKMARKS';
type SortOption = 'RELEVANCE' | 'DISTANCE' | 'TRUST' | 'SKILLS';

const storageKey = (userId: number, collection: string) => `skillbarter_discovery_${collection}_${userId}`;
const readCollection = <T,>(key: string): T[] => {
  try {
    const stored = window.localStorage.getItem(key);
    const parsed: unknown = stored ? JSON.parse(stored) : [];
    return Array.isArray(parsed) ? parsed as T[] : [];
  } catch {
    return [];
  }
};
const skillKey = (userId: number, skillName: string) => `${userId}:${skillName.toLowerCase()}`;
const labelClass = 'mb-1.5 block text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500';
const selectClass = 'h-10 w-full border border-[#d9dde2] bg-white px-3 text-xs text-[#17233b] outline-none focus-visible:border-[#d31d24] focus-visible:ring-2 focus-visible:ring-[#d31d24]/20';

const DiscoveryCard: React.FC<{
  member: DiscoveryMember;
  isSaved: boolean;
  bookmarkedKeys: Set<string>;
  onSave: (member: DiscoveryMember) => void;
  onBookmark: (member: DiscoveryMember, skill: DiscoverySkill) => void;
  onPropose: (member: DiscoveryMember) => void;
}> = ({ member, isSaved, bookmarkedKeys, onSave, onBookmark, onPropose }) => {
  const offeredSkills = member.skills_detail.filter(skill => skill.skill_type === 'OFFERED');
  return (
    <article className="border border-[#e1e4e8] bg-white p-4 transition hover:border-[#cbd1d9] hover:shadow-sm sm:p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <Link to={`/profile/${member.id}`} className="flex min-w-0 flex-1 items-start gap-3">
          <img src={member.avatar_url || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&auto=format&fit=crop&q=80'} alt="" className="h-12 w-12 shrink-0 rounded-full border border-[#dfe3e8] object-cover" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate text-sm font-bold text-[#17233b]">{member.full_name || 'SkillBarter member'}</h2>
              {member.verified && <span className="inline-flex items-center gap-1 text-[9px] font-bold uppercase text-[#28735b]"><Check className="h-3 w-3" />Verified</span>}
            </div>
            <p className="mt-0.5 truncate text-xs text-slate-500">{member.headline || (member.username ? `@${member.username}` : 'Peer skill partner')}</p>
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] font-semibold text-slate-500">
              <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3 text-[#d31d24]" />{member.distance_display || 'Online'}</span>
              <span className="inline-flex items-center gap-1"><Award className="h-3 w-3 text-[#d31d24]" />{Math.round(member.trust_score || 0)} trust</span>
              <span className="inline-flex items-center gap-1"><Clock3 className="h-3 w-3 text-[#d31d24]" />{member.availability || 'Flexible'}</span>
            </div>
          </div>
        </Link>
        <button type="button" onClick={() => onSave(member)} aria-pressed={isSaved} className={`inline-flex h-9 shrink-0 items-center justify-center gap-2 border px-3 text-xs font-bold transition ${isSaved ? 'border-[#f1c8ca] bg-[#fff5f5] text-[#b8171d]' : 'border-[#e1e4e8] bg-white text-slate-600 hover:border-[#d31d24] hover:text-[#b8171d]'}`}>
          {isSaved ? <BookmarkCheck className="h-3.5 w-3.5" /> : <Bookmark className="h-3.5 w-3.5" />}
          {isSaved ? 'Saved' : 'Save profile'}
        </button>
      </div>

      <div className="mt-4 border-t border-[#edf0f2] pt-3">
        <div className="mb-2 flex items-center justify-between gap-3">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Skills they can teach</p>
          {member.completed_exchanges_count ? <span className="text-[10px] text-slate-400">{member.completed_exchanges_count} exchanges</span> : null}
        </div>
        {offeredSkills.length ? (
          <div className="grid gap-2 sm:grid-cols-2">
            {offeredSkills.slice(0, 6).map((skill, index) => {
              const key = skillKey(member.id, skill.skill_name);
              const isBookmarked = bookmarkedKeys.has(key);
              return (
                <div key={`${key}-${index}`} className="flex min-w-0 items-center justify-between gap-2 border border-[#edf0f2] bg-[#fafbfb] px-3 py-2">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-[#17233b]">{skill.skill_name}</p>
                    <p className="mt-0.5 truncate text-[10px] text-slate-500">{skill.category || 'Other'} · {skill.experience_level || 'Experience not specified'}</p>
                  </div>
                  <button type="button" onClick={() => onBookmark(member, skill)} aria-label={`${isBookmarked ? 'Remove bookmark for' : 'Bookmark'} ${skill.skill_name}`} aria-pressed={isBookmarked} className={`flex h-8 w-8 shrink-0 items-center justify-center transition ${isBookmarked ? 'text-[#d31d24]' : 'text-slate-400 hover:text-[#d31d24]'}`}>
                    {isBookmarked ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
                  </button>
                </div>
              );
            })}
          </div>
        ) : <p className="text-xs text-slate-400">This member hasn’t listed teaching skills yet.</p>}
      </div>
      <div className="mt-4 flex flex-wrap justify-end gap-2 border-t border-[#edf0f2] pt-3">
        <Link to={`/profile/${member.id}`}><Button size="sm" variant="outline">View profile</Button></Link>
        <Button size="sm" onClick={() => onPropose(member)} icon={<Repeat className="h-3.5 w-3.5" />}>Propose exchange</Button>
      </div>
    </article>
  );
};

export const AdvancedDiscoverPage: React.FC = () => {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const userId = Number(currentUser?.id || 0);
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [members, setMembers] = useState<DiscoveryMember[]>([]);
  const [savedProfiles, setSavedProfiles] = useState<DiscoveryMember[]>(() => readCollection(storageKey(userId, 'profiles')));
  const [bookmarkedSkills, setBookmarkedSkills] = useState<BookmarkedSkill[]>(() => readCollection(storageKey(userId, 'skills')));
  const [collection, setCollection] = useState<Collection>('DISCOVER');
  const [category, setCategory] = useState('ALL');
  const [level, setLevel] = useState('ALL');
  const [availability, setAvailability] = useState('ALL');
  const [radius, setRadius] = useState(100);
  const [sortBy, setSortBy] = useState<SortOption>('RELEVANCE');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [selectedPartner, setSelectedPartner] = useState<DiscoveryMember | null>(null);

  const loadMembers = async () => {
    try {
      setMembers(await api.getNearbyUsers(100));
      setLoadError('');
    } catch (error) {
      console.error(error);
      setLoadError(error instanceof Error ? error.message : 'Unable to load people right now.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    api.getNearbyUsers(100).then(data => {
      if (active) {
        setMembers(data);
        setLoadError('');
      }
    }).catch(error => {
      if (active) {
        console.error(error);
        setLoadError(error instanceof Error ? error.message : 'Unable to load people right now.');
      }
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    window.localStorage.setItem(storageKey(userId, 'profiles'), JSON.stringify(savedProfiles));
  }, [savedProfiles, userId]);
  useEffect(() => {
    window.localStorage.setItem(storageKey(userId, 'skills'), JSON.stringify(bookmarkedSkills));
  }, [bookmarkedSkills, userId]);

  const categories = useMemo(() => Array.from(new Set(members.flatMap(member => member.skills_detail
    .filter(skill => skill.skill_type === 'OFFERED')
    .map(skill => skill.category)
    .filter(Boolean)))).sort((a, b) => a.localeCompare(b)), [members]);
  const bookmarkedKeys = useMemo(() => new Set(bookmarkedSkills.map(skill => skill.key)), [bookmarkedSkills]);
  const savedIds = useMemo(() => new Set(savedProfiles.map(profile => Number(profile.id))), [savedProfiles]);

  const filteredMembers = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    const filtered = members.filter(member => {
      const offered = member.skills_detail.filter(skill => skill.skill_type === 'OFFERED');
      const matchesQuery = !normalizedQuery || [
        member.full_name, member.username, member.headline, ...offered.map(skill => skill.skill_name),
      ].filter(Boolean).some(value => String(value).toLowerCase().includes(normalizedQuery));
      const matchesCategory = category === 'ALL' || offered.some(skill => skill.category.toLowerCase() === category.toLowerCase());
      const matchesLevel = level === 'ALL' || offered.some(skill => skill.experience_level.toLowerCase().includes(level.toLowerCase()));
      const matchesAvailability = availability === 'ALL' || String(member.availability || '').toLowerCase().includes(availability.toLowerCase());
      return matchesQuery && matchesCategory && matchesLevel && matchesAvailability && Number(member.distance_km ?? 999) <= radius;
    });
    const score = (member: DiscoveryMember) => Math.round(member.trust_score || 0) * 0.6
      + Math.max(0, 100 - Number(member.distance_km ?? 100)) * 0.2
      + member.skills_detail.filter(skill => skill.skill_type === 'OFFERED').length * 3;
    return filtered.sort((a, b) => {
      if (sortBy === 'DISTANCE') return Number(a.distance_km ?? 999) - Number(b.distance_km ?? 999);
      if (sortBy === 'TRUST') return Number(b.trust_score || 0) - Number(a.trust_score || 0);
      if (sortBy === 'SKILLS') return b.skills_detail.filter(skill => skill.skill_type === 'OFFERED').length - a.skills_detail.filter(skill => skill.skill_type === 'OFFERED').length;
      return score(b) - score(a);
    });
  }, [members, query, category, level, availability, radius, sortBy]);

  const toggleSavedProfile = (member: DiscoveryMember) => {
    setSavedProfiles(current => current.some(profile => Number(profile.id) === Number(member.id))
      ? current.filter(profile => Number(profile.id) !== Number(member.id))
      : [member, ...current]);
  };
  const toggleBookmarkedSkill = (member: DiscoveryMember, skill: DiscoverySkill) => {
    const key = skillKey(member.id, skill.skill_name);
    setBookmarkedSkills(current => current.some(saved => saved.key === key)
      ? current.filter(saved => saved.key !== key)
      : [{ key, skill_name: skill.skill_name, category: skill.category, experience_level: skill.experience_level, user_id: member.id, user_name: member.full_name, avatar_url: member.avatar_url }, ...current]);
  };
  const clearFilters = () => {
    setQuery('');
    setCategory('ALL');
    setLevel('ALL');
    setAvailability('ALL');
    setRadius(100);
    setSortBy('RELEVANCE');
  };

  const profileList = collection === 'SAVED' ? savedProfiles : filteredMembers;
  const openProposal = (member: DiscoveryMember) => setSelectedPartner(member);

  return (
    <AppPageShell
      eyebrow="People discovery"
      title="Find your next skill exchange"
      description="Search peers by what they teach, their experience and when they’re available. Save profiles and skills to come back to later."
      icon={<Compass className="h-3.5 w-3.5" />}
      search={{ value: query, onChange: setQuery, placeholder: 'Search people or skills…' }}
      actions={<Link to="/discover/map"><Button size="sm" variant="outline" icon={<MapPin className="h-3.5 w-3.5" />}>Map view</Button></Link>}
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="border border-[#e1e4e8] bg-white p-4"><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">People found</p><p className="mt-1 text-xl font-extrabold text-[#17233b]">{loading ? '—' : filteredMembers.length}</p></div>
        <div className="border border-[#e1e4e8] bg-white p-4"><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Saved profiles</p><p className="mt-1 text-xl font-extrabold text-[#17233b]">{savedProfiles.length}</p></div>
        <div className="border border-[#e1e4e8] bg-white p-4"><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Bookmarked skills</p><p className="mt-1 text-xl font-extrabold text-[#17233b]">{bookmarkedSkills.length}</p></div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border border-[#e1e4e8] bg-white p-2">
        <div className="flex flex-wrap gap-1">
          {([
            ['DISCOVER', 'Discover', filteredMembers.length],
            ['SAVED', 'Saved profiles', savedProfiles.length],
            ['BOOKMARKS', 'Bookmarked skills', bookmarkedSkills.length],
          ] as [Collection, string, number][]).map(([id, label, count]) => (
            <button type="button" key={id} onClick={() => setCollection(id)} aria-pressed={collection === id} className={`inline-flex items-center gap-2 px-3 py-2 text-xs font-bold transition ${collection === id ? 'bg-[#17233b] text-white' : 'text-slate-500 hover:bg-[#f7f8f7] hover:text-[#17233b]'}`}>
              {label}<span className={`text-[10px] ${collection === id ? 'text-white/70' : 'text-slate-400'}`}>{count}</span>
            </button>
          ))}
        </div>
        <Link to="/matches" className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-[#b8171d] hover:underline"><Sparkles className="h-3.5 w-3.5" />Recommended matches</Link>
      </div>

      {collection === 'DISCOVER' && <section className="mt-4 border border-[#e1e4e8] bg-white p-4 sm:p-5" aria-label="Search filters">
        <div className="mb-4 flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-[#d31d24]" />
          <div><h2 className="text-xs font-bold text-[#17233b]">Refine your search</h2><p className="mt-0.5 text-[10px] text-slate-500">Filters apply to teaching skills and nearby member profiles.</p></div>
          <button type="button" onClick={clearFilters} className="ml-auto text-[10px] font-bold text-[#b8171d] hover:underline">Clear all</button>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <label><span className={labelClass}>Skill category</span><select value={category} onChange={event => setCategory(event.target.value)} className={selectClass}><option value="ALL">All categories</option>{categories.map(value => <option key={value} value={value}>{value}</option>)}</select></label>
          <label><span className={labelClass}>Proficiency</span><select value={level} onChange={event => setLevel(event.target.value)} className={selectClass}><option value="ALL">Any level</option><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option><option value="expert">Expert</option></select></label>
          <label><span className={labelClass}>Availability</span><select value={availability} onChange={event => setAvailability(event.target.value)} className={selectClass}><option value="ALL">Any time</option><option value="weekend">Weekends</option><option value="evening">Evenings</option><option value="weekday">Weekdays</option><option value="flexible">Flexible</option></select></label>
          <label><span className={labelClass}>Distance</span><select value={radius} onChange={event => setRadius(Number(event.target.value))} className={selectClass}><option value={10}>Within 10 km</option><option value={25}>Within 25 km</option><option value={50}>Within 50 km</option><option value={100}>Within 100 km</option></select></label>
          <label><span className={labelClass}>Sort results</span><select value={sortBy} onChange={event => setSortBy(event.target.value as SortOption)} className={selectClass}><option value="RELEVANCE">Best match</option><option value="DISTANCE">Nearest first</option><option value="TRUST">Highest trust</option><option value="SKILLS">Most skills</option></select></label>
        </div>
      </section>}

      <div className="mt-4 flex items-center justify-between gap-3">
        <div><p className="text-xs font-bold text-[#17233b]">{collection === 'DISCOVER' ? 'People near you' : collection === 'SAVED' ? 'Your saved profiles' : 'Your bookmarked skills'}</p><p className="mt-0.5 text-[10px] text-slate-500">{collection === 'DISCOVER' ? `${filteredMembers.length} ${filteredMembers.length === 1 ? 'person' : 'people'} match your search` : collection === 'SAVED' ? 'Profiles are saved on this device for quick access.' : 'Keep track of skills you want to learn from the community.'}</p></div>
        {collection === 'DISCOVER' && <span className="hidden items-center gap-1 text-[10px] font-semibold text-slate-400 sm:inline-flex"><Users className="h-3.5 w-3.5" />Community</span>}
      </div>

      <div className="mt-3 space-y-3">
        {collection === 'DISCOVER' && loading ? <div className="border border-[#e1e4e8] bg-white py-16 text-center text-sm text-slate-400">Finding peers and their skills…</div>
          : collection === 'DISCOVER' && loadError ? <div role="alert" className="border border-[#e1e4e8] bg-white px-5 py-14 text-center"><h2 className="text-sm font-bold text-[#17233b]">We couldn’t load people right now</h2><p className="mt-1 text-xs text-slate-500">{loadError}</p><Button size="sm" className="mt-4" onClick={() => { setLoading(true); void loadMembers(); }} icon={<RefreshCw className="h-3.5 w-3.5" />}>Try again</Button></div>
            : collection === 'BOOKMARKS' ? bookmarkedSkills.length === 0 ? <div className="border border-[#e1e4e8] bg-white px-5 py-14 text-center"><Bookmark className="mx-auto h-8 w-8 text-slate-300" /><h2 className="mt-3 text-sm font-bold text-[#17233b]">No bookmarked skills yet</h2><p className="mt-1 text-xs text-slate-500">Bookmark a skill from a discovery result and it’ll be waiting here.</p><button type="button" onClick={() => setCollection('DISCOVER')} className="mt-4 text-xs font-bold text-[#b8171d] hover:underline">Explore people</button></div>
              : bookmarkedSkills.map(skill => <article key={skill.key} className="flex flex-col gap-3 border border-[#e1e4e8] bg-white p-4 sm:flex-row sm:items-center"><img src={skill.avatar_url || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&auto=format&fit=crop&q=80'} alt="" className="h-10 w-10 rounded-full border border-[#dfe3e8] object-cover" /><div className="min-w-0 flex-1"><p className="text-sm font-bold text-[#17233b]">{skill.skill_name}</p><p className="mt-0.5 text-[10px] text-slate-500">{skill.category || 'Other'} · {skill.experience_level || 'Level not specified'} · taught by {skill.user_name}</p></div><Link to={`/profile/${skill.user_id}`} className="text-xs font-bold text-[#b8171d] hover:underline">View profile</Link><button type="button" onClick={() => setBookmarkedSkills(current => current.filter(saved => saved.key !== skill.key))} className="border border-[#e1e4e8] px-3 py-2 text-xs font-bold text-slate-500 hover:border-[#d31d24] hover:text-[#b8171d]">Remove</button></article>)
              : profileList.length === 0 ? <div className="border border-[#e1e4e8] bg-white px-5 py-14 text-center"><Users className="mx-auto h-8 w-8 text-slate-300" /><h2 className="mt-3 text-sm font-bold text-[#17233b]">{collection === 'SAVED' ? 'No saved profiles yet' : 'No people match those filters'}</h2><p className="mx-auto mt-1 max-w-md text-xs leading-5 text-slate-500">{collection === 'SAVED' ? 'Save a promising profile from Discover to keep it close.' : 'Try a broader category, level, availability or distance.'}</p>{collection === 'SAVED' ? <button type="button" onClick={() => setCollection('DISCOVER')} className="mt-4 text-xs font-bold text-[#b8171d] hover:underline">Discover people</button> : <button type="button" onClick={clearFilters} className="mt-4 text-xs font-bold text-[#b8171d] hover:underline">Clear filters</button>}</div>
                : profileList.map(member => <DiscoveryCard key={member.id} member={member} isSaved={savedIds.has(Number(member.id))} bookmarkedKeys={bookmarkedKeys} onSave={toggleSavedProfile} onBookmark={toggleBookmarkedSkill} onPropose={openProposal} />)}
      </div>

      {selectedPartner && <ProposeExchangeModal isOpen onClose={() => setSelectedPartner(null)} partner={selectedPartner} defaultPartnerSkill={selectedPartner.skills_offered[0] || ''} defaultMySkill={currentUser?.skills?.find(skill => skill.skill_type === 'OFFERED')?.skill_name || ''} onSuccess={() => { setSelectedPartner(null); navigate('/exchanges'); }} />}
    </AppPageShell>
  );
};
