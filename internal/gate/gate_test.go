package gate

import (
	"slices"
	"strings"
	"testing"

	"github.com/michielvha/vh-adlc/internal/doc"
	"github.com/michielvha/vh-adlc/internal/gitcmd"
	"github.com/michielvha/vh-adlc/internal/report"
	"github.com/michielvha/vh-adlc/internal/rules"
	"github.com/michielvha/vh-adlc/internal/testrepo"
)

const revision = "e4d58d2cd69bd42f1efacf91dfdd3f01a24e134a"

const (
	ac1 = testrepo.AC1
	ac2 = testrepo.AC2
)

func implRecords(lines ...string) string { return strings.Join(lines, "\n") }

var (
	rec    = testrepo.Record
	allMet = testrepo.AllMet
)

type fixture struct {
	*testrepo.Feature
	t *testing.T
	r *rules.Rules
}

func wrap(t *testing.T, f *testrepo.Feature) *fixture {
	t.Helper()
	r, err := rules.Parse([]byte(testrepo.Standard()))
	if err != nil {
		t.Fatal(err)
	}
	return &fixture{Feature: f, t: t, r: r}
}

func planned(t *testing.T) *fixture {
	t.Helper()
	return plannedFrom(t, testrepo.File("docs/conforming.md"))
}

func plannedFrom(t *testing.T, text string) *fixture { return wrap(t, testrepo.Planned(t, text)) }

func complete(t *testing.T) *fixture { return wrap(t, testrepo.Complete(t)) }

func (f *fixture) gate(target string) (*Data, []report.Finding, report.Result) {
	f.t.Helper()
	g := gitcmd.Git{Dir: f.Dir, Env: testrepo.Env(f.Home)}
	d := doc.Parse(testrepo.FeaturePath, []byte(f.Text), f.r)
	if len(d.Shape) > 0 {
		f.t.Fatalf("fixture is malformed: %+v", d.Shape)
	}
	data, findings, result, err := Evaluate(f.t.Context(), g, d, target, revision)
	if err != nil {
		f.t.Fatalf("Evaluate: %v", err)
	}
	return data, findings, result
}

func expect(t *testing.T, f *fixture, target string, failing ...string) *Data {
	t.Helper()
	data, findings, result := f.gate(target)
	wantResult := report.Pass
	if len(failing) > 0 {
		wantResult = report.Fail
	}
	if result != wantResult || !slices.Equal(data.Failing, failing) {
		t.Fatalf("gate %s: result %q, failing %q; want %q; findings %+v", target, result, data.Failing, failing, findings)
	}
	for _, c := range failing {
		if !slices.ContainsFunc(findings, func(x report.Finding) bool { return x.Code == c }) {
			t.Fatalf("no finding with code %s: %+v", c, findings)
		}
	}
	return data
}

func TestPlannedGate(t *testing.T) {
	data := expect(t, planned(t), "planned")
	if data.Transition != "allowed" || data.Current != "draft" || data.Line != "vh-adlc gate planned: pass (rules 1, docs e4d58d2)" {
		t.Fatalf("data = %+v", data)
	}
	cases := map[string]func(f *fixture){
		"no_open_questions": func(f *fixture) { f.Edit("## Open Questions\n\nNone.\n", "## Open Questions\n\n### Q1: Which?\n") },
		"spec_review_fresh": func(f *fixture) {
			f.Write("src/drift.go", "package a\n")
			f.Commit("drift")
			f.Git("push", "-q", "origin", "main")
			f.Git("reset", "-q", "--hard", "HEAD~1")
		},
		"spec_review_clean": func(f *fixture) {
			f.Row("R-2", rules.KindSpec, f.X, "fable", "procedural", "Review.", "FINDING: F-01\nKIND: factual\nSEVERITY: blocking\nWHERE: Design\nEVIDENCE: x\nPROPOSAL: y")
		},
		"accepted": func(f *fixture) {
			f.Edit("| 2026-01-01 | R-1 | spec | `"+f.X+"` | n/a | n/a | accepted by owner |\n", "")
		},
		"on_feature_branch_if_set": func(f *fixture) { f.Edit("status: draft", "status: draft\nbranch: feat") },
	}
	for cond, mutate := range cases {
		t.Run(cond, func(t *testing.T) {
			f := planned(t)
			mutate(f)
			expect(t, f, "planned", cond)
		})
	}
	t.Run("test_plan_complete", func(t *testing.T) {
		text := strings.Replace(testrepo.File("docs/conforming.md"), "| AC-02 | A written manual procedure |\n", "", 1)
		expect(t, plannedFrom(t, text), "planned", "test_plan_complete")
	})
	t.Run("several failures, in gate order", func(t *testing.T) {
		f := planned(t)
		cases["accepted"](f)
		cases["no_open_questions"](f)
		data := expect(t, f, "planned", "no_open_questions", "accepted")
		if data.Line != "vh-adlc gate planned: fail (no_open_questions, accepted; rules 1, docs e4d58d2)" {
			t.Fatalf("line = %q", data.Line)
		}
	})
	t.Run("a changed baseline breaks freshness and acceptance", func(t *testing.T) {
		f := planned(t)
		f.Edit(ac2, "The second, revised end state.")
		f.Commit("revise")
		expect(t, f, "planned", "spec_review_fresh", "accepted")
	})
}

