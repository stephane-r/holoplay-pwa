import { useCallback, useEffect, useLayoutEffect, useRef } from "react";

// The collapsed mini bar floats this far above the mobile nav bar.
const NAV_GAP = 8;
// Set on the mobile nav bar, so the collapsed sheet can be placed on it.
export const MOBILE_NAV_ATTRIBUTE = "data-mobile-nav";
// Used only if the nav bar can't be found.
const FALLBACK_NAV_HEIGHT = 64;
// Movement (px) before deciding whether a touch is a drag or a scroll/tap.
const DECISION_SLOP = 6;
// Release speed (px/ms) above which the sheet follows the flick direction
// regardless of how far it was dragged.
const FLICK_VELOCITY = 0.35;
// Critically damped spring for the settle animation: carries the finger's
// release speed over instead of restarting from zero, and never wobbles.
const SPRING_STIFFNESS = 420;
const SPRING_DAMPING = 2 * Math.sqrt(SPRING_STIFFNESS);

// Set on what is dragged by itself inside the sheet (see SortableList): the
// sheet must not move along.
export const DRAG_HANDLE_ATTRIBUTE = "data-drag-handle";
export const SHEET_HANDLE_ATTRIBUTE = "data-sheet-handle";
// Set by PlayerDetails on the full player's title / progress bar, so
// the mini bar's ones can be animated onto them.
const PLAYER_TITLE_ATTRIBUTE = "data-player-title";
const PLAYER_PROGRESS_ATTRIBUTE = "data-player-progress";
// Set by PlayerActions on every play/pause button.
const PLAY_PAUSE_ATTRIBUTE = "data-play-pause";
// Pull-down at the top of the expanded player: the artwork stretches by
// this fraction of the finger's travel ("stretchy header"), and past
// STRETCH_CLOSE_DISTANCE of travel the sheet itself starts following the
// finger, to be closed on release.
const STRETCH_FACTOR = 0.6;
const STRETCH_CLOSE_DISTANCE = 150;
const STRETCH_MAX_BLUR = 10;
// Height of the artwork strip left visible once scrolled, relative to the
// header it sits behind.
const ARTWORK_PEEK_RATIO = 2;
// Sideways swipe on the mini bar, to change track: the neighbouring track's
// title sits this far (px) from the current one (same value in
// MobilePlayer.module.css)…
const SWIPE_GAP = 24;
// …and this fraction of the way to it is enough to switch on release.
const SWIPE_COMMIT_RATIO = 0.35;
// Resistance when there's no track on that side.
const SWIPE_RESISTANCE = 0.2;
const SWIPE_DURATION = 200;
// Root CSS variable mirroring the sheet's progress, for elements outside
// the sheet that animate along with it (the mobile nav bar slides away).
const SHEET_PROGRESS_VARIABLE = "--mobile-player-progress";

const clamp = (value: number) => Math.min(1, Math.max(0, value));

export type SwipeDirection = "next" | "previous";

interface Gesture {
  // "pending" until the move is big enough to tell what it is.
  mode: "pending" | "sheet" | "stretch" | "swipe";
  // The sheet drag started as an artwork stretch, pulled past its limit.
  fromStretch: boolean;
  startX: number;
  startY: number;
  startProgress: number;
  startSwipe: number;
  lastX: number;
  lastY: number;
  lastTime: number;
  velocity: number;
  velocityX: number;
  target: Element | null;
}

interface UseBottomSheetOptions {
  // Called once the sheet comes to rest, fully expanded or collapsed.
  onSettle: (expanded: boolean) => void;
  // Whether there's a track to swipe to on that side.
  canSwipe: (direction: SwipeDirection) => boolean;
  // Called as the mini bar is released past the point of changing track. Its
  // title stays on the new track's until `resetSwipe` is called, which must
  // happen once that track is the current one (or failed to load).
  onSwipe: (direction: SwipeDirection) => void;
}

