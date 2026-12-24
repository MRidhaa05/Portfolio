import { beforeEach, describe, expect, it } from "vitest";
import { usePrayerMatStore } from "./prayerMat.store";

const mat = () => usePrayerMatStore.getState();
const spot = { x: 1, y: 0, z: 2, yaw: -0.4 };

describe("prayer mat", () => {
  beforeEach(() => usePrayerMatStore.setState({ phase: "home", spot: null, guide: { turn: 0, facing: false, clear: false } }));

  it("can only be laid down facing the qibla, where there is room", () => {
    mat().take();
    for (const [facing, clear] of [[false, true], [true, false]]) {
      mat().setGuide({ turn: 0, facing, clear });
      mat().lay(spot);
      expect(mat().phase).toBe("carried");
    }
    mat().setGuide({ turn: 0, facing: true, clear: true });
    mat().lay(spot);
    expect(mat()).toMatchObject({ phase: "laid", spot });
  });

  it("is folded up into your hands, then goes back on its table", () => {
    usePrayerMatStore.setState({ phase: "laid", spot });
    mat().foldUp();
    mat().folded();
    expect(mat()).toMatchObject({ phase: "carried", spot: null });
    mat().putBack();
    expect(mat().phase).toBe("home");
  });

  it("isn't left in mid-air when you stop walking around", () => {
    mat().take();
    mat().letGo();
    expect(mat().phase).toBe("home");
    usePrayerMatStore.setState({ phase: "folding", spot });
    mat().letGo();
    expect(mat()).toMatchObject({ phase: "laid", spot });
  });
});
