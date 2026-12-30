/**
 * Infinite randomized XYZ jumpscare director.
 * Every scare generates a fresh combination of attack variant, Z-plane motion curve,
 * XY entry/exit coordinates, mirror flip, roll twist, spin angle, and screen-edge claw grab points.
 */
export type ScareVariant = "sprint-sides" | "sprint-twist" | "ceiling-drop" | "wall-crawl" | "head-toss";
export type ScareCurve = "straight" | "arc-left" | "arc-right" | "pendulum" | "creep-snap";

export type ScarePlan = {
  variant: ScareVariant;
  curve: ScareCurve;
  /** Starting XY offset in % of viewport (relative to center). */
  entryX: number;
  entryY: number;
  /** Ending XY offset right as it blows past the lens. */
  endX: number;
  endY: number;
  /** Lateral curve magnitude in % of viewport. */
  arcBow: number;
  /** Horizontal flip (1 or -1) for extra variety. */
  flipX: 1 | -1;
  /** Which side a wall-crawl comes from (-1 left wall, 1 right wall). */
  wallSide: -1 | 1;
  /** Camera roll twist magnitude (deg) used in sprint-twist and subtle impact tilt. */
  twistDeg: number;
  /** Total rotation spin (deg) for the hurled detached head. */
  spinDeg: number;
  /** Randomized claw grab positions (% along each screen edge). */
  grabA: number;
  grabB: number;
  grabTiltA: number;
  grabTiltB: number;
  /** Slight speed factor (0.72..0.90 of SCARE_MS) so the charge slams violently fast into the lens. */
  rushFrac: number;
  /** Seeded shake phase so every tremor feels unique. */
  shakePhase: number;
};

const VARIANTS: ScareVariant[] = ["sprint-sides", "sprint-twist", "ceiling-drop", "wall-crawl", "head-toss"];
const CURVES: ScareCurve[] = ["straight", "arc-left", "arc-right", "pendulum", "creep-snap"];

const rand = (min: number, max: number) => min + Math.random() * (max - min);
const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)]!;

/** Create a brand-new unique ScarePlan with gravity-respecting entry coordinates per variant. */
export function buildScarePlan(): ScarePlan {
  const variant = pick(VARIANTS);
  const curve = pick(CURVES);
  const flipX: 1 | -1 = Math.random() < 0.5 ? 1 : -1;
  const wallSide: -1 | 1 = Math.random() < 0.5 ? -1 : 1;
  const sign = Math.random() < 0.5 ? -1 : 1;

  let entryX = rand(-42, 42);
  let entryY = rand(-22, 34);
  if (variant === "ceiling-drop") {
    entryX = rand(-46, 46);
    entryY = rand(-66, -42);
  } else if (variant === "wall-crawl") {
    entryX = wallSide * rand(50, 68);
    entryY = rand(-36, 36);
  } else if (variant === "head-toss") {
    entryX = rand(-48, 48);
    entryY = rand(-44, 38);
  } else if (variant === "sprint-sides" || variant === "sprint-twist") {
    // Allow creeping up from low bottom or diagonals too
    entryX = rand(-38, 38);
    entryY = rand(-18, 46);
  }

  return {
    variant,
    curve,
    entryX,
    entryY,
    endX: rand(-10, 10),
    endY: rand(-10, 8),
    arcBow: rand(14, 34) * (curve === "arc-left" ? -1 : curve === "arc-right" ? 1 : sign),
    flipX,
    wallSide,
    twistDeg: rand(16, 34) * sign,
    spinDeg: rand(300, 620) * sign,
    grabA: rand(18, 82),
    grabB: rand(18, 82),
    grabTiltA: rand(-16, 16),
    grabTiltB: rand(-16, 16),
    rushFrac: rand(0.72, 0.88),
    shakePhase: rand(0, Math.PI * 2),
  };
}

/**
 * Evaluate the monster's normalized XYZ state at progress p in [0, 1].
 * Z maps exponentially into `scale` so the monster starts tiny in deep darkness and explodes past the lens.
 */