// Gesture + animation engine for the mobile player: one sheet that goes
// from the collapsed mini bar (progress 0) to the full player (progress
// 1), following the finger in between.
//
// Everything visual derives from a single `--p` CSS variable on the sheet
// (see MobilePlayer.module.css), written imperatively here — a drag never
// goes through React state, so it stays at full frame rate however heavy
// the player tree is. React only hears about it once the sheet settles.
//
// The artwork "flies" between its two slots (mini bar / full player): a
// single overlay element whose box is interpolated between both slots'
// rects as `--p` goes from 0 to 1 — its box rather than a scale, since the
// slots have different aspect ratios and `object-fit: cover` then crops
// the image properly all along. Both slots are measured into CSS
// variables at the start of each gesture/animation and on resize.
export const useBottomSheet = ({
  onSettle,
  canSwipe,
  onSwipe,
}: UseBottomSheetOptions) => {
  const sheetRef = useRef<HTMLDivElement>(null);
  const miniBarRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const miniArtRef = useRef<HTMLDivElement>(null);
  const fullArtRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const miniTextRef = useRef<HTMLDivElement>(null);
  const miniTitleRef = useRef<HTMLDivElement>(null);
  const miniProgressRef = useRef<HTMLDivElement>(null);
  const miniPlayRef = useRef<HTMLDivElement>(null);

  const onSettleRef = useRef(onSettle);
  const canSwipeRef = useRef(canSwipe);
  const onSwipeRef = useRef(onSwipe);
  const progressRef = useRef(0);
  const collapsedYRef = useRef(0);
  const expandedRef = useRef(false);
  const frameRef = useRef(0);
  const gestureRef = useRef<Gesture | null>(null);
  const stretchRef = useRef(0);
  const artCollapseRef = useRef(0);
  const stretchFrameRef = useRef(0);
  const swipeRef = useRef(0);
  const swipeFrameRef = useRef(0);

  useEffect(() => {
    onSettleRef.current = onSettle;
    canSwipeRef.current = canSwipe;
    onSwipeRef.current = onSwipe;
  }, [onSettle, canSwipe, onSwipe]);

  const setProgress = useCallback((progress: number) => {
    progressRef.current = progress;
    sheetRef.current?.style.setProperty("--p", String(progress));
    document.documentElement.style.setProperty(
      SHEET_PROGRESS_VARIABLE,
      String(progress),
    );
  }, []);

  // Pull-down stretch of the full player's artwork, in px.
  const setStretch = useCallback((stretch: number) => {
    const sheet = sheetRef.current;
    const height = fullArtRef.current?.offsetHeight || 1;
    stretchRef.current = stretch;
    if (!sheet) return;
    sheet.style.setProperty("--stretch", `${stretch}px`);
    sheet.style.setProperty(
      "--stretch-scale",
      String((height + stretch) / height),
    );
    sheet.style.setProperty(
      "--stretch-blur",
      String(Math.min(STRETCH_MAX_BLUR, stretch / 12)),
    );
  }, []);

  // Eases the stretch back to 0 (released, or the sheet settled open).
  const relaxStretch = useCallback(() => {
    cancelAnimationFrame(stretchFrameRef.current);
    const from = stretchRef.current;
    if (from <= 0) return;
    const startTime = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - startTime) / 280);
      setStretch(from * (1 - t) ** 3);
      if (t < 1) stretchFrameRef.current = requestAnimationFrame(step);
    };
    stretchFrameRef.current = requestAnimationFrame(step);
  }, [setStretch]);

  // Sideways offset of the mini bar's title, in px (negative = towards the
  // next track).
  const setSwipe = useCallback((offset: number) => {
    const sheet = sheetRef.current;
    swipeRef.current = offset;
    if (!sheet) return;
    sheet.style.setProperty("--swipe", `${offset}px`);
    sheet.dataset.swiping = "true";
  }, []);

  const resetSwipe = useCallback(() => {
    cancelAnimationFrame(swipeFrameRef.current);
    swipeRef.current = 0;
    if (sheetRef.current) delete sheetRef.current.dataset.swiping;
  }, []);

  const animateSwipe = useCallback(
    (target: number) => {
      cancelAnimationFrame(swipeFrameRef.current);
      const from = swipeRef.current;
      const startTime = performance.now();
      const duration = window.matchMedia("(prefers-reduced-motion: reduce)")
        .matches
        ? 1
        : SWIPE_DURATION;
      const step = (now: number) => {
        const t = clamp((now - startTime) / duration);
        setSwipe(target + (from - target) * (1 - t) ** 3);
        if (t < 1) swipeFrameRef.current = requestAnimationFrame(step);
        else if (target === 0) resetSwipe();
      };
      swipeFrameRef.current = requestAnimationFrame(step);
    },
    [resetSwipe, setSwipe],
  );

  const getSwipeDistance = () =>
    (miniTextRef.current?.clientWidth ?? 0) + SWIPE_GAP;

  const measure = useCallback(() => {
    const sheet = sheetRef.current;
    const miniBar = miniBarRef.current;
    if (!sheet || !miniBar) return;

    // Placed from the nav bar's actual position, not the viewport's bottom:
    // the nav sits at the bottom of a 100vh layout, which on mobile browsers
    // isn't the visible viewport's bottom while their toolbar is showing —
    // a fixed offset from the viewport left the two overlapping or apart.
    // Its own slide-away transform (by `--p`) is taken back out.
    const nav = document.querySelector<HTMLElement>(
      `[${MOBILE_NAV_ATTRIBUTE}]`,
    );
    const navTop = nav
      ? nav.getBoundingClientRect().top - progressRef.current * nav.offsetHeight
      : sheet.clientHeight - FALLBACK_NAV_HEIGHT;
    const collapsedY = navTop - NAV_GAP - miniBar.offsetHeight;
    collapsedYRef.current = collapsedY;
    sheet.style.setProperty("--collapsed-y", `${collapsedY}px`);
    sheet.style.setProperty("--mini-h", `${miniBar.offsetHeight}px`);

    // Every rect relative to the sheet, whose own translation cancels out.
    const sheetRect = sheet.getBoundingClientRect();
    const local = (element: Element) => {
      const rect = element.getBoundingClientRect();
      return {
        left: rect.left - sheetRect.left,
        top: rect.top - sheetRect.top,
        width: rect.width,
        height: rect.height,
      };
    };
    const setPx = (name: string, value: number) =>
      sheet.style.setProperty(name, `${value}px`);

    // Artwork: one flying copy, its box going from the mini slot's rect to
    // the full one's — stretched, if a pull-down is under way.
    const fullArt = fullArtRef.current;
    const miniArt = miniArtRef.current;
    if (!fullArt || !miniArt) return;
    const full = local(fullArt);
    const mini = local(miniArt);
    if (!full.width || !full.height) return;

    setPx("--art-left", full.left);
    setPx("--art-top", full.top);
    setPx("--art-w", full.width);
    setPx("--art-h", full.height + stretchRef.current);
    setPx("--mini-art-left", mini.left);
    setPx("--mini-art-top", mini.top);
    setPx("--mini-art-w", mini.width);
    setPx("--mini-art-h", mini.height);
    // How far the artwork scrolls before sticking behind the header, and
    // the height of the strip it leaves visible then.
    const peek = (headerRef.current?.offsetHeight ?? 0) * ARTWORK_PEEK_RATIO;
    const collapse = Math.max(0, fullArt.offsetHeight - peek);
    artCollapseRef.current = collapse;
    setPx("--art-collapse", collapse);
    setPx("--art-peek", Math.min(peek, fullArt.offsetHeight));

    // Title: the mini one flies out towards the full one while a copy of
    // the full one flies in from the mini position — the two crossfade
    // mid-way, since their line wrapping differs. Scaled by font size
    // ratio so the text itself appears to grow.
    const scroll = scrollRef.current;
    const fullTitle = scroll?.querySelector(`[${PLAYER_TITLE_ATTRIBUTE}]`);
    const miniTitle = miniTitleRef.current;
    if (fullTitle && miniTitle) {
      const to = local(fullTitle);
      const from = local(miniTitle);
      const ratio =
        parseFloat(getComputedStyle(fullTitle).fontSize) /
        parseFloat(getComputedStyle(miniTitle).fontSize);
      setPx("--title-left", to.left);
      setPx("--title-top", to.top);
      setPx("--title-w", to.width);
      setPx("--title-dx", to.left - from.left);
      setPx("--title-dy", to.top - from.top);
      sheet.style.setProperty("--title-r", String(ratio || 1));
    }

    // Progress bar: the mini one (at the bottom of the bar) slides and
    // resizes onto the full player's slider, centre to centre.
    const fullProgress =
      scroll?.querySelector(
        `[${PLAYER_PROGRESS_ATTRIBUTE}] .mantine-Slider-root`,
      ) ?? scroll?.querySelector(`[${PLAYER_PROGRESS_ATTRIBUTE}]`);
    const miniProgress = miniProgressRef.current;
    if (fullProgress && miniProgress) {
      const to = local(fullProgress);
      const from = local(miniProgress);
      setPx("--progress-dx", to.left - from.left);
      setPx(
        "--progress-dy",
        to.top + to.height / 2 - (from.top + from.height / 2),
      );
      sheet.style.setProperty(
        "--progress-sx",
        String(from.width ? to.width / from.width : 1),
      );
    }

    // Play button: the mini one flies onto the full player's one,
    // growing to its size.
    const fullPlay = scroll?.querySelector(`[${PLAY_PAUSE_ATTRIBUTE}]`);
    const miniPlay = miniPlayRef.current;
    if (fullPlay && miniPlay) {
      const to = local(fullPlay);
      const from = local(miniPlay);
      setPx("--play-dx", to.left - from.left);
      setPx("--play-dy", to.top - from.top);
      sheet.style.setProperty(
        "--play-s",
        String(from.width ? to.width / from.width : 1),
      );
    }

    sheet.dataset.measured = "true";
  }, []);

  const setMoving = (moving: boolean) => {
    const sheet = sheetRef.current;
    if (!sheet) return;
    if (moving) sheet.dataset.moving = "true";
    else delete sheet.dataset.moving;
  };

  // Called as the sheet starts moving (drag or animation), from rest.
  const startMoving = useCallback(() => {
    const sheet = sheetRef.current;
    if (!sheet) return;
    // The title is about to be measured, then fly from its own place.
    resetSwipe();
    measure();
    // Collapsing with the content scrolled down: the title, artwork… are
    // no longer where the morph expects them (some are scrolled away), so
    // flying them would jump. "Simple" mode: everything crossfades in
    // place instead (see `.sheet[data-simple]`).
    if (expandedRef.current && (scrollRef.current?.scrollTop ?? 0) > 0) {
      sheet.dataset.simple = "true";
    }
    setMoving(true);
  }, [measure, resetSwipe]);

  const settle = useCallback(
    (expanded: boolean) => {
      expandedRef.current = expanded;
      setMoving(false);
      if (sheetRef.current) delete sheetRef.current.dataset.simple;
      if (expanded) {
        // Dragged back up after a pull-down: let the artwork relax.
        relaxStretch();
      } else {
        cancelAnimationFrame(stretchFrameRef.current);
        setStretch(0);
        if (scrollRef.current) scrollRef.current.scrollTop = 0;
      }
      onSettleRef.current(expanded);
    },
    [relaxStretch, setStretch],
  );

  // `velocity` is the finger's release speed in px/ms (positive = down).
  const animateTo = useCallback(
    (target: 0 | 1, velocity = 0) => {
      cancelAnimationFrame(frameRef.current);
      if (!sheetRef.current?.dataset.moving) startMoving();

      let position = progressRef.current;
      // px/ms down → progress/s up.
      let speed = (-velocity * 1000) / (collapsedYRef.current || 1);
      let lastTime = performance.now();

      const step = (now: number) => {
        // Capped so a stalled frame (tab switch…) doesn't make it jump.
        const dt = Math.min(0.032, (now - lastTime) / 1000);
        lastTime = now;
        const substeps = 4;
        const h = dt / substeps;
        for (let i = 0; i < substeps; i += 1) {
          const acceleration =
            -SPRING_STIFFNESS * (position - target) - SPRING_DAMPING * speed;
          speed += acceleration * h;
          position += speed * h;
        }

        // Landing past the end (a fast flick) just stops there: the sheet
        // can't go beyond fully open/closed.
        const overshot = target === 1 ? position >= 1 : position <= 0;
        const atRest =
          Math.abs(position - target) < 0.0015 && Math.abs(speed) < 0.02;
        if (overshot || atRest) {
          setProgress(target);
          settle(target === 1);
          return;
        }
        setProgress(clamp(position));
        frameRef.current = requestAnimationFrame(step);
      };
      frameRef.current = requestAnimationFrame(step);
    },
    [startMoving, setProgress, settle],
  );

  const open = useCallback(() => animateTo(1), [animateTo]);
  const close = useCallback(() => animateTo(0), [animateTo]);

  // Shared by touch (native listeners) and mouse (pointer events) input.
  const begin = (
    x: number,
    y: number,
    time: number,
    target: Element | null,
  ) => {
    gestureRef.current = {
      mode: "pending",
      fromStretch: false,
      startX: x,
      startY: y,
      startProgress: progressRef.current,
      startSwipe: swipeRef.current,
      lastX: x,
      lastY: y,
      lastTime: time,
      velocity: 0,
      velocityX: 0,
      target,
    };
  };

  const startSheetDrag = (gesture: Gesture, y: number) => {
    cancelAnimationFrame(frameRef.current);
    if (!sheetRef.current?.dataset.moving) startMoving();
    gesture.mode = "sheet";
    gesture.startY = y;
    gesture.startProgress = progressRef.current;
  };

  // Returns whether the move belongs to the sheet (so the browser's own
  // handling — scrolling, pull-to-refresh — must be prevented).
  const move = (x: number, y: number, time: number) => {
    const gesture = gestureRef.current;
    if (!gesture) return false;
    const deltaY = y - gesture.startY;

    if (gesture.mode === "pending") {
      const deltaX = x - gesture.startX;
      if (Math.max(Math.abs(deltaX), Math.abs(deltaY)) < DECISION_SLOP) {
        return false;
      }
      const isVertical = Math.abs(deltaY) > Math.abs(deltaX);
      const moving = !!sheetRef.current?.dataset.moving;
      const fromHandle = !!gesture.target?.closest(
        `[${SHEET_HANDLE_ATTRIBUTE}]`,
      );
      const atTop = (scrollRef.current?.scrollTop ?? 0) <= 0;

      if (!isVertical) {
        if (moving || expandedRef.current) {
          gestureRef.current = null;
          return false;
        }
        cancelAnimationFrame(swipeFrameRef.current);
        gesture.mode = "swipe";
        gesture.startX = x;
        gesture.startSwipe = swipeRef.current;
      } else if (moving || !expandedRef.current || (deltaY > 0 && fromHandle)) {
        // Collapsed, mid-animation, or from the header: grab the sheet.
        startSheetDrag(gesture, y);
      } else if (deltaY > 0 && atTop) {
        // Expanded, pulling down from the top of the content: stretch.
        cancelAnimationFrame(stretchFrameRef.current);
        gesture.mode = "stretch";
        gesture.startY = y - stretchRef.current / STRETCH_FACTOR;
      } else {
        // The content's own scroll.
        gestureRef.current = null;
        return false;
      }
    }

    const dt = time - gesture.lastTime;
    if (dt > 0) {
      // Smoothed, so one jittery last event doesn't decide the release.
      gesture.velocity =
        0.6 * ((y - gesture.lastY) / dt) + 0.4 * gesture.velocity;
      gesture.velocityX =
        0.6 * ((x - gesture.lastX) / dt) + 0.4 * gesture.velocityX;
    }
    gesture.lastX = x;
    gesture.lastY = y;
    gesture.lastTime = time;

    if (gesture.mode === "swipe") {
      const travel = x - gesture.startX;
      const distance = getSwipeDistance();
      setSwipe(
        canSwipeRef.current(travel < 0 ? "next" : "previous")
          ? Math.min(distance, Math.max(-distance, gesture.startSwipe + travel))
          : gesture.startSwipe + travel * SWIPE_RESISTANCE,
      );
      return true;
    }

    if (gesture.mode === "stretch") {
      const travel = y - gesture.startY;
      if (travel <= STRETCH_CLOSE_DISTANCE) {
        setStretch(Math.max(0, travel) * STRETCH_FACTOR);
        return true;
      }
      // Pulled past the limit: the sheet now follows the finger (the
      // artwork stays stretched as it is and flies off like that).
      gesture.fromStretch = true;
      startSheetDrag(gesture, y);
    }

    const collapsedY = collapsedYRef.current || 1;
    setProgress(
      clamp(gesture.startProgress - (y - gesture.startY) / collapsedY),
    );
    return true;
  };

  // Returns whether a drag happened (so the click that follows must be
  // swallowed instead of activating whatever was under the finger).
  const end = () => {
    const gesture = gestureRef.current;
    gestureRef.current = null;
    if (!gesture || gesture.mode === "pending") return false;

    if (gesture.mode === "stretch") {
      relaxStretch();
      return true;
    }

    if (gesture.mode === "swipe") {
      const { velocityX, startSwipe } = gesture;
      const travel = swipeRef.current - startSwipe;
      const direction = travel < 0 ? "next" : "previous";
      const distance = getSwipeDistance();
      const isFlick = Math.abs(velocityX) > FLICK_VELOCITY;
      // A flick decides by its direction (thrown back: cancelled), otherwise
      // the distance does.
      const isCommitted = isFlick
        ? velocityX < 0 === travel < 0
        : Math.abs(travel) > distance * SWIPE_COMMIT_RATIO;

      if (travel !== 0 && isCommitted && canSwipeRef.current(direction)) {
        animateSwipe(direction === "next" ? -distance : distance);
        onSwipeRef.current(direction);
      } else {
        animateSwipe(startSwipe);
      }
      return true;
    }

    const { velocity } = gesture;
    const target = gesture.fromStretch
      ? // Pulled past the stretch limit: that was a request to close,
        // unless clearly thrown back up.
        velocity < -FLICK_VELOCITY
        ? 1
        : 0
      : velocity < -FLICK_VELOCITY
        ? 1
        : velocity > FLICK_VELOCITY
          ? 0
          : progressRef.current > 0.5
            ? 1
            : 0;
    animateTo(target, velocity);
    return true;
  };

  const swallowNextClick = () => {
    const handleClick = (event: Event) => {
      event.stopPropagation();
      event.preventDefault();
    };
    window.addEventListener("click", handleClick, {
      capture: true,
      once: true,
    });
    // If no click follows (e.g. the finger ended up elsewhere), don't eat
    // the next unrelated one.
    setTimeout(
      () => window.removeEventListener("click", handleClick, { capture: true }),
      350,
    );
  };

  // Native listeners on purpose: React's touch handlers are passive and
  // can't `preventDefault()`, and without it the browser claims the
  // gesture itself and cancels the touch mid-drag.
  useEffect(() => {
    const sheet = sheetRef.current;
    if (!sheet) return;

    const isOnDragHandle = (event: Event) =>
      (event.target as Element).closest(`[${DRAG_HANDLE_ATTRIBUTE}]`) !== null;

    const handleTouchStart = (event: TouchEvent) => {
      if (isOnDragHandle(event)) return;
      if (event.touches.length !== 1) {
        // A second finger mid-drag: settle the sheet where the drag was
        // heading instead of dropping the gesture, which left it stuck
        // half-open.
        end();
        return;
      }
      const touch = event.touches[0];
      begin(
        touch.clientX,
        touch.clientY,
        event.timeStamp,
        event.target as Element,
      );
    };
    const handleTouchMove = (event: TouchEvent) => {
      const touch = event.touches[0];
      if (
        move(touch.clientX, touch.clientY, event.timeStamp) &&
        event.cancelable
      ) {
        event.preventDefault();
      }
    };
    const handleTouchEnd = () => {
      if (end()) swallowNextClick();
    };

    // Mouse, mostly for desktop testing: same engine via pointer events.
    const handlePointerMove = (event: PointerEvent) => {
      move(event.clientX, event.clientY, event.timeStamp);
    };
    const handlePointerUp = () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      if (end()) swallowNextClick();
    };
    const handlePointerDown = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || event.button !== 0) return;
      if (isOnDragHandle(event)) return;
      begin(
        event.clientX,
        event.clientY,
        event.timeStamp,
        event.target as Element,
      );
      window.addEventListener("pointermove", handlePointerMove);
      window.addEventListener("pointerup", handlePointerUp);
    };

    sheet.addEventListener("touchstart", handleTouchStart, { passive: true });
    sheet.addEventListener("touchmove", handleTouchMove, { passive: false });
    sheet.addEventListener("touchend", handleTouchEnd);
    sheet.addEventListener("touchcancel", handleTouchEnd);
    sheet.addEventListener("pointerdown", handlePointerDown);

    return () => {
      sheet.removeEventListener("touchstart", handleTouchStart);
      sheet.removeEventListener("touchmove", handleTouchMove);
      sheet.removeEventListener("touchend", handleTouchEnd);
      sheet.removeEventListener("touchcancel", handleTouchEnd);
      sheet.removeEventListener("pointerdown", handlePointerDown);
      handlePointerUp();
    };
    // The handlers only touch refs; registering them once is enough.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Exposes the expanded content's scroll offset to CSS, for the artwork's
  // parallax and bottom fade (see `.fullArtSlot`). Once per frame at most.
  useEffect(() => {
    const scroll = scrollRef.current;
    if (!scroll) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      scroll.style.setProperty("--scroll", `${scroll.scrollTop}px`);
      // 0 at the top → 1 once the artwork has collapsed to its strip.
      scroll.style.setProperty(
        "--scroll-progress",
        String(Math.min(1, scroll.scrollTop / (artCollapseRef.current || 1))),
      );
    };
    const handleScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    scroll.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      scroll.removeEventListener("scroll", handleScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  // Initial layout, and re-measure whenever the sheet or its content
  // resizes (rotation, a longer title once the video loads…).
  useLayoutEffect(() => {
    setProgress(0);
    measure();

    const observer = new ResizeObserver(() => {
      if (!sheetRef.current?.dataset.moving) measure();
    });
    if (sheetRef.current) observer.observe(sheetRef.current);
    if (scrollRef.current?.firstElementChild) {
      observer.observe(scrollRef.current.firstElementChild);
    }

    return () => {
      observer.disconnect();
      cancelAnimationFrame(frameRef.current);
      cancelAnimationFrame(stretchFrameRef.current);
      cancelAnimationFrame(swipeFrameRef.current);
      document.documentElement.style.removeProperty(SHEET_PROGRESS_VARIABLE);
    };
  }, [measure, setProgress]);

  return {
    sheetRef,
    miniBarRef,
    scrollRef,
    miniArtRef,
    fullArtRef,
    headerRef,
    miniTextRef,
    miniTitleRef,
    miniProgressRef,
    miniPlayRef,
    open,
    close,
    measure,
    resetSwipe,
  };
};
