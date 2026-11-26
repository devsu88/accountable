import { render, screen } from "@testing-library/react";
import { Funnel } from "./Funnel";

const data = [
  { stage: "new" as const, value: 1000, count: 10 },
  { stage: "qualified" as const, value: 500, count: 6 },
  { stage: "proposal" as const, value: 250, count: 3 },
  { stage: "negotiation" as const, value: 200, count: 2 },
  { stage: "won" as const, value: 100, count: 1 },
];

describe("Funnel", () => {
  it("draws one section per stage", () => {
    render(<Funnel data={data} />);
    for (const d of data) expect(screen.getByTestId(`funnel-section-${d.stage}`)).toBeInTheDocument();
    expect(screen.getAllByTestId(/funnel-section-/)).toHaveLength(5);
  });

  it("makes each section as tall as its value, relative to the largest", () => {
    render(<Funnel data={data} height={200} />);
    const height = (stage: string) => Number(screen.getByTestId(`funnel-section-${stage}`).getAttribute("data-height"));
    expect(height("new")).toBe(200);
    expect(height("qualified")).toBe(100);
    expect(height("proposal")).toBe(50);
  });

  it("never shrinks a section out of sight", () => {
    render(
      <Funnel
        data={[
          { stage: "new", value: 100000, count: 1 },
          { stage: "won", value: 1, count: 1 },
        ]}
        height={200}
      />,
    );
    expect(Number(screen.getByTestId("funnel-section-won").getAttribute("data-height"))).toBeGreaterThanOrEqual(18);
  });

  it("labels the conversion from the stage before", () => {
    render(<Funnel data={data} />);
    expect(screen.getByText("10 deals")).toBeInTheDocument();
    expect(screen.getByText("50% of New")).toBeInTheDocument();
    expect(screen.getByText("50% of Qualified")).toBeInTheDocument();
    expect(screen.getByText("80% of Proposal")).toBeInTheDocument();
    expect(screen.getByText("50% of Negotiation")).toBeInTheDocument();
  });

  it("gives screen readers a text summary", () => {
    render(<Funnel data={data} />);
    expect(screen.getByRole("img")).toHaveAccessibleName(/New: 10 deals, \$1,000/);
  });
});
