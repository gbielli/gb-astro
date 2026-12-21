import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

gsap.registerPlugin(ScrollTrigger, SplitText);

const EASE = 'expo.out';
const clamp01 = (t: number) => Math.max(0, Math.min(1, t));

type MorphTarget = HTMLElement & { setMorph?: (p: number) => void };

function initHero() {
  // Révélation masquée des mots du titre
  const heroWords = gsap.utils.toArray<HTMLElement>('[data-hero-word]');
  gsap.set(heroWords, { yPercent: 105 });
  gsap
    .timeline({ defaults: { ease: EASE } })
    .to(heroWords, { yPercent: 0, duration: 1.4, stagger: 0.12 }, 0.15)
    .from('[data-hero-fade]', { opacity: 0, y: 16, duration: 1.1, stagger: 0.1 }, 0.7)
    .from('[data-portrait-bubble]', { scale: 0.6, opacity: 0, rotate: -14, duration: 0.9, ease: 'back.out(2)' }, 1.4);


  // Scroll : le titre s'efface, le portrait devient un graphique, la légende apparaît
  const portrait = document.querySelector<MorphTarget>('[data-portrait]');
  // Si on scrolle avant la fin de l'intro, le tween d'entrée réafficherait ces éléments
  // par-dessus le graphique : on les masque franchement dès que le scroll a commencé.
  const introOnly = gsap.utils.toArray<HTMLElement>('[data-portrait-bubble], [data-hero-fade]');
  const stage = document.querySelector<HTMLElement>('[data-hero-stage]');
  // Part du scroll de la section consacrée à l'animation (section de 300svh = 200svh de scroll).
  // Les repères ci-dessous sont exprimés sur l'ancienne section de 260svh puis ramenés à S :
  // le reste du scroll laisse le graphique terminé (et ses étiquettes) à l'écran plus longtemps.
  const S = 0.8;
  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: '[data-hero]',
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.6,
      onUpdate: (self) => {
        portrait?.setMorph?.(clamp01((self.progress - 0.12 * S) / (0.55 * S)));
        // Effacement du badge, de la ligne du bas et de la bulle, calculé directement depuis le scroll
        stage?.style.setProperty('--hero-scroll-fade', String(1 - clamp01((self.progress - 0.02 * S) / (0.12 * S))));
        const hidden = self.progress > 0.12 * S;
        introOnly.forEach((el) => (el.style.visibility = hidden ? 'hidden' : ''));
      },
    },
  });
  // L'intro anime l'opacité du badge, de la ligne du bas et de la bulle ; le scroll les efface
  // via une autre propriété (--hero-scroll-fade -> filter: opacity(), voir onUpdate et home-v2.css).
  // Les deux se combinent au lieu de s'écraser, même si la page se recharge déjà scrollée.
  tl.fromTo('[data-hero-title]', { opacity: 1, filter: 'blur(0px)' }, { opacity: 0, filter: 'blur(8px)', duration: 0.25 * S, immediateRender: false }, 0.02 * S)
    .to('[data-morph-caption]', { opacity: 1, y: 0, duration: 0.2 * S }, 0.6 * S)
    .fromTo('[data-morph-caption]', { y: 30 }, { y: 0, duration: 0.2 * S }, 0.6 * S)
    // La timeline doit durer 1 (elle suit toute la section) : pause jusqu'à la fin
    .to({}, { duration: 1 - 0.8 * S }, 0.8 * S);
}

function initPillStatement() {
  const section = document.querySelector<HTMLElement>('[data-pill-section]');
  if (!section) return;
  const words = gsap.utils.toArray<HTMLElement>('[data-pill-word]', section);
  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: { trigger: section, start: 'top top', end: 'bottom bottom', scrub: 0.5 },
  });
  words.forEach((w, i) => {
    const at = (i / words.length) * 0.8;
    if (w.hasAttribute('data-pill')) {
      const color = w.style.getPropertyValue('--pill');
      const ink = w.style.getPropertyValue('--pill-ink');
      tl.to(w, { backgroundColor: color, borderColor: color, color: ink, '--pill-tex': 1, duration: 0.06 }, at);
    } else {
      tl.to(w, { color: '#f1f1f1', duration: 0.05 }, at);
    }
  });
  // Petite pause en fin de section : la phrase reste entièrement allumée avant de partir
  tl.to({}, { duration: 0.12 });
}