// TestDirtyAcceptance covers an acceptance recorded against uncommitted work.
// Its baseline still equals the one at the named commit, so only the +dirty
// marker separates it from a valid acceptance.
func TestDirtyAcceptance(t *testing.T) {
	f := planned(t)
	accepted := "`" + f.X + "` | n/a | n/a | accepted by owner |"
	f.Edit(accepted, strings.Replace(accepted, f.X, f.X+"+dirty", 1))
	expect(t, f, "planned", "accepted")
	_, findings, _ := f.gate("planned")
	if !slices.ContainsFunc(findings, func(x report.Finding) bool {
		return x.Code == "accepted" && strings.Contains(x.Message, "uncommitted work") && strings.Contains(x.Message, f.X+"+dirty")
	}) {
		t.Fatalf("no finding names the uncommitted target: %+v", findings)
	}
	t.Run("a later acceptance of the commit passes", func(t *testing.T) {
		f.Row("R-1", rules.KindSpec, f.X, "n/a", "n/a", "accepted by owner", "")
		expect(t, f, "planned")
	})
}

// TestAcceptanceOfDirtyReview covers an acceptance of a commit whose named
// review read uncommitted work. A later clean review keeps the freshness and
// cleanliness conditions satisfied, so only accepted can refuse it.
func TestAcceptanceOfDirtyReview(t *testing.T) {
	f := planned(t)
	reviewed := "`" + f.X + "` | fable |"
	f.Edit(reviewed, strings.Replace(reviewed, f.X, f.X+"+dirty", 1))
	f.Row("R-2", rules.KindSpec, f.X, "fable", "procedural", "Review.", "NO FINDINGS")
	expect(t, f, "planned", "accepted")
	_, findings, _ := f.gate("planned")
	want := "the acceptance names R-1, which reviewed uncommitted work (`" + f.X + "+dirty`); review and accept a commit"
	if !slices.ContainsFunc(findings, func(x report.Finding) bool { return x.Code == "accepted" && x.Message == want }) {
		t.Fatalf("no finding reads %q: %+v", want, findings)
	}
	t.Run("a later acceptance of the clean review passes", func(t *testing.T) {
		f.Row("R-2", rules.KindSpec, f.X, "n/a", "n/a", "accepted by owner", "")
		expect(t, f, "planned")
	})
}

func TestInProgressGate(t *testing.T) {
	f := planned(t)
	f.Edit("status: draft", "status: planned")
	expect(t, f, "in-progress")
	t.Run("tasks_populated", func(t *testing.T) {
		f := planned(t)
		f.Edit("status: draft", "status: planned")
		f.Edit("- [ ] T1 `src/a_test.go` - the failing test; fails because there is no code (AC-01)\n", "")
		f.Edit("- [ ] T2 `src/a.go` - the change; T1 passes (AC-01,\n      AC-02)\n", "")
		expect(t, f, "in-progress", "tasks_populated")
	})
}

func TestCompleteGate(t *testing.T) {
	expect(t, complete(t), "complete")
	cases := map[string]func(f *fixture){
		"all_met": func(f *fixture) {
			f.Edit("- [x] AC-02: The second end state.\n      Evidence: manual, abc1234, passed, none\n", "- [ ] AC-02: The second end state.\n")
		},
		"impl_review_fresh": func(f *fixture) {
			f.Write("src/a.go", "package a // after review\n")
			f.Commit("late change")
		},
		"impl_review_clean": func(f *fixture) {
			f.Row("R-3", rules.KindImplementation, f.Git("rev-parse", "--short=7", "HEAD"), "fable", "procedural", "Review.", implRecords(rec("AC-01", ac1, "met")))
		},
		"feature_tree_clean": func(f *fixture) { f.Write("src/wip.go", "package a\n") },
	}
	for cond, mutate := range cases {
		t.Run(cond, func(t *testing.T) {
			f := complete(t)
			mutate(f)
			expect(t, f, "complete", cond)
		})
	}
}

func TestImplReviewClean(t *testing.T) {
	head := func(f *fixture) string { return f.Head() }
	tests := []struct {
		name    string
		records string
		mutate  func(f *fixture)
		clean   bool
	}{
		{"all met", allMet, nil, true},
		{"missing record", implRecords(rec("AC-01", ac1, "met")), nil, false},
		{"extra record", allMet + "\n" + rec("AC-03", "Extra.", "met"), nil, false},
		{"duplicate record", allMet + "\n" + rec("AC-02", ac2, "met"), nil, false},
		{"changed text", implRecords(rec("AC-01", ac1, "met"), rec("AC-02", "The second state.", "met")), nil, false},
		{"text folds", implRecords(rec("AC-01", "The   first end state,  wrapped onto a second line.", "met"), rec("AC-02", ac2, "met")), nil, true},
		{"text wrapped as in the document", implRecords("CRITERION: AC-01 The first end state,\n      wrapped onto a second line.\nVERDICT: met\nEVIDENCE: observed\n", rec("AC-02", ac2, "met")), nil, true},
		{"wrapped text that differs", implRecords("CRITERION: AC-01 The first end state,\n      changed on a second line.\nVERDICT: met\nEVIDENCE: observed\n", rec("AC-02", ac2, "met")), nil, false},
		{"wrapped text without a verdict", implRecords("CRITERION: AC-01 The first end state,\n      wrapped onto a second line.\nEVIDENCE: observed\n", rec("AC-02", ac2, "met")), nil, false},
		{"not met", implRecords(rec("AC-01", ac1, "met"), rec("AC-02", ac2, "not met")), nil, false},
		{"not verified with a residual", implRecords(rec("AC-01", ac1, "met"), rec("AC-02", ac2, "not verified")), func(f *fixture) {
			f.Edit("- [x] AC-02: The second end state.\n      Evidence: manual, abc1234, passed, none\n", "- [ ] AC-02: The second end state.\n      Residual: #12\n")
		}, true},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			f := complete(t)
			if tt.mutate != nil {
				tt.mutate(f)
			}
			f.Row("R-3", rules.KindImplementation, head(f), "fable", "procedural", "Review.", tt.records)
			data, _, _ := f.gate("complete")
			if got := !slices.Contains(data.Failing, "impl_review_clean"); got != tt.clean {
				t.Fatalf("impl_review_clean holds = %v, want %v; failing %q", got, tt.clean, data.Failing)
			}
		})
	}
}

