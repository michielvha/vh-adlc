package jobs

import (
	"bytes"
	"cmp"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/url"
	"os/exec"
	"slices"
	"strings"
	"time"
)

// GitHub reads and changes one repository's issues through the host's gh login.
type GitHub struct {
	Repo   string // owner/name
	Labels Labels
	// WritersOnly asks of a private repository what always holds for others: that
	// the whole text of a job comes from people with write access.
	WritersOnly bool
	run         func(ctx context.Context, stdin []byte, args ...string) ([]byte, error)
}

// NewGitHub returns a client for a repository, named as owner/name.
func NewGitHub(repo string, labels Labels) *GitHub {
	return &GitHub{Repo: repo, Labels: labels, run: runGH}
}

// requestLimit ends a request on a connection that is dead. Without it the
// worker would wait for as long as the system keeps the connection.
var requestLimit = time.Minute

func runGH(ctx context.Context, stdin []byte, args ...string) ([]byte, error) {
	outer := ctx
	ctx, cancel := context.WithTimeout(ctx, requestLimit)
	defer cancel()
	cmd := exec.CommandContext(ctx, "gh", args...)
	cmd.Stdin = bytes.NewReader(stdin)
	var stderr bytes.Buffer
	cmd.Stderr = &stderr
	cmd.WaitDelay = 2 * time.Second
	out, err := cmd.Output()
	if err != nil && ctx.Err() != nil && outer.Err() == nil {
		return nil, fmt.Errorf("no answer within %v", requestLimit)
	}
	if err != nil {
		return nil, fmt.Errorf("%w: %s", err, strings.TrimSpace(stderr.String()))
	}
	return out, nil
}

// api makes one request. A nil body sends none.
func (g *GitHub) api(ctx context.Context, method, path string, body any, extra ...string) ([]byte, error) {
	args := append([]string{"api", "--method", method, path}, extra...)
	var stdin []byte
	if body != nil {
		var err error
		if stdin, err = json.Marshal(body); err != nil {
			return nil, err
		}
		args = append(args, "--input", "-")
	}
	out, err := g.run(ctx, stdin, args...)
	if err != nil {
		return nil, fmt.Errorf("asking GitHub for %s: %w", path, err)
	}
	return out, nil
}

func notFound(err error) bool {
	return err != nil && strings.Contains(err.Error(), "(HTTP 404)")
}

func (g *GitHub) path(format string, args ...any) string {
	return "repos/" + g.Repo + "/" + fmt.Sprintf(format, args...)
}

// MayWrite returns an error unless the login can work on the repository's
// issues.
func (g *GitHub) MayWrite(ctx context.Context) error {
	out, err := g.api(ctx, "GET", "repos/"+g.Repo, nil)
	if err != nil {
		return err
	}
	var repo struct{ Permissions struct{ Push bool } }
	if err := json.Unmarshal(out, &repo); err != nil {
		return fmt.Errorf("reading the repository: %w", err)
	}
	if !repo.Permissions.Push {
		return errors.New("the GitHub login of this host has no write access")
	}
	return nil
}

// Paused reports whether the repository variable stops new jobs.
func (g *GitHub) Paused(ctx context.Context) (bool, error) {
	out, err := g.api(ctx, "GET", g.path("actions/variables/VH_ADLC_JOBS"), nil)
	if notFound(err) {
		return false, nil
	} else if err != nil {
		return false, err
	}
	var v struct{ Value string }
	if err := json.Unmarshal(out, &v); err != nil {
		return false, fmt.Errorf("reading the pause variable: %w", err)
	}
	return v.Value == "paused", nil
}

// permission returns the lookup the trust rules use. An account GitHub does not
// know as a person has none.
func (g *GitHub) permission(ctx context.Context) Permission {
	return func(login string) (string, error) {
		out, err := g.api(ctx, "GET", g.path("collaborators/%s/permission", url.PathEscape(login)), nil)
		if notFound(err) {
			return "none", nil
		} else if err != nil {
			return "", err
		}
		var p struct{ Permission string }
		if err := json.Unmarshal(out, &p); err != nil {
			return "", fmt.Errorf("reading the permission of %s: %w", login, err)
		}
		return p.Permission, nil
	}
}

