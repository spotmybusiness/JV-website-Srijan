export type GalleryCategory =
  | 'all'
  | 'classrooms'
  | 'murals'
  | 'auditorium'
  | 'campus_events';

export type GallerySectionId = Exclude<GalleryCategory, 'all'>;

export interface GalleryPhotoItem {
  id?: string;
  src: string;
  title: string;
  titleBn?: string | null;
  description?: string | null;
  category: GallerySectionId;
  categoryLabel: string;
  objectPosition?: string;
}

export const GALLERY_CATEGORY_OPTIONS: {
  id: GallerySectionId;
  tabLabel: string;
  categoryLabel: string;
}[] = [
  {
    id: 'classrooms',
    tabLabel: 'Storytelling Classrooms',
    categoryLabel: 'Storytelling Classroom',
  },
  {
    id: 'murals',
    tabLabel: 'Wall Murals & Folk Art',
    categoryLabel: 'Wall Murals & Folk Art',
  },
  {
    id: 'auditorium',
    tabLabel: 'Room 308 Auditorium',
    categoryLabel: 'Room 308 Auditorium',
  },
  {
    id: 'campus_events',
    tabLabel: 'Campus & Events',
    categoryLabel: 'Campus & Events',
  },
];

export function getGalleryCategoryLabel(category: GallerySectionId): string {
  return (
    GALLERY_CATEGORY_OPTIONS.find((item) => item.id === category)?.categoryLabel ??
    'Campus & Events'
  );
}
