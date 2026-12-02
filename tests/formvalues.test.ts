import { describe, expect, it } from "vitest";
import { parseSchedule, parseValues } from "@/lib/formvalues";

const form = (o: Record<string, string>) => (n: string) => (n in o ? o[n] : null);

describe("parseValues", () => {
  it("parses each field type and skips blanks", () => {
    const ms = [
      { id: "a", fieldType: "number" as const },
      { id: "b", fieldType: "yesno" as const },
      { id: "c", fieldType: "text" as const },
      { id: "d", fieldType: "stars" as const },
      { id: "e", fieldType: "richtext" as const },
    ];
    const v = parseValues(ms, form({ m_a: "12.5", m_b: "no", m_c: "  ", m_d: "4", m_e: "hello" }));
    expect(v).toEqual({ a: 12.5, b: false, d: 4, e: { text: "hello", assetIds: [] } });
  });

  it("collects sets and skips empty rows", () => {
    const v = parseValues(
      [{ id: "s", fieldType: "sets" }],
      form({ m_s_reps_0: "10", m_s_weight_0: "40", m_s_reps_1: "", m_s_weight_1: "", m_s_reps_2: "8", m_s_weight_2: "45" }),
    );
    expect(v).toEqual({ s: { sets: [{ reps: 10, weight: 40 }, { reps: 8, weight: 45 }] } });
  });

  it("reads an exercise's note and weight call, even with no sets", () => {
    const sets = [{ id: "s", fieldType: "sets" as const }];
    expect(parseValues(sets, form({ m_s_reps_0: "5", m_s_weight_0: "40", m_s_note: " dropped from 45 ", m_s_call: "down" }))).toEqual({
      s: { sets: [{ reps: 5, weight: 40 }], note: "dropped from 45", call: "down" },
    });
    expect(parseValues(sets, form({ m_s_reps_0: "", m_s_weight_0: "", m_s_note: "no trap bar", m_s_call: "" }))).toEqual({
      s: { sets: [], note: "no trap bar" },
    });
    expect(parseValues(sets, form({ m_s_reps_0: "", m_s_weight_0: "", m_s_note: "", m_s_call: "" }))).toEqual({});
  });

  it("passes unparseable numbers through so validation can complain", () => {
    expect(parseValues([{ id: "a", fieldType: "number" }], form({ m_a: "abc" })).a).toBeNaN();
  });
});

describe("parseSchedule", () => {
  it("keeps times typed next to Daily", () => {
    expect(parseSchedule("daily", "14:40")).toEqual({ count: 1, period: "day", times: ["14:40"] });
    expect(parseSchedule("", "07:30, 21:00")).toEqual({ count: 2, period: "day", times: ["07:30", "21:00"] });
  });
  it("rejects times that contradict the preset", () => {
    expect(parseSchedule("weekdays", "14:40")).toBe("invalid");
    expect(parseSchedule("times", "")).toBe("invalid");
  });
  it("still reads plain presets", () => {
    expect(parseSchedule("", "")).toBeNull();
    expect(parseSchedule("daily", "")).toEqual({ count: 1, period: "day" });
  });
});