func TestSpecReviewClean(t *testing.T) {
	finding := func(sev string) string {
		return "FINDING: F-01\nKIND: factual\nSEVERITY: " + sev + "\nWHERE: Design\nEVIDENCE: x\nPROPOSAL: y"
	}
	for records, clean := range map[string]bool{
		"NO FINDINGS":                           true,
		finding("nit"):                          true,
		finding("should-fix"):                   true,
		finding("blocking"):                     false,
		"Looks fine.":                           false,
		finding("nit") + "\n\nNO FINDINGS":      false,
		"FINDING: F-01\nKIND: factual\n":        false,
		finding("nit") + "\n" + "SEVERITY: nit": false,
	} {
		f := planned(t)
		f.Row("R-2", rules.KindSpec, f.X, "fable", "procedural", "Review.", records)
		data, _, _ := f.gate("planned")
		if got := !slices.Contains(data.Failing, "spec_review_clean"); got != clean {
			t.Errorf("records %q: clean = %v, want %v", records, got, clean)
		}
	}
}

func TestTransitions(t *testing.T) {
	t.Run("not allowed, no gate", func(t *testing.T) {
		data, findings, result := planned(t).gate("archived")
		if result != report.Fail || data.Transition != "not-allowed" || len(data.Failing) != 0 {
			t.Fatalf("data %+v, result %q", data, result)
		}
		if !slices.ContainsFunc(findings, func(x report.Finding) bool { return x.Code == report.CodeTransitionNotAllowed }) {
			t.Fatalf("findings = %+v", findings)
		}
		if data.Line != "vh-adlc gate archived: fail (transition-not-allowed; rules 1, docs e4d58d2)" {
			t.Fatalf("line = %q", data.Line)
		}
	})
	t.Run("not allowed, with a gate", func(t *testing.T) {
		data, _, result := planned(t).gate("complete")
		if result != report.Fail || data.Transition != "not-allowed" || !slices.Contains(data.Failing, "all_met") {
			t.Fatalf("data %+v, result %q", data, result)
		}
		if !strings.HasPrefix(data.Line, "vh-adlc gate complete: fail (transition-not-allowed, ") {
			t.Fatalf("line = %q", data.Line)
		}
	})
	t.Run("re-check", func(t *testing.T) {
		f := complete(t)
		f.Edit("status: in-progress", "status: complete")
		data := expect(t, f, "complete")
		if data.Transition != "re-check" {
			t.Fatalf("transition = %q", data.Transition)
		}
	})
	t.Run("allowed without a gate", func(t *testing.T) {
		data, _, result := planned(t).gate("parked")
		if result != report.Pass || data.Transition != "allowed" {
			t.Fatalf("data %+v, result %q", data, result)
		}
	})
}

// TestSharedConditionsOnEveryTarget fails each condition the planned gate
// shares with the in-progress and complete gates alone on those targets too.
func TestSharedConditionsOnEveryTarget(t *testing.T) {
	noRow := strings.Replace(testrepo.File("docs/conforming.md"), "| AC-02 | A written manual procedure |\n", "", 1)
	question := func(f *fixture) { f.Edit("## Open Questions\n\nNone.\n", "## Open Questions\n\n### Q1: Which?\n") }
	blocking := func(f *fixture) {
		f.Row("R-3", rules.KindSpec, f.Head(), "fable", "procedural", "Review.", testrepo.Blocking)
	}
	unaccept := func(f *fixture) {
		f.Edit("| 2026-01-01 | R-1 | spec | `"+f.X+"` | n/a | n/a | accepted by owner |\n", "")
	}
	inProgress := func(t *testing.T, text string) *fixture {
		f := plannedFrom(t, text)
		f.Edit("status: draft", "status: planned")
		return f
	}
	targets := []struct {
		target string
		build  func(t *testing.T, text string) *fixture
		cases  map[string]func(f *fixture)
	}{
		{"in-progress", inProgress, map[string]func(f *fixture){
			"no_open_questions":  question,
			"spec_review_clean":  blocking,
			"accepted":           unaccept,
			"test_plan_complete": nil,
			"spec_review_fresh": func(f *fixture) {
				f.Write("src/drift.go", "package a\n")
				f.Commit("drift")
				f.Git("push", "-q", "origin", "main")
				f.Git("reset", "-q", "--hard", "HEAD~1")
			},
			"on_feature_branch_if_set": func(f *fixture) { f.Edit("status: planned", "status: planned\nbranch: feat") },
		}},
		{"complete", func(t *testing.T, text string) *fixture { return wrap(t, testrepo.CompleteFrom(t, text)) }, map[string]func(f *fixture){
			"no_open_questions":  question,
			"spec_review_clean":  blocking,
			"accepted":           unaccept,
			"test_plan_complete": nil,
			"spec_review_fresh": func(f *fixture) {
				f.Git("switch", "-q", "main")
				f.Write("src/drift.go", "package a\n")
				f.Commit("drift")
				f.Git("push", "-q", "origin", "main")
				f.Git("switch", "-q", "feat")
			},
			"on_feature_branch_if_set": func(f *fixture) { f.Git("switch", "-q", "-c", "other") },
		}},
	}
	for _, tg := range targets {
		for cond, mutate := range tg.cases {
			t.Run(tg.target+"/"+cond, func(t *testing.T) {
				var f *fixture
				if mutate == nil {
					f = tg.build(t, noRow)
				} else {
					f = tg.build(t, testrepo.File("docs/conforming.md"))
					mutate(f)
				}
				expect(t, f, tg.target, cond)
			})
		}
	}
}