const issueFields = `number title body state lastEditedAt author{login}
userContentEdits(first:100){pageInfo{hasNextPage} nodes{editor{login}}}
assignees(first:1){totalCount} closedByPullRequestsReferences(first:1){totalCount} labels(first:100){nodes{name}}
timelineItems(last:100,itemTypes:[LABELED_EVENT,RENAMED_TITLE_EVENT]){pageInfo{hasPreviousPage} nodes{__typename
... on LabeledEvent{createdAt actor{login __typename} label{name}} ... on RenamedTitleEvent{createdAt actor{login __typename}}}}`

type account struct {
	Login string
	Type  string `json:"__typename"`
}

func (a *account) login() string {
	if a == nil {
		return ""
	}
	return a.Login
}

type issueNode struct {
	Number       int
	Title        string
	Body         string
	State        string
	LastEditedAt *time.Time
	Author       *account
	Edits        struct {
		PageInfo struct{ HasNextPage bool }
		Nodes    []struct{ Editor *account }
	} `json:"userContentEdits"`
	Assignees     struct{ TotalCount int }
	PullRequests  struct{ TotalCount int } `json:"closedByPullRequestsReferences"`
	Labels        struct{ Nodes []struct{ Name string } }
	TimelineItems struct {
		PageInfo struct{ HasPreviousPage bool }
		Nodes    []struct {
			Type      string `json:"__typename"`
			CreatedAt time.Time
			Actor     *account
			Label     struct{ Name string }
		}
	}
}

func (n issueNode) issue(visibility string) Issue {
	i := Issue{
		Number: n.Number, Title: n.Title, Body: n.Body, Closed: n.State != "OPEN", Author: n.Author.login(), Public: visibility != "PRIVATE",
		Assigned: n.Assignees.TotalCount > 0, HasPullRequest: n.PullRequests.TotalCount > 0, Truncated: n.TimelineItems.PageInfo.HasPreviousPage || n.Edits.PageInfo.HasNextPage,
	}
	if n.LastEditedAt != nil {
		i.LastEditedAt = *n.LastEditedAt
		if len(n.Edits.Nodes) == 0 {
			i.Editors = []string{""} // edited, but GitHub does not say by whom
		}
	}
	for _, e := range n.Edits.Nodes {
		i.Editors = append(i.Editors, e.Editor.login())
	}
	for _, l := range n.Labels.Nodes {
		i.Labels = append(i.Labels, l.Name)
	}
	for _, e := range n.TimelineItems.Nodes {
		i.Events = append(i.Events, Event{
			Label: e.Label.Name, Renamed: e.Type == "RenamedTitleEvent", Actor: e.Actor.login(),
			Bot: e.Actor != nil && e.Actor.Type != "User", At: e.CreatedAt,
		})
	}
	return i
}

func (g *GitHub) graphql(ctx context.Context, query string, variables map[string]any, into any) error {
	owner, name, _ := strings.Cut(g.Repo, "/")
	variables["owner"], variables["name"] = owner, name
	out, err := g.api(ctx, "POST", "graphql", map[string]any{"query": query, "variables": variables})
	if err != nil {
		return err
	}
	if err := json.Unmarshal(out, into); err != nil {
		return fmt.Errorf("reading GitHub's answer: %w", err)
	}
	return nil
}

// Issue reads one issue with everything the trust rules need, in one answer.
func (g *GitHub) Issue(ctx context.Context, number int) (Issue, error) {
	var a struct {
		Data struct {
			Repository struct {
				Visibility string
				Issue      *issueNode
			}
		}
	}
	const query = `query($owner:String!,$name:String!,$number:Int!){repository(owner:$owner,name:$name){visibility issue(number:$number){` + issueFields + `}}}`
	if err := g.graphql(ctx, query, map[string]any{"number": number}, &a); err != nil {
		return Issue{}, err
	}
	if a.Data.Repository.Issue == nil {
		return Issue{}, fmt.Errorf("reading issue %d: GitHub returned none", number)
	}
	return a.Data.Repository.Issue.issue(a.Data.Repository.Visibility), nil
}

// Closed reports whether an issue is closed or deleted.
func (g *GitHub) Closed(ctx context.Context, number int) (bool, error) {
	out, err := g.api(ctx, "GET", g.path("issues/%d", number), nil)
	if err != nil {
		if strings.Contains(err.Error(), "(HTTP 410)") {
			return true, nil
		}
		return false, err
	}
	var issue struct{ State string }
	if err := json.Unmarshal(out, &issue); err != nil {
		return false, fmt.Errorf("reading GitHub's answer: %w", err)
	}
	return issue.State == "closed", nil
}

