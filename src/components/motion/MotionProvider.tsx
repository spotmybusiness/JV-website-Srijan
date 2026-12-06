'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useSyncExternalStore,
} from 'react';
import { usePathname } from 'next/navigation';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

interface MotionContextValue {
  getLenis: () => Lenis | null;
  reducedMotion: boolean;
}

const MotionContext = createContext<MotionContextValue>({
  getLenis: () => null,
  reducedMotion: false,
});

export function useLenisMotion() {
  return useContext(MotionContext);
}

function subscribeReducedMotion(onChange: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  mq.addEventListener('change', onChange);
  return () => mq.removeEventListener('change', onChange);
}

function getReducedMotionSnapshot(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function resolveHashTarget(href: string): HTMLElement | null {
  const hashIndex = href.indexOf('#');
  if (hashIndex === -1) return null;
  const id = href.slice(hashIndex + 1).trim();
  if (!id) return null;
  return document.getElementById(id);
}

export function MotionProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    () => false
  );
  const lenisRef = useRef<Lenis | null>(null);
  const prevPathnameRef = useRef<string | null>(null);
  const getLenis = useCallback(() => lenisRef.current, []);

  // 1. Initialize global Lenis on desktop fine-pointer devices + GSAP ticker sync + anchor links + dialog scroll lock
  useEffect(() => {
    if (typeof window === 'undefined' || reducedMotion) return;

    const isMobileOrCoarse = window.matchMedia('(max-width: 767px), (pointer: coarse)').matches;
    if (isMobileOrCoarse) {
      return;
    }

    const lenis = new Lenis({
      lerp: 0.08,
      smoothWheel: true,
      allowNestedScroll: true,
    });

    lenisRef.current = lenis;
    lenis.on('scroll', ScrollTrigger.update);

    const updateLenis = (time: number) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(updateLenis);
    gsap.ticker.lagSmoothing(0);

    // Smooth anchor links via Lenis (#section or /#section when already on homepage)
    const handleAnchorClick = (event: MouseEvent) => {
      const anchor = (event.target as HTMLElement | null)?.closest('a[href]');
      if (!(anchor instanceof HTMLAnchorElement)) return;
      const rawHref = anchor.getAttribute('href');
      if (!rawHref || !rawHref.includes('#')) return;

      const url = new URL(anchor.href, window.location.origin);
      if (url.origin !== window.location.origin) return;
      if (url.pathname !== window.location.pathname) return;

      const target = resolveHashTarget(url.hash);
      if (!target) return;

      event.preventDefault();
      lenis.scrollTo(target, { offset: -76, duration: 1.05 });
    };

    document.addEventListener('click', handleAnchorClick);

    // Pause Lenis cleanly while any accessible dialog/modal/drawer is open
    const syncDialogScrollLock = () => {
      const hasOpenDialog = Boolean(document.querySelector('[role="dialog"][aria-modal="true"]'));
      if (hasOpenDialog) {
        lenis.stop();
      } else {
        lenis.start();
      }
    };

    const modalObserver = new MutationObserver(syncDialogScrollLock);
    modalObserver.observe(document.body, { childList: true, subtree: true });

    return () => {
      modalObserver.disconnect();
      document.removeEventListener('click', handleAnchorClick);
      gsap.ticker.remove(updateLenis);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [reducedMotion]);

  // 2. Route change scroll reset / hash scroll + context-aware GSAP ScrollTrigger choreography
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const lenis = lenisRef.current;
    const isRouteTransition = prevPathnameRef.current !== null && prevPathnameRef.current !== pathname;
    prevPathnameRef.current = pathname;

    if (lenis && isRouteTransition) {
      if (window.location.hash) {
        const target = resolveHashTarget(window.location.hash);
        if (target) {
          requestAnimationFrame(() => {
            lenis.scrollTo(target, { offset: -76, duration: 0.9 });
          });
        }
      } else {
        lenis.scrollTo(0, { immediate: true });
      }
    }

    if (pathname.startsWith('/staff-portal')) {
      return;
    }

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    const mainRoot = document.getElementById('main-content');
    if (!mainRoot) return;

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();

      // A. Subpage Header Banners (runs on load for inner routes marked or structured as dark header banners)
      const pageHeaders = gsap.utils.toArray<HTMLElement>(
        '[data-motion="page-hero"], #main-content > div > section:first-child'
      );
      pageHeaders.forEach((banner) => {
        if (banner.dataset.motionSkip === 'true') return;
        const heroItems = banner.querySelectorAll('p, h1, a, span');
        if (heroItems.length > 0 && banner.className.includes('bg-[#12284B]')) {
          gsap.fromTo(
            banner.querySelectorAll('h1, h1 + p, h1 ~ div'),
            { y: 20, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.65,
              stagger: 0.08,
              ease: 'power3.out',
              clearProps: 'transform,opacity',
            }
          );
        }
      });

      // B. Headings & Editorial Copy (split-like masked fade/lift on viewport entry, once: true)
      const headings = gsap.utils.toArray<HTMLElement>(
        '#main-content [data-motion="heading"], #main-content section h2'
      );
      headings.forEach((heading) => {
        if (
          heading.closest('[data-motion-manual="true"]') ||
          heading.closest('[role="dialog"]') ||
          heading.dataset.motionDone === 'true'
        ) {
          return;
        }
        heading.dataset.motionDone = 'true';
        gsap.from(heading, {
          y: 22,
          opacity: 0,
          duration: 0.72,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: heading,
            start: 'top 90%',
            once: true,
          },
        });
      });

      // C. Media Containers & Image Frames (clip-path inset wipe + subtle desktop parallax)
      const mediaFrames = gsap.utils.toArray<HTMLElement>('#main-content [data-motion="media"]');
      mediaFrames.forEach((frame) => {
        if (frame.closest('[role="dialog"]')) return;
        gsap.fromTo(
          frame,
          { clipPath: 'inset(8% 0% 8% 0% round 16px)', opacity: 0.6 },
          {
            clipPath: 'inset(0% 0% 0% 0% round 16px)',
            opacity: 1,
            duration: 0.85,
            ease: 'power3.out',
            clearProps: 'clipPath,opacity',
            scrollTrigger: {
              trigger: frame,
              start: 'top 88%',
              once: true,
            },
          }
        );
      });

      mm.add('(min-width: 768px)', () => {
        const parallaxTargets = gsap.utils.toArray<HTMLElement>(
          '#main-content [data-motion="parallax-media"]'
        );
        parallaxTargets.forEach((target) => {
          gsap.fromTo(
            target,
            { yPercent: -5 },
            {
              yPercent: 5,
              ease: 'none',
              scrollTrigger: {
                trigger: target,
                start: 'top bottom',
                end: 'bottom top',
                scrub: true,
              },
            }
          );
        });
      });

      // D. Cards, Grids & Lists (ScrollTrigger.batch staggered reveal)
      const gridItems = gsap.utils.toArray<HTMLElement>(
        '#main-content [data-motion="card"], #main-content .grid > article, #main-content .grid > a[class*="rounded-2xl"], #main-content .space-y-4 > div[class*="rounded-2xl"], #main-content .space-y-4 > article'
      );
      const cleanBatchTargets = gridItems.filter(
        (el) => !el.closest('[data-motion-skip-batch="true"]') && !el.closest('[role="dialog"]')
      );

      if (cleanBatchTargets.length > 0) {
        ScrollTrigger.batch(cleanBatchTargets, {
          start: 'top 92%',
          once: true,
          onEnter: (batch) => {
            gsap.fromTo(
              batch,
              { y: 26, opacity: 0 },
              {
                y: 0,
                opacity: 1,
                duration: 0.62,
                stagger: 0.06,
                ease: 'power3.out',
                overwrite: 'auto',
                clearProps: 'transform,opacity',
              }
            );
          },
        });
      }

      // E. Numeric Counters ([data-count-to])
      const counters = gsap.utils.toArray<HTMLElement>('#main-content [data-count-to]');
      counters.forEach((el) => {
        const targetVal = Number(el.dataset.countTo);
        if (!Number.isFinite(targetVal)) return;
        const startVal = Number(el.dataset.countFrom ?? 0);
        const prefix = el.dataset.countPrefix ?? '';
        const suffix = el.dataset.countSuffix ?? '';
        const state = { val: startVal };

        gsap.to(state, {
          val: targetVal,
          duration: 1.2,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: el,
            start: 'top 90%',
            once: true,
          },
          onUpdate: () => {
            el.textContent = `${prefix}${Math.round(state.val)}${suffix}`;
          },
        });
      });

      // F. Subtle Magnetic Hover Pull on interactive controls (fine-pointer devices only)
      mm.add('(hover: hover) and (pointer: fine)', () => {
        const magneticNodes = gsap.utils.toArray<HTMLElement>('[data-motion="magnetic"]');
        const cleanups: (() => void)[] = [];

        magneticNodes.forEach((node) => {
          const xTo = gsap.quickTo(node, 'x', { duration: 0.3, ease: 'power3.out' });
          const yTo = gsap.quickTo(node, 'y', { duration: 0.3, ease: 'power3.out' });
          let cachedRect: DOMRect | null = null;

          const onEnter = () => {
            cachedRect = node.getBoundingClientRect();
          };

          const onMove = (e: MouseEvent) => {
            const rect = cachedRect ?? (cachedRect = node.getBoundingClientRect());
            const relX = (e.clientX - rect.left - rect.width / 2) / Math.max(rect.width, 1);
            const relY = (e.clientY - rect.top - rect.height / 2) / Math.max(rect.height, 1);
            xTo(relX * 8);
            yTo(relY * 6);
          };

          const onLeave = () => {
            cachedRect = null;
            gsap.to(node, {
              x: 0,
              y: 0,
              duration: 0.45,
              ease: 'elastic.out(1, 0.5)',
              overwrite: 'auto',
            });
          };

          node.addEventListener('mouseenter', onEnter);
          node.addEventListener('mousemove', onMove);
          node.addEventListener('mouseleave', onLeave);
          cleanups.push(() => {
            node.removeEventListener('mouseenter', onEnter);
            node.removeEventListener('mousemove', onMove);
            node.removeEventListener('mouseleave', onLeave);
          });
        });

        return () => {
          cleanups.forEach((fn) => fn());
        };
      });
    }, mainRoot);

    const refreshId = window.setTimeout(() => {
      ScrollTrigger.refresh();
    }, 120);

    return () => {
      window.clearTimeout(refreshId);
      ctx.revert();
    };
  }, [pathname, reducedMotion]);

  return (
    <MotionContext.Provider value={{ getLenis, reducedMotion }}>
      {children}
    </MotionContext.Provider>
  );
}
