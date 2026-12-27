"use client";

import { useEffect, type RefObject } from "react";

// Smaller differences are the browser's own bars coming and going.
const KEYBOARD_MIN = 150;

/**
 * Keeps a bottom sheet inside what is still visible while a phone's keyboard is up. iOS does not
 * resize the page for the keyboard but pans over it, which pushed the top of a tall sheet, close
 * button and all, off the screen.
 */
export function useFitAboveKeyboard(ref: RefObject<HTMLElement | null>, active: boolean) {
  useEffect(() => {
    const viewport = window.visualViewport;
    const sheet = ref.current;
    if (!active || !viewport || !sheet) return;

    const fit = () => {
      const keyboard = document.documentElement.clientHeight - viewport.height > KEYBOARD_MIN;
      sheet.style.top = keyboard ? `${viewport.offsetTop}px` : "";
      sheet.style.bottom = keyboard ? "auto" : "";
      sheet.style.height = keyboard ? `${viewport.height}px` : "";
    };

    fit();
    viewport.addEventListener("resize", fit);
    viewport.addEventListener("scroll", fit);
    return () => {
      viewport.removeEventListener("resize", fit);
      viewport.removeEventListener("scroll", fit);
      sheet.style.top = sheet.style.bottom = sheet.style.height = "";
    };
  }, [ref, active]);
}