// Issues lists the open issues that have at least one of the labels.
func (g *GitHub) Issues(ctx context.Context, labels ...string) ([]Issue, error) {
	const query = `query($owner:String!,$name:String!,$labels:[String!],$after:String){repository(owner:$owner,name:$name){visibility
issues(first:50,after:$after,states:OPEN,labels:$labels,orderBy:{field:CREATED_AT,direction:ASC}){pageInfo{hasNextPage endCursor} nodes{` + issueFields + `}}}}`
	var out []Issue
	for after := any(nil); ; {
		var a struct {
			Data struct {
				Repository struct {
					Visibility string
					Issues     *struct {
						PageInfo struct {
							HasNextPage bool
							EndCursor   string
						}
						Nodes []issueNode
					}
				}
			}
		}
		if err := g.graphql(ctx, query, map[string]any{"labels": labels, "after": after}, &a); err != nil {
			return nil, err
		}
		page := a.Data.Repository.Issues
		if page == nil {
			return nil, errors.New("listing issues: GitHub returned no list")
		}
		for _, n := range page.Nodes {
			out = append(out, n.issue(a.Data.Repository.Visibility))
		}
		if !page.PageInfo.HasNextPage {
			return out, nil
		}
		after = page.PageInfo.EndCursor
	}
}

// Candidates lists the issues that the service may choose itself, the most
// wanted label first and then the lowest number.
func (g *GitHub) Candidates(ctx context.Context, p Pick) ([]Issue, error) {
	issues, err := g.Issues(ctx, p.Labels...)
	if err != nil {
		return nil, err
	}
	may := g.permission(ctx)
	issues = slices.DeleteFunc(issues, func(i Issue) bool {
		if err != nil {
			return true
		}
		var ok bool
		ok, err = Pickable(i, p, g.Labels, may)
		return !ok
	})
	if err != nil {
		return nil, err
	}
	rank := func(i Issue) int { return slices.IndexFunc(p.Labels, i.Has) }
	slices.SortFunc(issues, func(a, b Issue) int { return cmp.Or(cmp.Compare(rank(a), rank(b)), cmp.Compare(a.Number, b.Number)) })
	return issues, nil
}

func (g *GitHub) comments(ctx context.Context, number int) ([]Comment, error) {
	out, err := g.api(ctx, "GET", g.path("issues/%d/comments?per_page=100", number), nil, "--paginate")
	if err != nil {
		return nil, err
	}
	// Depending on its version gh joins the pages or prints one list after another.
	var all []Comment
	for d := json.NewDecoder(bytes.NewReader(out)); ; {
		var page []struct {
			ID   int64
			Body string
			User *account
		}
		if err := d.Decode(&page); errors.Is(err, io.EOF) {
			return all, nil
		} else if err != nil {
			return nil, fmt.Errorf("reading the comments of issue %d: %w", number, err)
		}
		for _, c := range page {
			all = append(all, Comment{ID: c.ID, Author: c.User.login(), Body: c.Body})
		}
	}
}

func (g *GitHub) comment(ctx context.Context, number int, body string) error {
	_, err := g.api(ctx, "POST", g.path("issues/%d/comments", number), map[string]string{"body": body})
	return err
}

// MakeLabels creates the labels that are missing. It leaves existing ones as
// they are.
func (g *GitHub) MakeLabels(ctx context.Context, builders []BuilderSettings) error {
	type label struct {
		Name        string `json:"name"`
		Color       string `json:"color"`
		Description string `json:"description"`
	}
	all := []label{
		{g.Labels.Job, "1d76db", "Build this issue as an agent job"},
		{g.Labels.Priority, "d93f0b", "Take this agent job before the others"},
		{g.Labels.Running, "fbca04", "Set by the service: a host is building this"},
		{g.Labels.Ready, "0e8a16", "Set by the service: built, checked and reviewed"},
		{g.Labels.NeedsPerson, "b60205", "Set by the service: a person has to look"},
	}
	if len(builders) > 1 {
		for _, b := range builders {
			all = append(all, label{g.Labels.builder(b.Harness), "c5def5", "Build this agent job with " + b.Harness})
		}
	}
	for _, l := range all {
		path := g.path("labels/%s", url.PathEscape(l.Name))
		_, err := g.api(ctx, "GET", path, nil)
		if notFound(err) {
			if _, err = g.api(ctx, "POST", g.path("labels"), l); err != nil {
				// Another host may have made it just now.
				if _, again := g.api(ctx, "GET", path, nil); again == nil {
					err = nil
				}
			}
		}
		if err != nil {
			return err
		}
	}
	return nil
}

