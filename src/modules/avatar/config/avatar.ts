/**
 * Your character: your own VRoid model (MRidhaa) at public/models/avatar.vrm.
 * Export a new one from VRoid Studio and replace the file to update it.
 */
export const AVATAR = {
  vrmUrl: "/models/avatar.vrm" as string,
  /**
   * "Animated" anime style applied to every material: hard two-tone cel shading,
   * flat ambient light and bold ink outlines, instead of the model's soft shading.
   */
  style: {
    toony: 0.96,
    /** Lower = more of the model is in shadow tone. */
    shadeShift: -0.15,
    /** 1 = completely flat ambient light, like a cartoon. */
    flatAmbient: 0.9,
    outlineWidth: 0.0022,
    hairOutlineWidth: 0.0012,
    outlineColor: "#1c1726",
  },
  /** Personal look applied on top of the VRM. */
  look: {
    /** Recolours every material whose name contains "HAIR". Use null to keep the model's own colour. */
    hairColor: null as string | null,
    /** Shadow colour for the hair (cel shading). */
    hairShade: "#a9aec8",
    /** Tint clothing materials by name (multiplied over their texture), e.g. { Tops: "#2f3658" }. */
    outfitTint: {} as Record<string, string>,
  },
  /**
   * Spring-bone physics from the VRM. Your current model's hair springs glitch in
   * the browser (strands fly off), so hair physics is off; clothes stay physical.
   */
  physics: { hair: false, clothes: true },
  /** The model is scaled so its eyes sit at this height (metres), matching the first-person camera. */
  eyeHeight: 1.6,
  /** Body sits this far behind the first-person camera so you don't see inside your neck. */
  firstPersonBackOffset: 0.1,
  /** Extra distance the body moves back as you look straight down (keeps the camera out of your chest). */
  firstPersonLookDownOffset: 0.22,
  /** How much the upper body leans with the camera's up/down look. */
  pitchFollow: 0.3,
  blinkEvery: [2.5, 5.5] as const,
} as const;

/** Name of the marker object between your avatar's eyes (see VrmAvatar). */
export const AVATAR_EYES = "avatar:eyes";
