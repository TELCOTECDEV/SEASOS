import { render, screen } from "@testing-library/react";
import DocumentPreviewList from "./DocumentPreviewList";

describe("DocumentPreviewList", () => {
  it("renders empty state", () => {
    render(<DocumentPreviewList docs={[]} />);
    expect(screen.getByText("Aucun")).toBeInTheDocument();
  });

  it("renders badge and preview button for provided documents", () => {
    render(
      <DocumentPreviewList
        docs={[
          {
            _id: "doc-1",
            originalName: "rapport.jpg",
            mimeType: "image/jpeg",
            url: "http://localhost:5000/uploads/urgences/rapport.jpg",
            sizeHuman: "320 KB",
          },
        ]}
      />
    );

    expect(screen.getByText("IMAGE")).toBeInTheDocument();
    expect(screen.getByText("rapport.jpg")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Preview" })).toBeInTheDocument();
  });
});