func (g *GitHub) addLabel(ctx context.Context, number int, label string) error {
	_, err := g.api(ctx, "POST", g.path("issues/%d/labels", number), map[string][]string{"labels": {label}})
	return err
}

func (g *GitHub) removeLabels(ctx context.Context, i Issue, labels ...string) error {
	for _, l := range labels {
		if !i.Has(l) {
			continue
		}
		if _, err := g.api(ctx, "DELETE", g.path("issues/%d/labels/%s", i.Number, url.PathEscape(l)), nil); err != nil && !notFound(err) {
			return err
		}
	}
	return nil
}

// Taken is the outcome of Take.
type Taken struct {
	OK      bool   // this worker has the job
	Reason  string // why the job may not run, or ""
	Issue   Issue  // the answer that was judged; its text is what the job gets
	Request string
}

// Take tries to get an issue for a worker, whose name must be unique among all
// hosts. With pick it may also take an issue that nobody labelled as a job.
// Calling it again after an error or a crash goes on where it stopped.
//
// Each round reads the issue once and settles one thing. The issue is taken
// when a round finds nothing left to change, so the text is always read after
// the labels were changed. When the job label was set again meanwhile, the
// newest request replaces the one this worker had claimed.
func (g *GitHub) Take(ctx context.Context, number int, worker string, pick *Pick) (Taken, error) {
	may := g.permission(ctx)
	asked := ""
	for range 10 {
		i, err := g.Issue(ctx, number)
		if err != nil {
			return Taken{}, err
		}
		comments, err := g.comments(ctx, number)
		if err != nil {
			return Taken{}, err
		}
		want := newestRequest(i, g.Labels.Job)
		owner, err := claimed(comments, want, may)
		if err != nil {
			return Taken{}, err
		}
		if owner == "" {
			if asked == want {
				return Taken{}, fmt.Errorf("taking issue %d: the claim does not count; the gh login needs write access", number)
			}
			if ok, err := g.claimable(i, comments, want, worker, pick, may); err != nil || !ok {
				return Taken{}, err
			}
			if err := g.comment(ctx, number, claimText(worker, want)); err != nil {
				return Taken{}, err
			}
			asked = want
			continue
		}
		if owner != worker {
			return Taken{}, nil
		}
		if done, err := finished(comments, want, may); err != nil || done {
			return Taken{}, err
		}
		if i.Has(g.Labels.Running) && !i.Has(g.Labels.Job) && !i.Has(g.Labels.Ready) && !i.Has(g.Labels.NeedsPerson) {
			reason, err := g.judge(i, want, pick, may)
			return Taken{OK: err == nil, Reason: reason, Issue: i, Request: want}, err
		}
		if err := g.addLabel(ctx, number, g.Labels.Running); err != nil {
			return Taken{}, err
		}
		if err := g.removeLabels(ctx, i, g.Labels.Job, g.Labels.Ready, g.Labels.NeedsPerson); err != nil {
			return Taken{}, err
		}
	}
	return Taken{}, fmt.Errorf("taking issue %d: its labels keep changing", number)
}

// claimable reports whether a worker may claim a request nobody has: the issue
// is waiting, or may be picked, or this worker already has it running for an
// earlier request and removed the newer label itself.
func (g *GitHub) claimable(i Issue, comments []Comment, want, worker string, pick *Pick, may Permission) (bool, error) {
	if want == picked {
		if pick == nil {
			return false, nil
		}
		return Pickable(i, *pick, g.Labels, may)
	}
	if len(Order([]Issue{i}, g.Labels)) == 1 {
		return true, nil
	}
	if !i.Has(g.Labels.Running) {
		return false, nil
	}
	for _, c := range slices.Backward(comments) {
		if m := claimLine.FindStringSubmatch(c.Body); m != nil {
			if owner, err := claimed(comments, m[2], may); err != nil || owner != "" {
				return owner == worker, err
			}
		}
	}
	return false, nil
}

func (g *GitHub) judge(i Issue, want string, pick *Pick, may Permission) (string, error) {
	if i.Closed {
		return "the issue was closed", nil
	}
	if want != picked {
		return Distrust(i, g.Labels.Job, g.WritersOnly || i.Public, may)
	}
	i.Labels = slices.DeleteFunc(slices.Clone(i.Labels), func(l string) bool { return strings.EqualFold(l, g.Labels.Running) })
	if pick != nil {
		if ok, err := Pickable(i, *pick, g.Labels, may); err != nil || ok {
			return "", err
		}
	}
	return "the issue changed while it was being chosen", nil
}

