#[extends(ux-loop::FindingLog), domain(ux-loop::improvement-loop)]
system RaftPageFindings {
    /// R-0 files small text (14 declarations below 14 px in lab/raft.css), the raw colours of the
    /// commit mark (lab/raft.css:117) and the per-server hue (lab/raft.css:111, 115). R-1 fixes the
    /// commit mark with a test red on R-0 and green on R-1; the owner waives the hue (a colour per
    /// server is data, not a token); small text stays open at 7. R-2a adds an icon-only button with
    /// no name (lab/raft.html:125, rule button-name, every cell), filed S1; R-2b leaves the button
    /// out and its test passes again. Small text is still open at 6.
    scenario two-rounds {
        step file(
            id: "UXF-1",
            rule: "small-text",
