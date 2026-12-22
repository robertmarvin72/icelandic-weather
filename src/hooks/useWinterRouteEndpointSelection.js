// src/hooks/useWinterRouteEndpointSelection.js
//
// Ticket #526 — the map endpoint picker's own small selection-contract
// state machine, separated from Leaflet/DOM so it is directly unit-
// testable. It never owns the actual From/To id VALUES itself (those stay
// owned by the caller — WinterRoute.jsx's draftFrom/draftTo for the
// desktop picker, or a dialog's own local transactional draft for the
// phone picker) — only which endpoint ("A"/"B"/none) a map click currently
// targets, and whether that click should also clear the other side (a
// "new pair" commit) or leave it alone (an explicit "edit A"/"edit B").
//
// Contract (approved-prompt-v1.md "Selection contract"):
// - Initial state (and after `armNewPair`) is armed "A" in "new pair"
//   mode, even when both sides already hold a valid prefilled pair — the
//   existing prefilled TEXT-only submit experience is untouched by this;
//   this only governs what the map's NEXT click does.
// - The first map click while armed "A"/new-pair sets A and clears B
//   (sentinel ""), then arms "B" (still new-pair) so the next click
//   completes it. A second click sets B and disarms (armedTarget -> null).
// - Explicit "edit A"/"edit B" (`armEdit`) arms just that side without
//   clearing the other; one click on that side commits it and disarms,
//   leaving the other side untouched.
// - Once disarmed (null), a further map click is a deliberate no-op —
//   only `armNewPair`/`armEdit` re-arm it.
// - `disarmIfMatches` lets the caller's own text-field commit handlers
//   (PlaceField's onChange) tell this hook "the side you were waiting for
//   just got confirmed by text, not by a map click" — satisfying "mixed
//   text/map selection must complete the same pending pair" without this
//   hook ever reading/writing the id values itself.
//
// Ticket #526 correction (approved-prompt-v2.md D1, N1) — `onSwap` fixes
// the one real contract violation found in the v1 round: plain `handleSwap`
// (unchanged, still just exchanges draftFrom/draftTo) moved the EMPTY
// sentinel to a new side without ever telling this hook, so the still-
// armed target kept pointing at the now-FILLED side — the next click
// overwrote the just-swapped, already-confirmed endpoint instead of
// filling the actually-empty one. `onSwap` must be called with the
// PRE-swap draft values (read synchronously inside the caller's own
// handleSwap, before/alongside the actual setDraftFrom/setDraftTo calls —
// never a post-swap effect, which could not reliably tell "unknown before"
// from "unknown after" once both have already flipped). It flips the
// armed target exactly when swapping has moved the empty/unconfirmed side
// to the other letter: a target is currently armed, and reading the
// PRE-swap values shows precisely one side unknown (the other known) —
// the untouched case (both known: a complete pair; both unknown: the
// post-reset state; or no target armed at all) is left exactly as it was,
// preserving existing complete-pair swap and text-only behavior. Mode
// always becomes "edit" (`armedIsNewPair = false`) after a flip: the
// swapped-in empty slot must be FILLED on the next click, never treated
// as a fresh "new pair" that would clear the side swap just filled.
import { useState } from "react";
import { isKnownWinterRoutePlaceId } from "../lib/winterRoutePlaces";

export const WINTER_ROUTE_ENDPOINT_SENTINEL = "";

export function useWinterRouteEndpointSelection({ onSetFrom, onSetTo }) {
  const [armedTarget, setArmedTarget] = useState("A"); // "A" | "B" | null
  const [armedIsNewPair, setArmedIsNewPair] = useState(true);

  function armNewPair() {
    setArmedTarget("A");
    setArmedIsNewPair(true);
  }

  function armEdit(target) {
    if (target !== "A" && target !== "B") return;
    setArmedTarget(target);
    setArmedIsNewPair(false);
  }

  function selectId(id) {
    if (armedTarget === "A") {
      onSetFrom(id);
      if (armedIsNewPair) {
        onSetTo(WINTER_ROUTE_ENDPOINT_SENTINEL);
        setArmedTarget("B");
      } else {
        setArmedTarget(null);
      }
      return;
    }
    if (armedTarget === "B") {
      onSetTo(id);
      setArmedTarget(null);
      setArmedIsNewPair(false);
      return;
    }
    // armedTarget === null: a deliberate no-op, per the contract.
  }

  function reset() {
    onSetFrom(WINTER_ROUTE_ENDPOINT_SENTINEL);
    onSetTo(WINTER_ROUTE_ENDPOINT_SENTINEL);
    setArmedTarget("A");
    setArmedIsNewPair(true);
  }

  function disarmIfMatches(target) {
    setArmedTarget((current) => (current === target ? null : current));
  }

  // Ticket #526 correction, D1 -- `preSwapFrom`/`preSwapTo` are the draft
  // values as they stood BEFORE the caller's own swap (A's old value, B's
  // old value); this only ever flips the armed target, never touches the
  // id values themselves (the caller's existing setDraftFrom/setDraftTo
  // swap already does that).
  function onSwap(preSwapFrom, preSwapTo) {
    if (!armedTarget) return; // no-op: nothing is pending, same as a disarmed click
    const fromUnknown = !isKnownWinterRoutePlaceId(preSwapFrom);
    const toUnknown = !isKnownWinterRoutePlaceId(preSwapTo);
    if (fromUnknown === toUnknown) return; // both known (complete pair) or both unknown (reset) -- unchanged
    setArmedTarget((current) => (current === "A" ? "B" : "A"));
    setArmedIsNewPair(false);
  }

  return { armedTarget, armedIsNewPair, armNewPair, armEdit, selectId, reset, disarmIfMatches, onSwap };
}
