import { ScriptOnce } from "@tanstack/react-router";
import { useLayoutEffect, useState } from "react";

export interface RailCollapse {
  collapsed: boolean;
  toggle: () => void;
}

/**
 * Restores the learner's collapsed rail on `<html data-rail>` before first paint, so the
 * server-rendered shell never flashes the expanded rail.
 */
export function RailCollapseScript() {
  return (
    <ScriptOnce>{`try{if(localStorage.getItem(${JSON.stringify(storageKey)})==="collapsed")document.documentElement.dataset.rail="collapsed"}catch(e){}`}</ScriptOnce>
  );
}

/**
 * The learner's rail choice, remembered on this device. Layout follows `<html data-rail>` through
 * the `rail-collapsed` variant, and this state only drives semantics.
 */
export function useRailCollapse(): RailCollapse {
  const [collapsed, setCollapsed] = useState(false);

  useLayoutEffect(() => {
    const stored = readStored();
    applyRail(stored);
    setCollapsed(stored);
  }, []);

  return {
    collapsed,
    toggle: () => {
      const next = !collapsed;
      applyRail(next);
      setCollapsed(next);
      store(next);
    },
  };
}

const storageKey = "rail";

function applyRail(collapsed: boolean): void {
  if (collapsed) document.documentElement.dataset["rail"] = "collapsed";
  else delete document.documentElement.dataset["rail"];
}

function readStored(): boolean {
  try {
    return localStorage.getItem(storageKey) === "collapsed";
  } catch {
    return false;
  }
}

function store(collapsed: boolean): void {
  try {
    localStorage.setItem(storageKey, collapsed ? "collapsed" : "expanded");
  } catch {
    return;
  }
}