// reason returns the message of the condition's finding.
func (f *fixture) reason(target, cond string) string {
	f.t.Helper()
	_, findings, _ := f.gate(target)
	i := slices.IndexFunc(findings, func(x report.Finding) bool { return x.Code == cond })
	if i < 0 {
		f.t.Fatalf("no %s finding: %+v", cond, findings)
	}
	return findings[i].Message
}

// TestRecordsDefineNothing covers stored records that quote the document. They
// are kept byte for byte, so a quoted line may not count as document text.
func TestRecordsDefineNothing(t *testing.T) {
	for name, quote := range map[string]string{
		"criterion":         "- [ ] AC-02: The second end state.",
		"task":              "- [ ] T9 `src/b.go` - not a task of this document (AC-01)",
		"level-one heading": "# TODO remove this",
		"lower heading":     "### Scope",
	} {
		t.Run(name, func(t *testing.T) {
			f := complete(t)
			before := doc.Parse(testrepo.FeaturePath, []byte(f.Text), f.r)
			f.Edit("EVIDENCE: observed\n\nCRITERION: AC-02", "EVIDENCE: the file says\n"+quote+"\n\nCRITERION: AC-02")
			f.Commit("quote")
			expect(t, f, "complete")
			after := doc.Parse(testrepo.FeaturePath, []byte(f.Text), f.r)
			if len(after.Criteria) != len(before.Criteria) || len(after.Tasks) != len(before.Tasks) {
				t.Fatalf("criteria %+v, tasks %+v", after.Criteria, after.Tasks)
			}
		})
	}
}

// TestBlockingFindingBelowAQuotedHeading covers a blocking finding stored
// below a line of evidence that quotes a heading. Whatever the heading, the
// finding must not be lost without the gate saying so.
func TestBlockingFindingBelowAQuotedHeading(t *testing.T) {
	for quote, why := range map[string]string{
		"# TODO remove this": "has a blocking finding",
		"### Notes":          "has a blocking finding",
		"## Notes":           "below it is another record",
		"## Sources":         "below it is another record",
		"### R-99":           "### R-99 on line",
		"### R-0":            "### R-0 on line", // only an acceptance row names it
		"### R-1":            "### R-1 stands on line",
		"### R-2":            "### R-2 stands on line",
	} {
		t.Run(quote, func(t *testing.T) {
			f := planned(t)
			f.Row("R-0", rules.KindSpec, f.X, "n/a", "n/a", "accepted by owner", "")
			f.Row("R-2", rules.KindSpec, f.X, "fable", "procedural", "Review.", "FINDING: F-01\nSEVERITY: nit\nEVIDENCE: the file says\n"+quote+"\n\nFINDING: F-02\nSEVERITY: blocking")
			// A repeated heading leaves the review above it in doubt too, so
			// accepted may fail as well.
			if _, _, result := f.gate("planned"); result != report.Fail {
				t.Fatalf("result = %s", result)
			}
			if got := f.reason("planned", "spec_review_clean"); !strings.Contains(got, why) {
				t.Fatalf("reason = %q, want %q in it", got, why)
			}
		})
	}
	t.Run("in an implementation review", func(t *testing.T) {
		f := complete(t)
		f.Edit("EVIDENCE: observed\n\nCRITERION: AC-02", "EVIDENCE: the file says\n## Notes\n\nCRITERION: AC-02")
		f.Commit("quote")
		expect(t, f, "complete", "impl_review_clean")
		if got := f.reason("complete", "impl_review_clean"); !strings.Contains(got, "below it is another record") {
			t.Fatalf("reason = %q", got)
		}
	})
	t.Run("NO FINDINGS below a quoted heading", func(t *testing.T) {
		f := planned(t)
		f.Row("R-2", rules.KindSpec, f.X, "fable", "procedural", "Review.", "FINDING: F-01\nSEVERITY: nit\n## Notes\n\nNO FINDINGS")
		expect(t, f, "planned", "spec_review_clean")
	})
	t.Run("a section after the reviews is no doubt", func(t *testing.T) {
		f := planned(t)
		f.Text += "\n## Sources\n\n- A page that was read.\n"
		f.Write(testrepo.FeaturePath, f.Text)
		expect(t, f, "planned")
	})
}

// TestSymbolicCommitCellIsNeverCurrent covers a Commit cell that moves with the
// work, so the changed text would always look reviewed and accepted.
func TestSymbolicCommitCellIsNeverCurrent(t *testing.T) {
	for cell, why := range map[string]string{
		"HEAD":    "is not a commit ID",
		"main":    "is not a commit ID",
		"abcdef1": "is also the name of a branch or tag",
		"0000000": "does not exist in this repository",
	} {
		t.Run(cell, func(t *testing.T) {
			f := planned(t)
			f.Text = strings.ReplaceAll(f.Text, "`"+f.X+"`", "`"+cell+"`")
			f.Edit(ac2, "The second end state, now doubled in scope.")
			f.Commit("revise")
			if cell == "abcdef1" {
				f.Git("branch", cell)
			}
			expect(t, f, "planned", "spec_review_fresh", "accepted")
			if got := f.reason("planned", "accepted"); !strings.Contains(got, why) {
				t.Fatalf("reason = %q, want %q in it", got, why)
			}
		})
	}
}