function initMethod() {
  const section = document.querySelector<HTMLElement>('[data-method]');
  if (!section) return;
  const STEPS = 5;
  const st = ScrollTrigger.create({
    trigger: section,
    start: 'top top',
    end: 'bottom bottom',
    // Créé avant le pin du Journal (au-dessus) : sans ça, ses positions ignorent
    // l'espace ajouté par ce pin et la démo démarre à l'étape 2.
    refreshPriority: -1,
    onUpdate: (self) => {
      const step = String(Math.min(STEPS - 1, Math.floor(self.progress * STEPS)));
      if (section.dataset.step !== step) section.dataset.step = step;
    },
  });

  // Clic sur une étape : on scrolle jusqu'au milieu de son segment
  section.querySelectorAll<HTMLElement>('[data-step-btn]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const i = Number(btn.dataset.stepBtn);
      window.scrollTo({ top: st.start + ((st.end - st.start) * (i + 0.5)) / STEPS, behavior: 'smooth' });
    });
  });
}

function initReveals() {
  // Titres : mots révélés au scroll (scrub), contraste 300/500 conservé
  gsap.utils.toArray<HTMLElement>('[data-reveal-words]').forEach((el) => {
    const split = SplitText.create(el, { type: 'words', wordsClass: 'inline-block' });
    gsap.from(split.words, {
      opacity: 0.08,
      y: '0.2em',
      stagger: 0.08,
      ease: 'none',
      scrollTrigger: { trigger: el, start: 'top 92%', end: 'top 55%', scrub: true },
    });
  });

  gsap.utils.toArray<HTMLElement>('[data-reveal-fade]').forEach((el) => {
    gsap.from(el, {
      opacity: 0,
      y: 24,
      duration: 1.1,
      ease: EASE,
      scrollTrigger: { trigger: el, start: 'top 88%', once: true },
    });
  });

  gsap.utils.toArray<HTMLElement>('[data-stagger]').forEach((list) => {
    gsap.from(list.querySelectorAll('[data-stagger-item]'), {
      opacity: 0,
      y: 32,
      duration: 1.1,
      stagger: 0.09,
      ease: EASE,
      scrollTrigger: { trigger: list, start: 'top 85%', once: true },
    });
  });
}

// Le header passe en encre au-dessus des sections claires (utile même sans animation)
function initHeaderTheme() {
  const header = document.querySelector<HTMLElement>('.hv2-header');
  if (!header) return;
  // Ligne de bascule : à peu près au milieu du header
  const line = () => header.offsetHeight / 2;
  document.querySelectorAll<HTMLElement>('.hv2-light').forEach((section) =>
    ScrollTrigger.create({
      trigger: section,
      start: () => `top ${line()}px`,
      end: () => `bottom ${line()}px`,
      toggleClass: { targets: header, className: 'is-light' },
    }),
  );
  // Dès qu'on a scrollé : header compact + bandeau flouté derrière (voir .hv2-header::before)
  const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 40);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}

// Bande d'outils : rangées en boucle, sens alterné. Le scroll accélère la bande et impose
// son sens (on remonte = la bande recule), puis la vitesse revient doucement à la normale.
// Le survol ralentit fortement, pour pouvoir lire le nom d'un outil.
function initTools() {
  const section = document.querySelector<HTMLElement>('[data-tools]');
  if (!section) return;
  const rows = gsap.utils.toArray<HTMLElement>('[data-tools-row]', section);
  const loops = rows.map((row, i) => {
    const forward = i % 2 === 0;
    return gsap.fromTo(
      row,
      { xPercent: forward ? 0 : -50 },
      { xPercent: forward ? -50 : 0, duration: 70 + i * 12, ease: 'none', repeat: -1 },
    );
  });

  const state = { speed: 1, hover: 1 };
  const apply = () => loops.forEach((l) => l.timeScale(state.speed * state.hover));
  let decay: gsap.core.Timeline | undefined;

  ScrollTrigger.create({
    trigger: section,
    start: 'top bottom',
    end: 'bottom top',
    onUpdate: (self) => {
      const boost = 1 + Math.min(4, Math.abs(self.getVelocity()) / 450);
      // Montée en vitesse progressive (pas de saut), puis retour lent à la vitesse normale
      decay?.kill();
      decay = gsap
        .timeline({ onUpdate: apply })
        .to(state, { speed: boost * self.direction, duration: 0.35, ease: 'power2.out' })
        .to(state, { speed: self.direction, duration: 1.8, ease: 'power3.out' });
    },
  });

  const viewport = section.querySelector<HTMLElement>('.hv2-tools__viewport');
  viewport?.addEventListener('pointerenter', () => gsap.to(state, { hover: 0.15, duration: 0.5, onUpdate: apply }));
  viewport?.addEventListener('pointerleave', () => gsap.to(state, { hover: 1, duration: 0.6, onUpdate: apply }));
}

