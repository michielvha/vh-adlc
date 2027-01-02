# Architecture diagram authoring

## Choose the view

Read the consuming repository instructions and the selected sources. Identify the audience, question and output directory. Ask for missing input when the question or destination cannot be determined. When enough evidence supports a partial view, render it and document the unresolved details.

Use a Markdown brief to record components, boundaries and directed relationships. Cite source paths and line numbers or named passages in supplied notes. Use these tables so reviewers can compare the brief with the editable cells.

| ID | Label | Parent ID | Status | Evidence |
| --- | --- | --- | --- | --- |

| ID | Source ID | Target ID | Label | Status | Evidence |
| --- | --- | --- | --- | --- | --- |

Use `documented` or `proposed` for depicted entries. Use an Unresolved section for missing information and leave those connections undrawn. A dependency can establish an association or order of operations. A traffic arrow needs evidence for the flow and its direction. Include ports and protocols that the source establishes. Limit the diagram to the subject the owner asked about.

For public documentation, `references/blog.md` (Diagrams in public guides and articles, with the image permission under Asset and quote integrity) decides when a page gets a diagram and in which format; only those rules apply here, not the article workflow around them. A small flow, a sequence or a CI handoff follows the same icon and outline rules below, with no provider asset when it shows no provider.

## Draw and inspect

Assign an icon to every component and named platform boundary before laying out
the diagram. Use the project's official mark for a tool or language and the
provider's native icon for a cloud service or resource. Give generic components
such as artifacts and runners a recognizable functional icon. Keep labels next
to the icons so the reader can identify each role.

Use the native cloud outline and provider mark for a cloud boundary. For AWS,
select the AWS Cloud group from the configured draw.io shape index. In an
emulator diagram, label that group as emulated and nest it in the runtime
boundary that hosts the emulator.

Author one uncompressed `mxfile` with a single `diagram` and `mxGraphModel`. Use the configured local copy of the [draw.io XML reference](https://github.com/jgraph/drawio-mcp/blob/310aa3c4826f86f401d11a23f0d691dca60be6d9/shared/xml-reference.md) when available. Use the brief IDs on primary cells. Place nested shapes under actual container cells with parent-relative coordinates. Use separate IDs for decorative shapes and labels. Connect edges to the primary component cells and put the connector label on the edge so it follows edits. Use the normal root layer cells with IDs `0` and `1`.

Plan a reading order and give connectors room for their labels at documentation width. When several paths share components, give the main path a clear lane and place retry, monitoring or recovery paths beside it. Use line patterns or labels so readers can distinguish the paths in grayscale. Use a visible legend or explicit text for proposed flows. Keep staged drafts in a separate working directory. Use AWS styles selected from the configured local shape index. For OCI, use the matching licensed shape from the configured draw.io library and embed its cells so the result opens locally. A compressed OCI library entry decodes from Base64 through raw deflate and URL decoding into an XML graph model. Bring over its visual cells with unique IDs and valid parent references. Keep its icon descendants under the corresponding component. Keep asset references local and self-contained for export.

## Verify and deliver locally

The host supplies Bun, `xmllint`, GNU coreutils `mv` with `--no-copy` and `--update=none-fail`, draw.io Desktop with a working graphical environment, a local XSD, and the selected provider assets. Use the installed skill's `skills/vh-adlc-diagram/scripts/export.ts` from the command line with these arguments.

```sh
bun <installed-skill>/scripts/export.ts \
  --diagram <working.drawio> --brief <working.md> --output <new-directory> \
  --drawio <absolute-local-drawio-executable> \
  --schema <local-xsd> --schema-sha256 <expected-sha256> \
  --asset <local-provider-input> --asset-sha256 <expected-sha256>
```

In the rendered preview, account for every component and named platform
boundary in the brief. Verify its icon and label are visible and recognizable.
Fix missing marks, missing outlines and unreadable icons before final export.

Supply each provider asset and its configured expected hash. Validate the local inputs before export. Render to an unused preview destination first. Inspect the rendered image at the intended embed width, using 900 pixels as a review width when none is specified. Trace the main path and each exception path in arrow order. Check whether a reader can associate each protocol label with its arrow and read the legend without zooming. If labels crowd or paths cross ambiguously, move the affected components, reroute the connectors and render again. Use the brief for secondary detail that does not need to appear on the canvas. Keep the requested relationships and their evidenced directions, protocols and ports visible. After review, run the same helper against the final new directory. Each destination must have an existing parent directory. The helper delivers `brief.md`, `architecture.drawio` and `architecture.svg` together. It reports a missing prerequisite, an export failure or an occupied destination. Use a different unused destination when retrying. Record the Desktop version and asset hashes if collecting verification evidence. Keep rendering local and report the three output paths and any unresolved aspects of the view.

The helper is the only way to write the final destination. If a preview or final export fails, leave that destination untouched. Keep the editable draft and brief in the working directory. If you can correct the cause, retry through the helper against a still-unused destination. Otherwise, report the exporter error and identify any saved drafts as working files. Never create the destination manually or copy an incomplete bundle into it.
