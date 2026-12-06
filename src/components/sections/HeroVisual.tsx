'use client';

import React, { type PointerEvent, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence, useReducedMotion, useMotionTemplate, useSpring } from "framer-motion";
import Link from "next/link";
import styles from "./HeroVisual.module.css";
import { Github, Linkedin, Instagram, Bot, Zap, ExternalLink, MessageSquare, X } from 'lucide-react';
import gsap from "gsap";
import { ProfileCard } from "@/components/ui/profile-card";
import { Spotlight } from "@/components/ui/spotlight-new";
import { defaultHomepageContent, type HomepageContent } from '@/lib/homepage-content';
import { defaultPublicIdentity, type PublicIdentity } from '@/lib/public-identity';

export function HeroVisual({
  isExiting = true,
  content = defaultHomepageContent,
  identity = defaultPublicIdentity,
  locale = "en",
  projectsHref,
  canShowWorkspace = true,
  wikiHref,
  shortcuts = [],
}: {
  isExiting?: boolean;
  content?: HomepageContent;
  identity?: PublicIdentity;
  locale?: string;
  projectsHref?: string;
  canShowWorkspace?: boolean;
  wikiHref?: string;
  shortcuts?: { href: string; label: string }[];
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
  const [showProfile, setShowProfile] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const drawer = useRef<HTMLDialogElement>(null);
  const drawerTrigger = useRef<HTMLButtonElement>(null);
  const drawerClose = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!drawerOpen) return;
    const original = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = original; };
  }, [drawerOpen]);
  const openDrawer = () => {
    const panel = drawer.current;
    if (!panel || panel.open) return;
    panel.showModal();
    setDrawerOpen(true);
    drawerClose.current?.focus();
  };
  const bg = locale === "bg";
  const workspace = canShowWorkspace && /^(?:\/(?![\/\\])|https:\/\/)/i.test(content.workspaceUrl) && !content.workspaceUrl.includes("\\") ? content.workspaceUrl : undefined;
  const profileCard = (compact = false) => <ProfileCard compact={compact}
      name={identity.name} title={content.profileTitle} description={content.profileDescription}
      imageUrl={content.profileImage || identity.avatar || '/dr-necrotix-mark.svg'}
      githubUrl={identity.githubUrl || '#'} linkedinUrl={identity.linkedinUrl || '#'} instagramUrl={identity.instagramUrl || '#'}
      className={compact ? "!px-0" : "!max-w-4xl origin-left md:scale-[0.8]"}
  />;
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
      onPointerLeave={event => { if (event.pointerType === 'mouse') lightAmount.set(0); }} className={`${styles.restoredHero} relative flex min-h-0 w-full flex-1 flex-col overflow-hidden bg-background text-foreground selection:bg-primary/20`}>
      <div className="absolute h-full w-full z-0 bg-[radial-gradient(circle,_#888_0.5px,_transparent_0.5px)] opacity-20 [background-size:24px_24px] dark:bg-[radial-gradient(circle,_#444_0.5px,_transparent_0.5px)]" />

      <div className="pointer-events-none absolute inset-0 z-[5] overflow-hidden">
        {!reducedMotion && <Spotlight duration={10} xOffset={120} translateY={-300}
          gradientFirst="radial-gradient(68.54% 68.72% at 55.02% 31.46%, hsla(0, 0%, 100%, .15) 0, hsla(0, 0%, 100%, .05) 50%, transparent 80%)"
          gradientSecond="radial-gradient(50% 50% at 50% 50%, hsla(0, 0%, 100%, .1) 0, hsla(0, 0%, 100%, .02) 80%, transparent 100%)"
          gradientThird="radial-gradient(50% 50% at 50% 50%, hsla(0, 0%, 100%, .08) 0, hsla(0, 0%, 100%, 0) 80%, transparent 100%)" />}
      </div>

      {!reducedMotion && <motion.div data-interactive-light aria-hidden="true" className={styles.interactiveLight}
        style={{ backgroundImage: lightBackground, opacity: lightAmount }} />}

      <div className="relative z-10 mx-auto flex w-full max-w-[105rem] flex-1 flex-col justify-center pb-8 pt-5 sm:pb-10 sm:pt-12 md:pb-16 md:pt-24">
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
              <motion.div data-hero-line initial={reducedMotion ? false : { opacity: 0, y: 30 }} animate={isExiting ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }} transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }} className="break-words px-0 text-[clamp(2.2rem,11.8vw,5.1rem)] font-black leading-[0.85] tracking-tighter will-change-transform md:px-4 md:text-[clamp(3rem,11vw,13rem)]">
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
              <motion.div data-hero-line initial={reducedMotion ? false : { opacity: 0, y: 30 }} animate={isExiting ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }} transition={{ duration: 1.2, delay: 0.1, ease: [0.16, 1, 0.3, 1] }} className="flex min-w-0 flex-wrap items-center px-0 text-[clamp(2.2rem,11.8vw,5.1rem)] font-black leading-[0.85] tracking-tighter will-change-transform md:px-4 md:text-[clamp(3rem,11vw,13rem)]">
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
            <motion.div data-hero-line initial={reducedMotion ? false : { opacity: 0, y: 30 }} animate={isExiting ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }} transition={{ duration: 1.2, delay: 0.2, ease: [0.16, 1, 0.3, 1] }} className="flex min-w-0 flex-wrap items-center px-0 text-[clamp(2.2rem,11.8vw,5.1rem)] font-black leading-[0.85] tracking-tighter will-change-transform md:px-4 md:text-[clamp(3rem,11vw,13rem)]">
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

          <div className={styles.actions}>
            <Link href="/contact">{bg ? "Изпрати запитване" : "Send an inquiry"}</Link>
            {projectsHref && <Link href={projectsHref}>{bg ? "Виж проектите" : "View my work"}</Link>}
          </div>
          {shortcuts.length > 0 && <nav className={styles.shortcuts} aria-label={bg ? "Разгледай NecrotixLab" : "Explore NecrotixLab"}>
            {shortcuts.map(({ href, label }) => <Link key={href} href={href}>{label}</Link>)}
          </nav>}
          {content.showCapabilities && <div className="relative z-20 lg:hidden">
            <button type="button" ref={drawerTrigger} data-home-bio aria-haspopup="dialog" aria-expanded={drawerOpen} aria-controls="hero-profile-drawer"
              className="flex min-h-11 cursor-pointer items-center text-xs font-bold tracking-widest" onClick={openDrawer}>{content.availabilityLabel}</button>
            <dialog ref={drawer} id="hero-profile-drawer" className={styles.profileDrawer} aria-labelledby="hero-profile-title"
              onClose={() => { setDrawerOpen(false); drawerTrigger.current?.focus(); }}
              onClick={event => {
                if (event.target !== event.currentTarget) return;
                const bounds = event.currentTarget.getBoundingClientRect();
                if (event.clientX > bounds.right || event.clientY > bounds.bottom || event.clientY < bounds.top) event.currentTarget.close();
              }}>
              <div className={styles.profileDrawerInner}>
                <div className={styles.profileDrawerHeader}>
                  <p id="hero-profile-title">{content.availabilityLabel}</p>
                  <button type="button" ref={drawerClose} aria-label={bg ? "Затвори профила" : "Close profile"} onClick={() => drawer.current?.close()}><X size={20} aria-hidden="true" /></button>
                </div>
                {drawerOpen && profileCard(true)}
                {wikiHref && <Link href={wikiHref} onClick={() => drawer.current?.close()} className="mt-4 inline-flex min-h-11 items-center underline">{bg ? "Пълен профил" : "Full profile"}</Link>}
              </div>
            </dialog>
          </div>}
        </div>
      </div>

      {content.showCapabilities && <div className="group/container absolute left-0 top-1/2 z-50 hidden -translate-y-1/2 transform items-center lg:flex" onMouseLeave={(event) => {
        if (!event.currentTarget.contains(document.activeElement)) setShowProfile(false);
      }} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setShowProfile(false); }}
        onKeyDown={(event) => { if (event.key === "Escape") { setShowProfile(false); event.currentTarget.querySelector('button')?.focus(); } }}>
        <button type="button" data-desktop-profile aria-expanded={showProfile} onMouseEnter={() => setShowProfile(true)} onClick={(event) => setShowProfile(event.detail === 0 ? !showProfile : true)}
          className="relative z-50 min-w-11 cursor-pointer rounded-r-3xl border-y border-r border-zinc-200 bg-white px-4 py-10 text-[10px] font-black uppercase tracking-[0.5em] text-black shadow-2xl">
          <span className="[writing-mode:vertical-rl]">{content.availabilityLabel}</span>
        </button>
        <AnimatePresence>
          {showProfile && <motion.div initial={reducedMotion ? false : { x: -20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={reducedMotion ? undefined : { x: -20, opacity: 0 }} transition={{ type: "spring", damping: 30, stiffness: 300 }} className="pointer-events-auto pl-4" style={{ width: 'max-content' }}>
            {profileCard()}
            {wikiHref && <Link href={wikiHref} className="mx-5 inline-flex min-h-11 items-center rounded-md bg-background px-3 text-foreground underline">{bg ? "Пълен профил" : "Full profile"}</Link>}
          </motion.div>}
        </AnimatePresence>
      </div>}
    </header>
  );
}