export function sampleScareMotion(plan: ScarePlan, rawP: number) {
  const p = Math.max(0, Math.min(1, rawP));
  // Remap so the rush slams into the camera slightly early, leaving a split-second violent blow-through fade
  const u = Math.min(1, p / plan.rushFrac);

  // Depth progress along Z (0 = deep far away, 1 = slamming through the lens)
  let z: number;
  if (plan.curve === "creep-snap") {
    // Sneaky slow crawl for the first 24%, then blistering hyperspeed snap straight at the player
    z = u < 0.24 ? (u / 0.24) * 0.14 : 0.14 + Math.pow((u - 0.24) / 0.76, 1.55) * 0.86;
  } else {
    z = Math.pow(u, 1.68);
  }

  // Base XY interpolation from entry edge to impact center
  let x = plan.entryX + (plan.endX - plan.entryX) * z;
  let y = plan.entryY + (plan.endY - plan.entryY) * z;

  // Apply curved XY deviation along the Z approach
  const env = Math.sin(u * Math.PI);
  if (plan.curve === "arc-left" || plan.curve === "arc-right") {
    x += env * plan.arcBow;
    y -= env * Math.abs(plan.arcBow) * 0.22;
  } else if (plan.curve === "pendulum") {
    x += Math.sin(u * Math.PI * 3.2) * env * Math.abs(plan.arcBow) * 0.9;
    y += Math.abs(Math.cos(u * Math.PI * 3.2)) * env * -6;
  }

  // Running stride bob on sprint variants
  const isSprint = plan.variant === "sprint-sides" || plan.variant === "sprint-twist";
  if (isSprint) {
    y += Math.sin(u * Math.PI * 6.5) * (2.6 + z * 2.4);
  }

  // Aggressive exponential scale for strong Z-plane rushing speed
  let scale = plan.variant === "head-toss"
    ? 0.16 + Math.pow(z, 1.35) * 2.65
    : 0.24 + Math.pow(z, 1.45) * 2.85;
  if (p > plan.rushFrac) {
    // Blow straight past the camera lens
    const tail = (p - plan.rushFrac) / (1 - plan.rushFrac);
    scale += tail * 1.45;
  }

  // Rotation respects gravity/orientation for each variant
  let rotate = 0;
  if (plan.variant === "ceiling-drop") {
    rotate = 180 + Math.sin(u * Math.PI * 2.4) * 14 * (1 - z * 0.5);
  } else if (plan.variant === "wall-crawl") {
    // Face inward from whichever side wall it crawls along
    rotate = plan.wallSide === -1 ? 90 : -90;
    rotate += Math.sin(u * Math.PI * 5) * 5;
  } else if (plan.variant === "head-toss") {
    rotate = u * plan.spinDeg;
  } else if (plan.variant === "sprint-twist") {
    // Twist hard once it grabs the top/bottom borders
    const grip = Math.max(0, (p - 0.34) / 0.48);
    rotate = Math.min(1, grip) * plan.twistDeg * 0.7;
  } else {
    rotate = Math.sin(u * Math.PI * 4) * 4;
  }

  // Opacity: emerges out of darkness, peaks blazing bright, fades as it flies through the lens
  const opacity = p < 0.06
    ? 0.2 + (p / 0.06) * 0.8
    : p > 0.84
      ? Math.max(0, 1 - (p - 0.84) / 0.16)
      : 1;

  // Screen-edge grab intensity (claws slam onto the edges right as the monster arrives!)
  const grab = p < 0.28
    ? 0
    : p < 0.46
      ? (p - 0.28) / 0.18
      : p > 0.86
        ? Math.max(0, 1 - (p - 0.86) / 0.14)
        : 1;

  // Whole-camera twist/shake (for sprint-twist and grab impact)
  const shakeEnv = z * (p < 0.9 ? 1 : (1 - p) / 0.1);
  const shakeX = Math.sin(p * 78 + plan.shakePhase) * 1.4 * shakeEnv * grab;
  const shakeY = Math.cos(p * 64 + plan.shakePhase * 1.3) * 1.4 * shakeEnv * grab;
  const stageTwist = plan.variant === "sprint-twist"
    ? Math.pow(grab, 0.85) * plan.twistDeg * Math.sin(Math.min(1, p * 1.15) * Math.PI * 0.65)
    : shakeX * 0.55;

  // Keep the monster razor-sharp even when slammed right up against the lens; export live skeletal motion channels.
  const blur = 0;
  const brightness = 0.72 + z * 0.62;
  const jawOpen = 0.25 + 0.75 * Math.min(1, z * 1.15 + Math.abs(Math.sin(u * Math.PI * 5.5)) * 0.22);
  const stride = isSprint ? Math.sin(u * Math.PI * 13) : Math.sin(u * Math.PI * 9) * 0.55;
  const lungeSpread = u >= 0.44 ? Math.min(1, (u - 0.44) / 0.25) : 0;
  const hairWhip = Math.sin(p * 42 + plan.shakePhase) * (4 + z * 10);

  return { x, y, z, scale, rotate, opacity, grab, shakeX, shakeY, stageTwist, blur, brightness, u, jawOpen, stride, lungeSpread, hairWhip };
}
