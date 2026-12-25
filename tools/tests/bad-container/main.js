// Test plugin for the checks (AGENTS.md 3.3, Containers): its view has a container for a moment
// and its plugin.json says minPecoFence 0.5.6. PecoFence 0.5.6 would show the view without what
// is in the container, so the run check must fail it; the static check reads no view.
pf.on("start", () => {
  pf.show({ rows: [{ style: { flexDirection: "row", gap: 8 }, children: [{ text: "left" }, { text: "right" }] }] });
  pf.show({ rows: [{ text: "plain" }] });
});
