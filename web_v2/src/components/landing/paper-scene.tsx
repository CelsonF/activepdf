import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import type { HeroScene } from "@/components/landing/hero-scene/create-hero-scene";
import type { Dict } from "@/lib/i18n";

interface Props {
  labels: Pick<Dict["hero"], "sheets" | "pauseAnimation" | "playAnimation">;
}

/**
 * Hero stage: worksheets being highlighted, turned into fields and answered.
 * Decorative (the copy beside it says the same), so hidden from screen readers;
 * it never stops on its own, hence the pause button.
 */
export function PaperScene({ labels }: Props) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<HeroScene | null>(null);
  const [canPause, setCanPause] = useState(false);
  const [paused, setPaused] = useState(false);
  const { sheets } = labels;

  useEffect(() => {
    const host = stageRef.current;
    if (!host) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let disposed = false;
    void (async () => {
      const { createHeroScene } = await import("@/components/landing/hero-scene/create-hero-scene");
      if (disposed) return;
      const scene = await createHeroScene({ host, sheets, still });
      if (disposed) {
        scene.dispose();
        return;
      }
      sceneRef.current = scene;
      setCanPause(!still);
    })();
    return () => {
      disposed = true;
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, [sheets]);

  const toggle = () => {
    sceneRef.current?.setPaused(!paused);
    setPaused(!paused);
  };
  const label = paused ? labels.playAnimation : labels.pauseAnimation;
  const Icon = paused ? Play : Pause;

  return (
    <>
      <div
        ref={stageRef}
        className="pointer-events-none absolute -inset-x-8 -inset-y-16 md:-inset-x-14 lg:-inset-y-40 lg:left-0"
        aria-hidden
      />
      {canPause && (
        <button
          type="button"
          onClick={toggle}
          aria-label={label}
          title={label}
          className="absolute -bottom-6 right-0 flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-card text-ink/70 transition-colors hover:border-ink hover:text-ink"
        >
          <Icon className="h-4 w-4" aria-hidden />
        </button>
      )}
    </>
  );
}
