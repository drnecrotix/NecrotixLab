'use client';

import React, { type PointerEvent, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence, useReducedMotion, useMotionTemplate, useSpring } from "framer-motion";
import styles from "./HeroVisual.module.css";
import { Github, Linkedin, Instagram, Bot, Zap, ExternalLink, MessageSquare, X, ChevronDown, AtSign, Facebook, Headphones, Music2, Send, Twitch, Twitter, Youtube, Gamepad2, Cloud } from 'lucide-react';
import gsap from "gsap";
import { Spotlight } from "@/components/ui/spotlight-new";
import { defaultHomepageContent, type HomepageContent } from '@/lib/homepage-content';
import { defaultPublicIdentity, type PublicIdentity } from '@/lib/public-identity';
import { profileLinkKey } from '@/lib/profile-social-links';

const networkIcons = [
  { domains: ['threads.net', 'threads.com'], icon: AtSign },
  { domains: ['facebook.com', 'fb.com'], icon: Facebook },
  { domains: ['youtube.com', 'youtu.be'], icon: Youtube },
  { domains: ['tiktok.com'], icon: Music2 },
  { domains: ['x.com', 'twitter.com'], icon: Twitter },
  { domains: ['twitch.tv', 'kick.com'], icon: Twitch },
  { domains: ['discord.com', 'discord.gg'], icon: Gamepad2 },
  { domains: ['t.me', 'telegram.org'], icon: Send },
  { domains: ['spotify.com'], icon: Headphones },
  { domains: ['bsky.app'], icon: Cloud },
  { domains: ['github.com'], icon: Github },
  { domains: ['linkedin.com'], icon: Linkedin },
  { domains: ['instagram.com'], icon: Instagram },
];

function socialIcon(href: string) {
  try {
    const { hostname } = new URL(href);
    return networkIcons.find(({ domains }) => domains.some(domain => hostname === domain || hostname.endsWith('.' + domain)))?.icon;
  } catch { return undefined; }
}

function socialMonogram(label: string) {
  const tokens = label.match(/[\p{L}\p{N}]+/gu) ?? [];
  if (!tokens.length) return '↗';
  return tokens.length === 1 ? Array.from(tokens[0]).slice(0, 2).join('').toLocaleUpperCase()
    : tokens.slice(0, 2).map(token => Array.from(token)[0]).join('').toLocaleUpperCase();
}

