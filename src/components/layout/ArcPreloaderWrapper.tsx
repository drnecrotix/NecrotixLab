"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { ArcRevealHero, PreloadContext } from "@/components/ui/arc-preloader-hero";
import { HomepageIntro } from "./HomepageIntro";

export function ArcPreloaderWrapper({ children, showHomepageIntro }: { children: React.ReactNode; showHomepageIntro: boolean }) {
    const pathname = usePathname();
    const initialPath = useRef(pathname);
    const [hasNavigated, setHasNavigated] = useState(false);

    useEffect(() => {
        if (pathname !== initialPath.current) setHasNavigated(true);
    }, [pathname]);

    // The homepage keeps its own signature overlay; other public routes keep the arc reveal.
    if (pathname === '/' || pathname.startsWith('/admin') || hasNavigated) {
        return (
            <PreloadContext.Provider value={{ isPreloading: false, phase: 'done' }}>
                {children}
                {showHomepageIntro && pathname === '/' && initialPath.current === '/' && !hasNavigated && <HomepageIntro />}
            </PreloadContext.Provider>
        );
    }

    return <ArcRevealHero>{children}</ArcRevealHero>;
}
