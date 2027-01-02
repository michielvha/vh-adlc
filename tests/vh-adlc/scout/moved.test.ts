import { describe, expect, test } from "bun:test";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { buildIndex } from "../../../plugins/vh-adlc/scripts/scout/project";

const ROOT = resolve(import.meta.dir, "../../.."), FOLDER = "docs/research/sources", INDEX = "docs/research/sources.md";

// Every heading of the old single-file list. Issues and documents link to some of them.
const ANCHORS = `yash-bhosales-ai-software-factory owain-lewis-on-reducing-agent-skills dive-deep-and-engineering-understanding
dillen-meijboom-and-henk-van-maanen-on-software-factories go-code-readability-for-coding-agents semantic-gravity-fields-sgf n8n-werk
acceptance-tests-at-spec-approval regression-tests-that-pass-against-the-original-defect linkedin-ai-visibility-checklist compound-engineering superpowers
aws-ai-dlc-workflows helixharness github-spec-kit openspec factory-and-the-droid-harness grok-build-projects-and-grok-bot sheprd software-factory-decision-queue
the-path-to-an-ai-native-sdlc uzi harnesstax property-based-testing-for-agent-authored-software original-discussion-and-related-articles
sources-and-examples-linked-from-loops-of-agony research-and-further-primary-references test-libraries-and-existing-project-standards local-pilot-and-follow-up
codewire github-pull-request-artifacts harness-native-software-factory-plugins related-tools-and-earlier-comparisons databricks-unity-ontology
recovered-sources-and-project-records sources-to-recover actor-ideas-for-workflow-reliability`.split(/\s+/);

describe("this repository's source records", () => {
  test("the index matches the records", () => { expect(buildIndex(ROOT, true)).toMatchObject({ status: "current", index: INDEX }); });

  test("every heading of the old list still has its anchor in the index", () => {
    const index = readFileSync(join(ROOT, INDEX), "utf8");
    expect(ANCHORS.filter(anchor => index.split(`<a id="${anchor}"></a>`).length !== 2)).toEqual([]);
  });

  test("every relative link in the index and the records leads to a file", () => {
    const files = [INDEX, ...readdirSync(join(ROOT, FOLDER)).map(name => `${FOLDER}/${name}`)];
    expect(files.length).toBeGreaterThan(31);
    const broken = files.flatMap(file => [...readFileSync(join(ROOT, file), "utf8").matchAll(/\]\((?!https?:)([^)#\s]*)(#[^)\s]*)?\)/g)]
      .filter(([, path]) => !path || !existsSync(resolve(ROOT, dirname(file), path))).map(([link]) => `${file}: ${link}`));
    expect(broken).toEqual([]);
  });
});