// TestAcceptedReviewNamesACommit covers a review row with a moving Commit cell
// under the pinned gates, which do not check spec freshness: accepted is the
// only condition that reads the row.
func TestAcceptedReviewNamesACommit(t *testing.T) {
	also := "is also the name of a branch or tag"
	tests := []struct {
		name, cell string // an empty cell is the reviewed commit's own short ID
		ref        func(f *fixture)
		why        string
	}{
		{"HEAD", "HEAD", nil, "whose commit HEAD is not a commit ID"},
		{"a branch", "abcdef1", func(f *fixture) { f.Git("branch", "abcdef1") }, also},
		{"a tag on a blob", "abcdef1", func(f *fixture) { f.Git("tag", "abcdef1", "HEAD:src/a.go") }, also},
		{"a branch named after its own commit", "", func(f *fixture) { f.Git("branch", f.X, f.X) }, also},
		{"a remote branch", "", func(f *fixture) { f.Git("push", "-q", "origin", f.X+":refs/heads/"+f.X) }, also},
		{"a branch below that name", "", func(f *fixture) { f.Git("branch", f.X+"/work") }, ""},
		// An old commit that is gone; the accepted one exists.
		{"a missing commit", "0000000", nil, ""},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			f := planned(t)
			f.r.Gates["planned"] = slices.DeleteFunc(slices.Clone(f.r.Gates["planned"]), func(c string) bool { return c == "spec_review_fresh" })
			full := f.Git("rev-parse", f.X)
			accepted := "`" + f.X + "` | n/a |"
			f.Edit(accepted, strings.Replace(accepted, f.X, full, 1))
			if tt.cell != "" {
				reviewed := "`" + f.X + "` | fable |"
				f.Edit(reviewed, strings.Replace(reviewed, f.X, tt.cell, 1))
			}
			if tt.ref != nil {
				tt.ref(f)
			}
			if tt.why == "" {
				expect(t, f, "planned")
				return
			}
			expect(t, f, "planned", "accepted")
			if got := f.reason("planned", "accepted"); !strings.Contains(got, tt.why) {
				t.Fatalf("reason = %q, want %q in it", got, tt.why)
			}
		})
	}
}

// TestNewerAcceptanceDecides covers acceptance rows listed newest first. The
// document holds the text of the older acceptance, which must not count.
func TestNewerAcceptanceDecides(t *testing.T) {
	header := "| --- | --- | --- | --- | --- | --- | --- |\n"
	row := func(id, commit, model, isolation, outcome string) string {
		return "| 2026-01-02 | " + id + " | spec | `" + commit + "` | " + model + " | " + isolation + " | " + outcome + " |\n"
	}
	newer := func(f *fixture, id, commit string) {
		f.Edit(header, header+row(id, commit, "n/a", "n/a", "accepted by owner"))
	}
	t.Run("of a revision that was reverted", func(t *testing.T) {
		f := planned(t)
		f.Edit(ac2, "The second end state, revised.")
		revised := f.Commit("revise")[:7]
		f.Edit("The second end state, revised.", ac2)
		newer(f, "R-2", revised)
		f.Edit(header, header+row("R-2", f.X, "fable", "procedural", "Review."))
		f.Text += "\n### R-2\n\nNO FINDINGS\n"
		f.Write(testrepo.FeaturePath, f.Text)
		f.Commit("revert")
		expect(t, f, "planned", "accepted")
	})
	t.Run("of uncommitted work", func(t *testing.T) {
		f := planned(t)
		newer(f, "R-2", f.X+"+dirty")
		f.Edit(header, header+row("R-2", f.X, "fable", "procedural", "Review."))
		f.Text += "\n### R-2\n\nNO FINDINGS\n"
		f.Write(testrepo.FeaturePath, f.Text)
		expect(t, f, "planned", "accepted")
	})
	t.Run("of a review that does not exist", func(t *testing.T) {
		f := planned(t)
		newer(f, "R-10", f.X)
		expect(t, f, "planned", "accepted")
	})
}

// TestReviewHeadingOutsideTheLogHidesNothing covers a heading shaped like a
// stored review in a section above the Review Log. What stands below it is
// document text, so an open criterion and an open task still count.
func TestReviewHeadingOutsideTheLogHidesNothing(t *testing.T) {
	for _, section := range []string{"## Acceptance Criteria\n", "## Tasks\n", "## Test Plan\n"} {
		t.Run(strings.TrimSpace(section), func(t *testing.T) {
			text := strings.Replace(testrepo.File("docs/conforming.md"), section, section+"\n### R-1\n", 1)
			f := plannedFrom(t, text)
			d := doc.Parse(testrepo.FeaturePath, []byte(f.Text), f.r)
			if len(d.Criteria) != 2 || len(d.Tasks) != 2 || len(d.Subsections) != 1 || len(d.Shape) != 0 {
				t.Fatalf("criteria %+v, tasks %+v, reviews %+v, shape %+v", d.Criteria, d.Tasks, d.Subsections, d.Shape)
			}
			expect(t, f, "planned")
			data, _, _ := f.gate("complete")
			if !slices.Contains(data.Failing, "all_met") {
				t.Fatalf("complete fails on %q, want all_met among them for two open criteria", data.Failing)
			}
		})
	}
}

// TestReviewTableAboveTheLogIsNotRead covers an example table with the Review
// Log's header in an earlier section. The rows below the heading decide.
func TestReviewTableAboveTheLogIsNotRead(t *testing.T) {
	for _, heading := range []string{"", "### R-999\n\n"} {
		t.Run("heading "+strings.TrimSpace(heading), func(t *testing.T) {
			f := planned(t)
			header := "| " + strings.Join(f.r.ReviewLogColumns, " | ") + " |\n|" + strings.Repeat(" --- |", len(f.r.ReviewLogColumns)) + "\n"
			f.Text = strings.Replace(f.Text, "## Test Plan\n", "## Test Plan\n\n"+heading+header+"\n", 1)
			d := doc.Parse(testrepo.FeaturePath, []byte(f.Text), f.r)
			if len(d.Reviews) == 0 || len(d.Shape) != 0 {
				t.Fatalf("reviews %+v, shape %+v", d.Reviews, d.Shape)
			}
		})
	}
}

// TestReviewHeadingOutsideTheLog covers the same heading above the tasks under
// the strict rules: the open task below it still stops the gate.
func TestReviewHeadingOutsideTheLog(t *testing.T) {
	f := ticked(t)
	f.Edit("## Tasks\n", "## Tasks\n\n### R-999\n")
	expect(t, f, "complete")
	f.Edit("- [x] T1 ", "- [ ] T1 ")
	expect(t, f, "complete", "tasks_done")
}