// maxComment stays below the 65,536 characters GitHub accepts.
const maxComment = 60_000

func resultMark(request string) string { return "<!-- vh-adlc-result request=" + request + " -->" }

// resultText is the comment that ends a job. A name in it notifies nobody.
func resultText(request, report string) string {
	text := []rune(strings.ReplaceAll(report, "@", "@\u200b"))
	if len(text) > maxComment {
		text = append(text[:maxComment], []rune("\n\nThe rest was cut off.")...)
	}
	return resultMark(request) + "\n" + string(text)
}

// finished reports whether the result of a request was already written.
func finished(comments []Comment, request string, may Permission) (bool, error) {
	for _, c := range comments {
		if strings.HasPrefix(c.Body, resultMark(request)) {
			if ok, err := mayWrite(c.Author, may); err != nil || ok {
				return ok, err
			}
		}
	}
	return false, nil
}

// Finish ends a job: it writes the result once and sets the labels. A job label
// that was set again stays, and then the issue gets no other label, because the
// comment holds the old result and the new request waits for a worker. Calling
// it again after an error goes on where it stopped.
func (g *GitHub) Finish(ctx context.Context, number int, request string, ready bool, report string) error {
	comments, err := g.comments(ctx, number)
	if err != nil {
		return err
	}
	may := g.permission(ctx)
	told, err := finished(comments, request, may)
	if err != nil {
		return err
	}
	if !told {
		if err := g.comment(ctx, number, resultText(request, report)); err != nil {
			return err
		}
	}
	outcome := g.Labels.NeedsPerson
	if ready {
		outcome = g.Labels.Ready
	}
	i, err := g.Issue(ctx, number)
	if err != nil {
		return err
	}
	if next := newestRequest(i, g.Labels.Job); next != request {
		// Another worker may have the next request, and then the labels are its.
		if owner, err := claimed(comments, next, may); err != nil || owner != "" {
			return err
		}
	}
	if !i.Has(g.Labels.Job) && !i.Has(outcome) {
		if err := g.addLabel(ctx, number, outcome); err != nil {
			return err
		}
		if i, err = g.Issue(ctx, number); err != nil {
			return err
		}
	}
	if i.Has(g.Labels.Job) {
		if err := g.removeLabels(ctx, i, g.Labels.Ready, g.Labels.NeedsPerson); err != nil {
			return err
		}
	}
	return g.removeLabels(ctx, i, g.Labels.Running)
}

// Propose opens a pull request for a job's branch, or finds the one that is
// already open. It returns its address, and never merges it.
func (g *GitHub) Propose(ctx context.Context, number int, title, branch string) (string, error) {
	type pull struct {
		URL string `json:"html_url"`
	}
	owner, _, _ := strings.Cut(g.Repo, "/")
	out, err := g.api(ctx, "GET", g.path("pulls?state=open&head=%s", url.QueryEscape(owner+":"+branch)), nil)
	if err != nil {
		return "", err
	}
	var open []pull
	if err := json.Unmarshal(out, &open); err != nil {
		return "", fmt.Errorf("reading the open pull requests: %w", err)
	}
	if len(open) > 0 {
		return open[0].URL, nil
	}
	if out, err = g.api(ctx, "GET", "repos/"+g.Repo, nil); err != nil {
		return "", err
	}
	var repo struct {
		DefaultBranch string `json:"default_branch"`
	}
	if err := json.Unmarshal(out, &repo); err != nil {
		return "", fmt.Errorf("reading the default branch: %w", err)
	}
	body := fmt.Sprintf("For #%d, which has the checks and the review.", number)
	if out, err = g.api(ctx, "POST", g.path("pulls"), map[string]string{"title": title, "head": branch, "base": repo.DefaultBranch, "body": body}); err != nil {
		return "", err
	}
	var made pull
	if err := json.Unmarshal(out, &made); err != nil {
		return "", fmt.Errorf("reading the new pull request: %w", err)
	}
	return made.URL, nil
}

// refused reports whether GitHub gave an answer that a second try would not
// change.
func refused(err error) bool {
	return err != nil && strings.Contains(err.Error(), "(HTTP 4") && !strings.Contains(err.Error(), "(HTTP 429)") && !strings.Contains(strings.ToLower(err.Error()), "rate limit")
}