// Journal (desktop) : la section s'épingle et le scroll vertical fait défiler les cartes
// à l'horizontale, jusqu'à la carte « Tous les articles ». Sur mobile, la piste reste
// un carrousel qu'on fait glisser au doigt.
function initJournal() {
  const section = document.querySelector<HTMLElement>('[data-journal]');
  const track = section?.querySelector<HTMLElement>('[data-journal-track]');
  if (!section || !track) return;

  section.classList.add('is-scroll-driven');
  track.scrollLeft = 0;

  // Distance à parcourir : jusqu'à ce que la dernière carte touche la marge de droite
  const distance = () => {
    const last = track.lastElementChild as HTMLElement | null;
    if (!last) return 0;
    const pad = parseFloat(getComputedStyle(track).paddingRight) || 0;
    return Math.max(0, last.offsetLeft + last.offsetWidth + pad - track.clientWidth);
  };

  const tween = gsap.to(track, {
    x: () => -distance(),
    ease: 'none',
    scrollTrigger: {
      trigger: section,
      // Section plus haute que l'écran : on l'épingle quand son bas arrive en bas,
      // pour que les cartes restent entièrement visibles pendant le défilement.
      start: () => (section.offsetHeight > window.innerHeight ? 'bottom bottom' : 'top top'),
      end: () => `+=${distance()}`,
      pin: true,
      scrub: 0.6,
      invalidateOnRefresh: true,
    },
  });

  return () => {
    tween.scrollTrigger?.kill();
    tween.kill();
    gsap.set(track, { clearProps: 'transform' });
    section.classList.remove('is-scroll-driven');
  };
}

// Scroll amorti (Lenis) : le scroll reste natif (les sections sticky marchent), Lenis lisse
// juste le mouvement. Il tourne sur le ticker de GSAP pour rester synchro avec ScrollTrigger.
function initSmoothScroll() {
  const lenis = new Lenis({
    lerp: 0.055, // inertie : plus bas = plus doux
    wheelMultiplier: 0.7, // distance parcourue par cran de molette
    anchors: { offset: 0 }, // liens #contact, #methode… défilent en douceur
  });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
  // Pop-up de contact ouverte : la page ne défile plus (voir ContactModal.astro)
  window.addEventListener('hv2:scroll-lock', (e) => ((e as CustomEvent<boolean>).detail ? lenis.stop() : lenis.start()));
}

function initHomeV2() {
  const mm = gsap.matchMedia();

  // Étapes de la démo et couleur du header : utiles même sans animation
  initMethod();
  initHeaderTheme();

  mm.add('(prefers-reduced-motion: no-preference)', () => {
    initSmoothScroll();
    initHero();
    initPillStatement();
    initReveals();
    initTools();
  });

  mm.add('(min-width: 900px) and (prefers-reduced-motion: no-preference)', () => initJournal());

  mm.add('(prefers-reduced-motion: reduce)', () => {
    document.querySelector<MorphTarget>('[data-portrait]')?.setMorph?.(0);
    gsap.set('[data-pill-word]', { color: '#f1f1f1' });
  });

  // Les <details> changent la hauteur de page : on recalcule les triggers
  document.querySelectorAll('details').forEach((d) =>
    d.addEventListener('toggle', () => setTimeout(() => ScrollTrigger.refresh(), 520)),
  );
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initHomeV2, { once: true });
} else {
  initHomeV2();
}
