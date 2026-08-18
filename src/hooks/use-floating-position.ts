"use client";

import { useCallback, useState, type CSSProperties } from "react";

import { useIsomorphicLayoutEffect } from "./use-overlay";

export type Side = "top" | "bottom" | "left" | "right";
export type Align = "start" | "center" | "end";

type AnchorRef = { readonly current: HTMLElement | null };

type Options = {
  anchorRef: AnchorRef;
  floatingRef: AnchorRef;
  open: boolean;
  side?: Side;
  align?: Align;
  sideOffset?: number;
  alignOffset?: number;
  collisionPadding?: number;
  /** Match the floating element's min-width to the anchor width (menus/selects). */
  matchWidth?: boolean;
};

/**
 * Minimal, dependency-free anchored positioning (no floating-ui). Positions a
 * fixed floating element next to an anchor with basic collision flipping and
 * viewport clamping, and repositions on scroll/resize while open.
 */
export function useFloatingPosition({
  anchorRef,
  floatingRef,
  open,
  side = "bottom",
  align = "center",
  sideOffset = 8,
  alignOffset = 0,
  collisionPadding = 8,
  matchWidth = false,
}: Options) {
  const [style, setStyle] = useState<CSSProperties>({
    position: "fixed",
    top: 0,
    left: 0,
    opacity: 0,
    pointerEvents: "none",
  });
  const [placement, setPlacement] = useState<Side>(side);

  const update = useCallback(() => {
    const anchor = anchorRef.current;
    const floating = floatingRef.current;
    if (!anchor || !floating) return;

    const a = anchor.getBoundingClientRect();
    const f = floating.getBoundingClientRect();
    const vw = document.documentElement.clientWidth;
    const vh = document.documentElement.clientHeight;

    let resolved = side;
    const fitsBelow = a.bottom + sideOffset + f.height <= vh - collisionPadding;
    const fitsAbove = a.top - sideOffset - f.height >= collisionPadding;
    const fitsRight = a.right + sideOffset + f.width <= vw - collisionPadding;
    const fitsLeft = a.left - sideOffset - f.width >= collisionPadding;
    if (side === "bottom" && !fitsBelow && fitsAbove) resolved = "top";
    else if (side === "top" && !fitsAbove && fitsBelow) resolved = "bottom";
    else if (side === "right" && !fitsRight && fitsLeft) resolved = "left";
    else if (side === "left" && !fitsLeft && fitsRight) resolved = "right";

    let top = 0;
    let left = 0;
    const vertical = resolved === "top" || resolved === "bottom";
    if (vertical) {
      top = resolved === "bottom" ? a.bottom + sideOffset : a.top - sideOffset - f.height;
      if (align === "start") left = a.left + alignOffset;
      else if (align === "end") left = a.right - f.width - alignOffset;
      else left = a.left + a.width / 2 - f.width / 2 + alignOffset;
    } else {
      left = resolved === "right" ? a.right + sideOffset : a.left - sideOffset - f.width;
      if (align === "start") top = a.top + alignOffset;
      else if (align === "end") top = a.bottom - f.height - alignOffset;
      else top = a.top + a.height / 2 - f.height / 2 + alignOffset;
    }

    left = Math.max(collisionPadding, Math.min(left, vw - f.width - collisionPadding));
    top = Math.max(collisionPadding, Math.min(top, vh - f.height - collisionPadding));

    setPlacement(resolved);
    setStyle({
      position: "fixed",
      top: Math.round(top),
      left: Math.round(left),
      opacity: 1,
      pointerEvents: "auto",
      ...(matchWidth ? { minWidth: Math.round(a.width) } : null),
    });
  }, [anchorRef, floatingRef, side, align, sideOffset, alignOffset, collisionPadding, matchWidth]);

  useIsomorphicLayoutEffect(() => {
    if (!open) {
      setStyle((s) => ({ ...s, opacity: 0, pointerEvents: "none" }));
      return;
    }
    update();
    const onChange = () => update();
    window.addEventListener("scroll", onChange, true);
    window.addEventListener("resize", onChange);
    return () => {
      window.removeEventListener("scroll", onChange, true);
      window.removeEventListener("resize", onChange);
    };
  }, [open, update]);

  return { style, placement, update };
}