// strict makes the fixture use the page that names the strict gate rules.
func strict(f *fixture) *fixture {
	f.t.Helper()
	r, err := rules.Parse([]byte(testrepo.StandardStrict()))
	if err != nil {
		f.t.Fatal(err)
	}
	f.r = r
	return f
}

// holds evaluates one condition on its own.
func (f *fixture) holds(cond string) (bool, string) {
	f.t.Helper()
	d := doc.Parse(testrepo.FeaturePath, []byte(f.Text), f.r)
	e := NewEvaluator(f.t.Context(), gitcmd.Git{Dir: f.Dir, Env: testrepo.Env(f.Home)}, d)
	ok, err := e.Holds(cond)
	if err != nil {
		f.t.Fatal(err)
	}
	return ok, e.Reason(cond)
}

const (
	textB = "The second end state, revised once."
	textC = "The second end state, revised twice."
)

// revise changes the normative text and commits it.
func (f *fixture) revise(from, to string) string {
	f.t.Helper()
	f.Edit("- [ ] AC-02: "+from, "- [ ] AC-02: "+to)
	return f.Commit("revise")[:7]
}

func (f *fixture) reviewed(id, commit string) {
	f.t.Helper()
	f.Row(id, rules.KindSpec, commit, "fable", "procedural", "Review.", "NO FINDINGS")
}

func (f *fixture) accept(id, commit string) {
	f.t.Helper()
	f.Row(id, rules.KindSpec, commit, "n/a", "n/a", "accepted by owner", "")
}

// renamed makes the accepted commit one that has the document at another path,
// and returns that commit.
func (f *fixture) renamed() string {
	f.t.Helper()
	old := f.acceptedWithout(func() { f.Git("mv", testrepo.FeaturePath, "docs/old.md") })
	f.Git("rm", "-q", "docs/old.md")
	f.Commit("rename")
	return old
}

// unfound makes the accepted commit one that has nothing like the document.
func (f *fixture) unfound() {
	f.t.Helper()
	f.acceptedWithout(func() { f.Git("rm", "-q", testrepo.FeaturePath) })
}

func (f *fixture) acceptedWithout(change func()) string {
	f.t.Helper()
	change()
	old := f.Commit("without the document")[:7]
	f.Edit("`"+f.X+"` | n/a", "`"+old+"` | n/a")
	f.Commit("the document")
	return old
}

