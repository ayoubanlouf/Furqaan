import "@testing-library/jest-dom/vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import App from "../App";

const mockRecitersPayload = {
  reciters: [
    {
      id: 1,
      name: "Mishary Alafasy",
      letter: "M",
      moshaf: [
        {
          id: 10,
          name: "Hafs An Asim",
          server: "https://server8.mp3quran.net/afs/",
          surah_total: 2,
          surah_list: "1,18",
        },
      ],
    },
  ],
};

describe("Furqaan App", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => mockRecitersPayload,
      })
    );
  });

  it("renders Furqaan 3-column bento shell and loads reciters", async () => {
    render(<App />);
    expect(screen.getByText("Furqaan")).toBeInTheDocument();
    expect(screen.getByText("Your Library")).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText("Featured Reciters")).toBeInTheDocument();
      expect(screen.getAllByText("Mishary Alafasy").length).toBeGreaterThan(0);
    });
  });
});