export function HeroVisual({
  isExiting = true,
  content = defaultHomepageContent,
  identity = defaultPublicIdentity,
  locale = "en",
  scrollHref,
  canShowWorkspace = true,
}: {
  isExiting?: boolean;
  content?: HomepageContent;
  identity?: PublicIdentity;
  locale?: string;
  scrollHref?: string;
  canShowWorkspace?: boolean;
}) {
  const reducedMotion = useReducedMotion();
  const lightX = useSpring(0, { stiffness: 170, damping: 27 });
  const lightY = useSpring(0, { stiffness: 170, damping: 27 });
  const lightAmount = useSpring(0, { stiffness: 150, damping: 24 });
  const lightBackground = useMotionTemplate`radial-gradient(ellipse 290px 220px at ${lightX}px ${lightY}px, var(--interactive-spotlight), transparent 100%)`;
  const lightTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (lightTimer.current) clearTimeout(lightTimer.current); }, []);
  const lightAt = (event: PointerEvent<HTMLElement>, tap = false) => {
    if (reducedMotion || (!tap && event.pointerType !== 'mouse')) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    if (tap && event.pointerType !== 'mouse') {
      lightX.jump(x);
      lightY.jump(y);
      lightAmount.set(1);
      if (lightTimer.current) clearTimeout(lightTimer.current);
      lightTimer.current = setTimeout(() => lightAmount.set(0), 440);
    } else {
      lightX.set(x);
      lightY.set(y);
      lightAmount.set(1);
    }
  };
  const profileImage = content.profileImage || identity.avatar || '/dr-necrotix-mark.svg';
  useEffect(() => {
    if (!content.showCapabilities) return;
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (connection?.saveData) return;
    const warmPortrait = () => {
      const portrait = new window.Image();
      portrait.decoding = 'async';
      portrait.fetchPriority = 'low';
      portrait.src = profileImage;
    };
    if (typeof window.requestIdleCallback === 'function') {
      const idle = window.requestIdleCallback(warmPortrait, { timeout: 2400 });
      return () => window.cancelIdleCallback(idle);
    }
    const timer = window.setTimeout(warmPortrait, 1200);
    return () => window.clearTimeout(timer);
  }, [content.showCapabilities, profileImage]);
  const [showProfile, setShowProfile] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const drawer = useRef<HTMLDialogElement>(null);
  const drawerTrigger = useRef<HTMLButtonElement>(null);
  const drawerClose = useRef<HTMLButtonElement>(null);
  const drawerTouch = useRef<{ id: number; x: number; y: number } | null>(null);
  const desktopProfile = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!showProfile) return;
    const dismiss = (event: globalThis.PointerEvent) => {
      if (event.target instanceof Node && !desktopProfile.current?.contains(event.target)) setShowProfile(false);
    };
    const onEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') setShowProfile(false); };
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('keydown', onEscape);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('keydown', onEscape);
    };
  }, [showProfile]);
  useEffect(() => {
    if (!drawerOpen) return;
    const desktop = window.matchMedia('(min-width: 1024px)');
    const onDesktop = () => { if (desktop.matches) drawer.current?.close(); };
    desktop.addEventListener('change', onDesktop);
    drawerClose.current?.focus({ preventScroll: true });
    const original = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { desktop.removeEventListener('change', onDesktop); document.body.style.overflow = original; };
  }, [drawerOpen]);
  const openDrawer = () => {
    const panel = drawer.current;
    if (!panel || panel.open) return;
    panel.showModal();
    setDrawerOpen(true);

  };
  const bg = locale === "bg";
  const workspace = canShowWorkspace && /^(?:\/(?![\/\\])|https:\/\/)/i.test(content.workspaceUrl) && !content.workspaceUrl.includes("\\") ? content.workspaceUrl : undefined;
  const socials = [
    { icon: Github, url: identity.githubUrl, label: 'GitHub' },
    { icon: Instagram, url: identity.instagramUrl, label: 'Instagram' },
    { icon: Linkedin, url: identity.linkedinUrl, label: 'LinkedIn' },
    ...(content.profileSocialLinks ?? []).map(link => ({ ...link, icon: socialIcon(link.url) })),
  ].filter(({ url }) => url && url !== '#').filter(({ url }, index, entries) =>
    entries.findIndex(entry => profileLinkKey(entry.url) === profileLinkKey(url)) === index);
  const profileCard = (mobile = false) => <div className={styles.profileCard} data-compact-profile>
    <div className={styles.profileHeading}>
      <div className={styles.profileAvatar}>
        {/* The CMS permits public HTTPS images outside the Next Image allow-list. */}
        <img key={profileImage} src={profileImage} alt="" width={64} height={64} draggable={false}
          loading="lazy" decoding="async"
          onLoad={async ({ currentTarget: image }) => {
            const source = image.src;
            try { await image.decode(); } catch { return; }
            if (image.isConnected && image.src === source) image.dataset.avatarReady = '';
          }}
          onError={({ currentTarget: image }) => {
            if (!image.src.endsWith('/dr-necrotix-mark.svg')) image.src = '/dr-necrotix-mark.svg';
          }} />
      </div>
      <div>
        <h2 id={mobile ? 'hero-profile-title' : undefined}>{identity.name}</h2>
        {content.profileTitle && <p>{content.profileTitle}</p>}
      </div>
      {mobile && <button type="button" ref={drawerClose} className={styles.profileClose}
        aria-label={bg ? 'Затвори профила' : 'Close profile'} onClick={() => drawer.current?.close()}><X size={18} aria-hidden="true" /></button>}
    </div>
    {content.profileDescription && <p className={styles.profileBio}>{content.profileDescription}</p>}
    {socials.length > 0 && <div className={styles.profileSocials}>
      {socials.map(({ icon: Icon, url, label }) => <a key={url} href={url} target="_blank" rel="noopener noreferrer" aria-label={label} title={label}>
        {Icon ? <Icon size={18} strokeWidth={1.7} aria-hidden="true" />
          : <span aria-hidden="true" className="font-mono text-xs font-bold">{socialMonogram(label)}</span>}
      </a>)}
    </div>}
  </div>;
  const [tooltip, setTooltip] = useState<{ show: boolean; text: string; x: number; y: number; icon: 'zap' | 'bot' | null }>({ show: false, text: '', x: 0, y: 0, icon: null });

  const githubRef = useRef(null);
  const linkedinRef = useRef(null);
  const instagramRef = useRef(null);
  const zapRef = useRef(null);
  const zapSmallRef = useRef(null);
  const botRef = useRef(null);

  useEffect(() => {
    if (!isExiting || reducedMotion) return;

    const ctx = gsap.context(() => {
      if (githubRef.current) gsap.fromTo(githubRef.current, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 1, ease: "power3.out", onComplete: () => {
        gsap.to(githubRef.current, { y: -10, duration: 2, repeat: -1, yoyo: true, ease: "sine.inOut", force3D: true });
      }});
      if (linkedinRef.current) gsap.fromTo(linkedinRef.current, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 1, delay: 0.1, ease: "power3.out", onComplete: () => {
        gsap.to(linkedinRef.current, { y: 10, duration: 2.5, repeat: -1, yoyo: true, ease: "sine.inOut", force3D: true });
      }});
      if (instagramRef.current) gsap.fromTo(instagramRef.current, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 1, delay: 0.2, ease: "power3.out", onComplete: () => {
        gsap.to(instagramRef.current, { x: 10, duration: 3, repeat: -1, yoyo: true, ease: "sine.inOut", force3D: true });
      }});
      const zaps = [zapRef.current, zapSmallRef.current].filter(Boolean);
      if (zaps.length) gsap.to(zaps, { scale: 1.2, duration: 0.6, repeat: -1, yoyo: true, ease: "power2.inOut", force3D: true });
      if (botRef.current) gsap.to(botRef.current, { rotation: 8, y: -10, duration: 1.8, repeat: -1, yoyo: true, ease: "sine.inOut", force3D: true });
    });

    return () => ctx.revert();
  }, [isExiting, reducedMotion]);

  return (
    <header id="home-hero" onPointerMove={event => lightAt(event)} onPointerDown={event => lightAt(event, true)}
      onPointerLeave={event => { if (event.pointerType === 'mouse') lightAmount.set(0); }} className={`${styles.restoredHero} relative flex w-full flex-col overflow-hidden bg-background text-foreground selection:bg-primary/20`}>
      <div className="absolute h-full w-full z-0 bg-[radial-gradient(circle,_#888_0.5px,_transparent_0.5px)] opacity-20 [background-size:24px_24px] dark:bg-[radial-gradient(circle,_#444_0.5px,_transparent_0.5px)]" />

      <div className="pointer-events-none absolute inset-0 z-[5] overflow-hidden">
        {!reducedMotion && <Spotlight duration={10} xOffset={120} translateY={-300}
          gradientFirst="radial-gradient(68.54% 68.72% at 55.02% 31.46%, hsla(0, 0%, 100%, .15) 0, hsla(0, 0%, 100%, .05) 50%, transparent 80%)"
          gradientSecond="radial-gradient(50% 50% at 50% 50%, hsla(0, 0%, 100%, .1) 0, hsla(0, 0%, 100%, .02) 80%, transparent 100%)"
          gradientThird="radial-gradient(50% 50% at 50% 50%, hsla(0, 0%, 100%, .08) 0, hsla(0, 0%, 100%, 0) 80%, transparent 100%)" />}
      </div>

      {!reducedMotion && <motion.div data-interactive-light aria-hidden="true" className={styles.interactiveLight}
        style={{ backgroundImage: lightBackground, opacity: lightAmount }} />}

      <div className={`${styles.slideBody} relative z-10 mx-auto flex w-full max-w-[105rem] flex-1 flex-col justify-center`} data-has-profile={content.showCapabilities || undefined}>
        <h1 className="sr-only">{content.lineOne} {content.lineTwoPrefix} {content.lineTwoSuffix} {content.lineThreePrefix}</h1>
        <div className="relative flex w-full flex-col justify-center gap-3 px-5 sm:px-6 md:gap-4 md:items-center">
          <AnimatePresence>
            {tooltip.show && (
              <motion.div initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }} transition={{ type: "spring", damping: 20, stiffness: 300 }} className="pointer-events-none fixed z-[100] flex items-center gap-2 rounded-full bg-zinc-900 px-4 py-2.5 font-bold text-white shadow-2xl dark:bg-white dark:text-black" style={{ left: tooltip.x, top: tooltip.y, x: "-50%", y: "-150%" }}>
                {tooltip.icon === 'zap' && <ExternalLink className="h-4 w-4" />}
                {tooltip.icon === 'bot' && <MessageSquare className="h-4 w-4" />}
                <span className="text-sm">{tooltip.text}</span>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="relative flex flex-col gap-5 md:flex-row md:items-center md:gap-8">
            <motion.p initial={reducedMotion ? false : { opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.8, delay: 0.2 }} className="max-w-[20rem] text-start text-[10px] font-medium uppercase leading-relaxed tracking-[0.2em] text-muted-foreground md:max-w-[220px] md:text-right md:text-xs">
              {content.intro}
            </motion.p>
            <div className="relative min-w-0">
              {identity.githubUrl && (
                <div ref={githubRef} className="absolute -top-3 right-0 z-20 text-primary/60 hover:text-primary md:-top-4 md:right-2">
                  <a href={identity.githubUrl} target="_blank" rel="noopener noreferrer" className="block" aria-label="GitHub"><Github size={32} /></a>
                </div>
              )}
              <motion.div data-hero-line initial={reducedMotion ? false : { opacity: 0, y: 30 }} animate={isExiting ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }} transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }} className="break-words px-0 text-[clamp(1.95rem,10.6vw,5.1rem)] font-black leading-[0.85] tracking-tighter will-change-transform md:px-4 md:text-[clamp(3rem,11vw,13rem)]">
                <span className="text-shiny">{content.lineOne}</span>
              </motion.div>
            </div>
          </div>

          <div className="relative flex items-center gap-8">
            <div className="relative min-w-0">
              {identity.linkedinUrl && (
                <div ref={linkedinRef} className="absolute -top-7 left-3 z-20 text-primary/60 hover:text-primary md:-top-8 md:left-4">
                  <a href={identity.linkedinUrl} target="_blank" rel="noopener noreferrer" className="block" aria-label="LinkedIn">
                    <Linkedin className="h-6 w-6 md:h-8 md:w-8" />
                  </a>
                </div>
              )}
              {identity.instagramUrl && (
                <div ref={instagramRef} className="absolute -bottom-9 right-3 z-20 text-primary/60 hover:text-primary md:-bottom-12 md:right-36">
                  <a href={identity.instagramUrl} target="_blank" rel="noopener noreferrer" className="block" aria-label="Instagram"><Instagram size={32} /></a>
                </div>
              )}
              <motion.div data-hero-line initial={reducedMotion ? false : { opacity: 0, y: 30 }} animate={isExiting ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }} transition={{ duration: 1.2, delay: 0.1, ease: [0.16, 1, 0.3, 1] }} className="flex min-w-0 flex-wrap items-center px-0 text-[clamp(1.95rem,10.6vw,5.1rem)] font-black leading-[0.85] tracking-tighter will-change-transform md:px-4 md:text-[clamp(3rem,11vw,13rem)]">
                <span className="text-shiny">{content.lineTwoPrefix}</span>
                {workspace && <>
                  <a ref={zapRef} href={workspace} data-hero-workspace aria-label={content.workspaceTooltip} className="group relative mx-[0.05em] hidden min-h-11 min-w-11 items-center justify-center lg:inline-flex" onMouseEnter={(e) => setTooltip({ show: true, text: content.workspaceTooltip, icon: 'zap', x: e.clientX, y: e.clientY })} onMouseMove={(e) => setTooltip(prev => ({ ...prev, x: e.clientX, y: e.clientY }))} onMouseLeave={() => setTooltip(prev => ({ ...prev, show: false }))}>
                    <Zap className="h-[0.8em] w-[0.8em] text-sky-400 transition-colors group-hover:text-sky-300" strokeWidth={1.5} />
                  </a>
                  <a ref={zapSmallRef} href={workspace} data-hero-workspace aria-label={content.workspaceTooltip} className="group relative mx-[0.02em] inline-flex min-h-11 min-w-11 items-center justify-center lg:hidden">
                    <Zap className="h-[0.8em] w-[0.8em] text-sky-400 transition-colors group-hover:text-sky-300" strokeWidth={2} />
                  </a>
                </>}
                <span className="min-w-0 text-shiny">{content.lineTwoSuffix}</span>
              </motion.div>
            </div>
          </div>

          <div className="relative flex flex-col gap-5 md:flex-row md:items-center md:gap-8">
            <motion.div data-hero-line initial={reducedMotion ? false : { opacity: 0, y: 30 }} animate={isExiting ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }} transition={{ duration: 1.2, delay: 0.2, ease: [0.16, 1, 0.3, 1] }} className="flex min-w-0 flex-wrap items-center px-0 text-[clamp(1.95rem,10.6vw,5.1rem)] font-black leading-[0.85] tracking-tighter will-change-transform md:px-4 md:text-[clamp(3rem,11vw,13rem)]">
              <span className="text-shiny">{content.lineThreePrefix}</span>
              <button type="button" ref={botRef} data-hero-assistant aria-label={content.assistantTooltip} className="group relative mx-[0.05em] inline-flex min-h-11 min-w-11 items-center justify-center" onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                window.dispatchEvent(new CustomEvent('portfolio:toggle-chatbot', { detail: { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 } }));
              }} onMouseEnter={(e) => setTooltip({ show: true, text: content.assistantTooltip, icon: 'bot', x: e.clientX, y: e.clientY })} onMouseMove={(e) => setTooltip(prev => ({ ...prev, x: e.clientX, y: e.clientY }))} onMouseLeave={() => setTooltip(prev => ({ ...prev, show: false }))}>
                <Bot className="h-[0.85em] w-[0.85em] fill-yellow-500/10 text-yellow-500 transition-colors group-hover:fill-yellow-400/20 group-hover:text-yellow-400" />
              </button>
              <span className="min-w-0 text-shiny">{content.lineThreeSuffix}</span>
            </motion.div>

            <motion.p initial={reducedMotion ? false : { opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.8, delay: 0.4 }} className="max-w-[20rem] pt-2 text-[10px] font-medium uppercase leading-relaxed tracking-widest text-muted-foreground md:max-w-[200px] md:pt-8 md:text-xs">
              {content.collaboration}
            </motion.p>
          </div>
        </div>
      </div>

      {scrollHref && <a href={scrollHref} className={styles.scrollCue} data-hero-scroll
        aria-label={bg ? "Превърти до съдържанието" : "Scroll to content"}>
        <ChevronDown aria-hidden="true" size={29} strokeWidth={1.6} />
      </a>}

      {content.showCapabilities && <div className="lg:hidden">
        <button type="button" ref={drawerTrigger} data-home-bio aria-haspopup="dialog" aria-expanded={drawerOpen} aria-controls="hero-profile-drawer"
          className={`${styles.profileTab} ${styles.mobileProfileTab}`} onClick={openDrawer}><span>{content.availabilityLabel}</span></button>
        <dialog ref={drawer} id="hero-profile-drawer" className={styles.profileDrawer} aria-labelledby="hero-profile-title"
          onClose={() => { drawerTouch.current = null; setDrawerOpen(false); if (drawerTrigger.current?.getClientRects().length) drawerTrigger.current.focus({ preventScroll: true }); }}
          onTouchStart={event => {
            const touch = event.touches.length === 1 ? event.touches[0] : undefined;
            drawerTouch.current = touch ? { id: touch.identifier, x: touch.clientX, y: touch.clientY } : null;
          }}
          onTouchCancel={() => { drawerTouch.current = null; }}
          onTouchEnd={event => {
            const start = drawerTouch.current;
            drawerTouch.current = null;
            if (!start || event.touches.length > 0) return;
            const touch = Array.from(event.changedTouches).find(candidate => candidate.identifier === start.id);
            if (!touch) return;
            const left = start.x - touch.clientX;
            if (left >= 56 && left > 1.5 * Math.abs(touch.clientY - start.y)) event.currentTarget.close();
          }}
          onClick={event => {
            if (event.target !== event.currentTarget) return;
            const bounds = event.currentTarget.getBoundingClientRect();
            if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY > bounds.bottom || event.clientY < bounds.top) event.currentTarget.close();
          }}>
          {drawerOpen && profileCard(true)}
        </dialog>
      </div>}

      {content.showCapabilities && <div ref={desktopProfile} className="group/container absolute left-0 top-1/2 z-50 hidden -translate-y-1/2 transform items-center lg:flex" onMouseLeave={(event) => {
        if (!event.currentTarget.contains(document.activeElement)) setShowProfile(false);
      }} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setShowProfile(false); }}
        onKeyDown={(event) => { if (event.key === "Escape") { setShowProfile(false); event.currentTarget.querySelector('button')?.focus(); } }}>
        <button type="button" data-desktop-profile aria-expanded={showProfile} onMouseEnter={() => setShowProfile(true)} onClick={(event) => setShowProfile(event.detail === 0 ? !showProfile : true)}
          className={`${styles.profileTab} relative z-50`}>
          <span>{content.availabilityLabel}</span>
        </button>
        <AnimatePresence>
          {showProfile && <motion.div initial={reducedMotion ? false : { x: -20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={reducedMotion ? undefined : { x: -20, opacity: 0 }} transition={{ type: "spring", damping: 30, stiffness: 300 }} className={styles.desktopProfileCard}>
            {profileCard()}
          </motion.div>}
        </AnimatePresence>
      </div>}
    </header>
  );
}