func TestRevisionReviewed(t *testing.T) {
	const cond = "revision_reviewed"
	const gone = "deadbee"
	fails := map[string]struct {
		mutate func(f *fixture)
		why    string
	}{
		"a changed text accepted on the same review": {func(f *fixture) {
			f.accept("R-1", f.revise(testrepo.AC2, textB))
		}, "no newer spec review"},
		"a changed text without any acceptance": {func(f *fixture) {
			f.revise(testrepo.AC2, textB)
		}, "no newer spec review"},
		"a newer review that read only the accepted text": {func(f *fixture) {
			f.reviewed("R-2", f.X)
			f.accept("R-2", f.revise(testrepo.AC2, textB))
		}, "read only that accepted text"},
		"an accepted commit that is gone": {func(f *fixture) {
			f.Edit("`"+f.X+"` | n/a", "`"+gone+"` | n/a")
			f.accept("R-1", f.X)
		}, "accepted on R-1 cannot be read, because the commit " + gone},
		"a newer review of uncommitted work": {func(f *fixture) {
			b := f.revise(testrepo.AC2, textB)
			f.reviewed("R-2", f.X+"+dirty")
			f.accept("R-2", b)
		}, "uncommitted work"},
		"a newer review of HEAD": {func(f *fixture) {
			b := f.revise(testrepo.AC2, textB)
			f.reviewed("R-2", "HEAD")
			f.accept("R-2", b)
		}, "is not a commit ID"},
		"a newer review stored above the older one": {func(f *fixture) {
			f.reviewed("R-10", f.X)
			f.reviewed("R-2", f.revise(testrepo.AC2, textB))
		}, "R-10 read only"},
		"a newer review of a blob": {func(f *fixture) {
			f.reviewed("R-2", f.Git("rev-parse", "HEAD:src/a.go")[:12])
			f.accept("R-2", f.revise(testrepo.AC2, textB))
		}, "is not a commit"},
		"a renamed document whose newer review read only the old text": {func(f *fixture) {
			f.renamed()
			f.reviewed("R-2", f.X)
			f.accept("R-2", f.revise(testrepo.AC2, textB))
		}, "read only that accepted text"},
		// Git pairs the changed document with the other one, which held that text.
		"two documents that moved at once": {func(f *fixture) {
			old := f.acceptedWithout(func() {
				f.Write("docs/other.md", strings.Replace(f.Text, testrepo.AC2, textB, 1))
				f.Git("mv", testrepo.FeaturePath, "docs/old.md")
			})
			f.Edit("`"+f.X+"` | fable", "`"+old+"` | fable")
			f.Git("rm", "-q", "docs/old.md", "docs/other.md")
			f.Write("docs/moved.md", f.Text[:len(f.Text)/4])
			f.accept("R-1", f.revise(testrepo.AC2, textB))
		}, "no certain earlier name"},
		"a review before the rename that read only the accepted text": {func(f *fixture) {
			old := f.renamed()
			f.reviewed("R-2", old)
			f.accept("R-2", f.revise(testrepo.AC2, textB))
		}, "read only that accepted text"},
		"a renamed document that changed without a newer review": {func(f *fixture) {
			f.renamed()
			f.accept("R-1", f.revise(testrepo.AC2, textB))
		}, "no newer spec review"},
		"no old name found, and the newer review read another text": {func(f *fixture) {
			f.unfound()
			f.reviewed("R-2", f.X)
			f.accept("R-2", f.revise(testrepo.AC2, textB))
		}, "no certain earlier name"},
		"no old name found, and the newer review is gone": {func(f *fixture) {
			f.unfound()
			f.reviewed("R-2", gone)
			f.accept("R-2", f.X)
		}, "no certain earlier name"},
		"an earlier accepted text that returns": {func(f *fixture) {
			b := f.revise(testrepo.AC2, textB)
			f.reviewed("R-2", b)
			f.accept("R-2", b)
			f.accept("R-2", f.revise(textB, testrepo.AC2))
		}, "accepted on R-2"},
	}
	for name, tt := range fails {
		t.Run(name, func(t *testing.T) {
			f := strict(planned(t))
			tt.mutate(f)
			if ok, why := f.holds(cond); ok || !strings.Contains(why, tt.why) {
				t.Fatalf("holds = %v, %q; want a failure with %q", ok, why, tt.why)
			}
			for _, target := range []string{"planned", "in-progress", "complete"} {
				if data, _, _ := f.gate(target); !slices.Contains(data.Failing, cond) {
					t.Errorf("gate %s fails on %q, want %s among them", target, data.Failing, cond)
				}
			}
		})
	}
	passes := map[string]func(f *fixture){
		"no change": func(*fixture) {},
		"a first acceptance after applied findings": func(f *fixture) {
			f.Edit("| 2026-01-01 | R-1 | spec | `"+f.X+"` | n/a | n/a | accepted by owner |\n", "")
			f.accept("R-1", f.revise(testrepo.AC2, textB))
		},
		"a newer review of the change": func(f *fixture) {
			b := f.revise(testrepo.AC2, textB)
			f.reviewed("R-2", b)
			f.accept("R-2", b)
		},
		// The gate cannot tell applied findings from an unrelated edit, so any
		// text can be accepted on a newer review. That is the stated limit.
		"applied findings of a newer review, or an unrelated text (stated limit)": func(f *fixture) {
			f.reviewed("R-2", f.revise(testrepo.AC2, textB))
			f.accept("R-2", f.revise(textB, textC))
		},
		"a newer review whose commit is gone": func(f *fixture) {
			f.reviewed("R-2", gone)
			f.accept("R-2", f.revise(testrepo.AC2, textB))
		},
		"a renamed document with the same text": func(f *fixture) {
			f.renamed()
			f.accept("R-1", f.X)
		},
		"a rename while the findings are applied": func(f *fixture) {
			f.Git("mv", testrepo.FeaturePath, "docs/old.md")
			old := f.Commit("the old name")[:7]
			f.Write("docs/old.md", strings.Replace(f.Text, testrepo.AC2, textB, 1))
			reviewed := f.Commit("revise under the old name")[:7]
			f.Git("rm", "-q", "docs/old.md")
			f.Edit("`"+f.X+"` | n/a", "`"+old+"` | n/a")
			c := f.revise(testrepo.AC2, textC)
			f.reviewed("R-2", reviewed)
			f.accept("R-2", c)
		},
		"a rename beside another document that was deleted, no feature document": func(f *fixture) {
			f.Write("docs/note.md", "# A note\n")
			f.renamed()
			f.Git("rm", "-q", "docs/note.md")
			f.Commit("remove the note")
			f.accept("R-1", f.X)
		},
		"applied findings of a review after a rename": func(f *fixture) {
			f.renamed()
			f.reviewed("R-2", f.revise(testrepo.AC2, textB))
			f.accept("R-2", f.revise(textB, textC))
		},
		"no old name found, and the newer review read the current text": func(f *fixture) {
			f.unfound()
			b := f.revise(testrepo.AC2, textB)
			f.reviewed("R-2", b)
			f.accept("R-2", b)
		},
		"an old accepted commit that is gone, after a newer review": func(f *fixture) {
			f.Edit("`"+f.X+"` | n/a", "`"+gone+"` | n/a")
			f.reviewed("R-2", f.X)
			f.accept("R-2", f.X)
		},
	}
	for name, mutate := range passes {
		t.Run(name, func(t *testing.T) {
			f := strict(planned(t))
			mutate(f)
			expect(t, f, "planned")
		})
	}
	t.Run("a missing acceptance names the review and its commit", func(t *testing.T) {
		f := strict(planned(t))
		b := f.revise(testrepo.AC2, textB)
		f.reviewed("R-2", b)
		expect(t, f, "planned", "accepted")
		if why := f.reason("planned", "accepted"); !strings.Contains(why, "R-2, read `"+b+"`") {
			t.Fatalf("reason = %q", why)
		}
	})
}

// ticked is a complete feature under the strict rules with both tasks ticked.
func ticked(t *testing.T) *fixture {
	t.Helper()
	f := strict(complete(t))
	f.Edit("- [ ] T1 ", "- [x] T1 ")
	f.Edit("- [ ] T2 ", "- [x] T2 ")
	return f
}

func TestTasksDone(t *testing.T) {
	f := ticked(t)
	expect(t, f, "complete")
	const open = "- [ ] T3 `src/b.go` - more (AC-01)\n"
	f.Edit("      AC-02)\n", "      AC-02)\n"+open)
	expect(t, f, "complete", "tasks_done")
	if why := f.reason("complete", "tasks_done"); why != "unticked: T3" {
		t.Fatalf("reason = %q", why)
	}
	f.Edit(open, strings.Replace(open, "[ ]", "[x]", 1))
	expect(t, f, "complete")
	f.Edit(strings.Replace(open, "[ ]", "[x]", 1), "")
	expect(t, f, "complete")
}

