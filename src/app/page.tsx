import { HeroSection } from '@/components/home/HeroSection';
import { EventsStrip } from '@/components/home/EventsStrip';
import { HomeTourChapters } from '@/components/home/HomeTourChapters';
import {
  getPublicEvents,
  getPublicFaculty,
  getPublicNotices,
  getPublicToppers,
} from '@/lib/data/queries';

export const revalidate = 300;

export default async function HomePage() {
  const [{ events }, { notices }, toppers, faculty] = await Promise.all([
    getPublicEvents(),
    getPublicNotices(),
    getPublicToppers(),
    getPublicFaculty(),
  ]);

  return (
    <>
      <HeroSection />
      <EventsStrip events={events} />
      <HomeTourChapters
        toppers={toppers}
        faculty={faculty}
        latestNotices={notices}
      />
    </>
  );
}