// TestCriterionMet checks the condition itself as well as the gate: other
// conditions fail in some of these states too.
func TestCriterionMet(t *testing.T) {
	const (
		first    = "- [x] AC-01: "
		second   = "- [x] AC-02: The second end state.\n      Evidence: manual, abc1234, passed, none\n"
		residual = "- [ ] AC-02: The second end state.\n      Residual: #43\n"
	)
	unmeet := func(f *fixture, id, text, verdict string) {
		f.Edit(rec(id, text, "met"), rec(id, text, verdict))
	}
	firstResidual := func(f *fixture) {
		f.Edit(first, "- [ ] AC-01: ")
		f.Edit("      Evidence: go test, abc1234, passed, none\n", "      Residual: #42\n")
	}
	for name, tt := range map[string]struct {
		mutate  func(f *fixture)
		want    bool
		failing []string
	}{
		"every criterion ticked and met": {func(*fixture) {}, true, nil},
		"every criterion a residual": {func(f *fixture) {
			firstResidual(f)
			f.Edit(second, residual)
			unmeet(f, "AC-01", testrepo.AC1, "not met")
			unmeet(f, "AC-02", testrepo.AC2, "untested")
		}, false, []string{"criterion_met"}},
		"the ticked one is not verified": {func(f *fixture) {
			f.Edit(second, residual)
			unmeet(f, "AC-01", testrepo.AC1, "not verified")
			unmeet(f, "AC-02", testrepo.AC2, "untested")
		}, false, []string{"criterion_met", "impl_review_clean"}},
		"ticked and met are different criteria": {func(f *fixture) {
			f.Edit(second, residual)
			unmeet(f, "AC-01", testrepo.AC1, "not met")
		}, false, []string{"criterion_met", "impl_review_clean"}},
		"one ticked and met beside a residual": {func(f *fixture) {
			f.Edit(second, residual)
			unmeet(f, "AC-02", testrepo.AC2, "not met")
		}, true, nil},
	} {
		t.Run(name, func(t *testing.T) {
			f := ticked(t)
			tt.mutate(f)
			if ok, why := f.holds("criterion_met"); ok != tt.want {
				t.Fatalf("holds = %v, %q", ok, why)
			}
			expect(t, f, "complete", tt.failing...)
		})
	}
}

// TestLinesKnownGate checks that a gate names the condition once and gives a
// finding for each refused line.
func TestLinesKnownGate(t *testing.T) {
	f := strict(planned(t))
	f.Edit("## Open Questions\n\nNone.\n", "## Open Questions\n\nNone.\n\n- One?\n- Two?\n")
	expect(t, f, "planned", "lines_known")
	_, findings, _ := f.gate("planned")
	if len(findings) != 2 || findings[0].Line == 0 || findings[1].Line != findings[0].Line+1 {
		t.Fatalf("findings = %+v", findings)
	}
}

// TestAcceptedReviewOfABlob covers a Commit cell with the ID of a file. Such an
// object exists, so it is no commit that has disappeared, whatever the page.
func TestAcceptedReviewOfABlob(t *testing.T) {
	for page, build := range map[string]func(*testing.T) *fixture{
		"current": planned, "strict": func(t *testing.T) *fixture { return strict(planned(t)) },
	} {
		t.Run(page, func(t *testing.T) {
			f := build(t)
			blob := f.Git("rev-parse", "HEAD:src/a.go")[:12]
			f.Edit("`"+f.X+"` | fable", "`"+blob+"` | fable")
			if ok, why := f.holds("accepted"); ok || !strings.Contains(why, "is not a commit") {
				t.Fatalf("holds = %v, %q", ok, why)
			}
		})
	}
}

// TestAcceptanceReasonFollowsThePage keeps the output for an older page as it
// was: only the page with revision_reviewed adds the review to compare with.
func TestAcceptanceReasonFollowsThePage(t *testing.T) {
	const missing = "there is no acceptance row"
	f := planned(t)
	f.Edit("| 2026-01-01 | R-1 | spec | `"+f.X+"` | n/a | n/a | accepted by owner |\n", "")
	if got := f.reason("planned", "accepted"); got != missing {
		t.Errorf("reason on the current page = %q", got)
	}
	if got := strict(f).reason("planned", "accepted"); got != missing+"; the latest spec review, R-1, read `"+f.X+"`" {
		t.Errorf("reason on the strict page = %q", got)
	}
	g := planned(t)
	g.revise(testrepo.AC2, textB)
	if got := g.reason("planned", "accepted"); got != "the normative baseline changed since the accepted commit "+g.X {
		t.Errorf("reason for a changed text = %q", got)
	}
}

// An evidence or residual line counts as an annotation only under a
// criterion. In the rest of a normative section it is text of the accepted
// baseline, with the lines that continue it.
func TestAnnotationOutsideACriterionIsBaselineText(t *testing.T) {
	changed := []string{"spec_review_fresh", "accepted", "impl_review_fresh"}
	cases := map[string][2]string{
		"Scope":     {"In scope: the fixture.\n", "In scope: the fixture.\n  Evidence: a note\n  that widens the scope.\n"},
		"Design":    {"The design. A fenced example is not a criterion:\n", "The design. A fenced example is not a criterion:\n  Evidence: a note\n  that changes the design.\n"},
		"Test Plan": {"| AC-02 | A written manual procedure |\n", "| AC-02 | A written manual procedure |\n  Residual: #12\n  with a changed proof below it.\n"},
	}
	for section, edit := range cases {
		t.Run(section, func(t *testing.T) {
			f := complete(t)
			f.Edit(edit[0], edit[1])
			expect(t, f, "complete", changed...)
		})
	}
	t.Run("a criterion's own evidence", func(t *testing.T) {
		f := complete(t)
		f.Edit("      Evidence: manual, abc1234, passed, none\n", "      Evidence: manual, abc1234, passed, none\n      and a second line of the same evidence\n")
		expect(t, f, "complete")
	})
}
