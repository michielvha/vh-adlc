# The user guide of a finished feature

`skills/vh-adlc-ship/SKILL.md` sends you here. This page applies only when `cli.ts context` prints `feature_guide` as
`required`. It starts after ship's Deliver section, before you ask for the feature's merge, and ends when the guide is
merged. The feature branch gets no commit from it. A progress PR of an unfinished feature, and work without a feature
document, need no guide. Work on a merged feature's guide needs no feature writer entry or handoff.

## The record

The `Guide:` line in the feature PR's body is the one record, before and after the merge. Write it when you deliver
the PR of a `complete` document, whichever operation set that status, from the `Guide:` line in the document's Scope:

- `Guide: none, <reason>` ends the guide work everywhere. A guide that the owner drops later, before or after the
  merge, gets this line with `(owner, <date>)`.
- `Guide: pending, <page>` means that the guide has to be made. Replace `pending` with the guide PR's link once it
  exists.

When the document has no line because it was accepted before the setting was on, ask the owner once whether the
feature needs a guide, and do not reopen the spec. A no is the owner's word: write it as
`Guide: none, <reason> (owner, <date>)`.

Guide work is left while the line is not `none` and the guide PR is not merged. Look at the line, the branch
`docs/guide-<slug>` and its PR before you start, continue on what exists, and never start a second draft.

## Make the guide

1. **Feature sign-off.** An explicit ship request made after the clean implementation review counts as the owner's
   sign-off of the feature. If the request came earlier, ask the owner to sign off the feature at the PR's head first.
2. **Branch.** Make a worktree on a new branch `docs/guide-<slug>` from the remote default branch, or use the branch
   that exists. Put the worktree where the repository makes its other worktrees: in the `worktrees` folder of
   `.vh-adlc/items.yaml` when that names one, otherwise beside the checkout, and never in a temporary folder. The
   writer saves the page there, and the editor reads the file itself.
   The branch holds only guide files: pages, their images and sources, and the site index the project requires.
   Whatever existing instructions need to stay correct, a newly required step included, goes with the feature in
   ship's Doc impact step. Additional guidance goes here.
3. **Write.** Start a separate context without this conversation, as `blog.md` (Independent edit) says for
   the editor. It follows `skills/vh-adlc-blog/SKILL.md` in docs mode. Give it the feature document, the feature PR's
   head commit, the guide worktree, the project's instructions and, when the settings name one, the `author` role's
   model. It works from the finished code and a run of the product at that commit. The images that the document's
   `Guide:` line names have the owner's permission, at that page only.
4. **Edit.** The blog editor reviews the result in its own context. If the writer cannot start another agent, dispatch
   the editor yourself and return its repairs to the writer.
5. **Guide PR.** Commit, push the branch and open a draft PR with the three lines below in its body. Where drafts are
   unavailable, open an ordinary PR whose title starts with `Hold:`. Put its link in the feature PR's `Guide:` line.
6. **Ask.** Give the owner the rendered page, the feature commit the steps ran on, what could not be checked, the
   `After the release:` line and three exact replies. The first signs the guide off at its commit and approves its
   merge after the release. The second also approves the feature PR's merge at its head. The third asks for changes.
   Say as well that the owner can drop the guide with a reason.

```text
Guide for: <feature PR link>, steps run on <feature commit>
Signed off: pending | <guide commit>, <date>, "<the owner's reply>" release: <text of the line below>
After the release: <release paths to wait for, or no release>; <steps to repeat and values to fill in, or none>
```

Take the release paths from the feature document and the project's instructions. Write `no release` only as a statement
that the owner sees and signs. A document that names no release path decides nothing.

The rendered page is the project's own preview when its instructions describe one. Otherwise it is the page as GitHub
displays it at the pushed commit, and you say that the site's rendering is unverified.

If you cannot start a separate context, stop with a handoff that names the guide as the remaining work, and do not
write it here. If the rehearsal finds a fault in the feature, report it. The fix goes back through implementation and
review.

## The sign-off

The sign-off covers the guide PR's whole diff at the named commit. Only the session that received the owner's reply
writes it into `Signed off:`, quoted. When an orchestrating session received it, its dated comment on the issue is that
reply, and the line links the comment. Bringing the default branch into the guide branch leaves the sign-off valid
while that diff stays the same.

The sign-off also covers the `After the release:` line that the owner saw. Copy that line's text to the end of
`Signed off:`, after `release:`. A later change of the line sets `Signed off:` back to `pending` and asks again.

A correction to spelling, punctuation, broken markup or grammar that leaves the meaning the same does not need the
owner: add its commit and a few words on it to the `Signed off:` line. Everything else sets the line back to `pending`
and asks again: a step, command, name, value, version, limit, image, or anything the reader does or sees. In doubt,
ask.

After a covered change to the feature, the writer runs the guide's steps again on the new head, and you update
`steps run on`. The sign-off holds if the guide stays the same.

`authority.md` (Feature guide merges) says when the feature PR and the guide PR may merge. When one may not,
name what is missing: the sign-off, the changed guide, the steps on the new head, or the release it waits for.

## After the release

Run this part once the feature is merged, also when it was merged elsewhere or the release came later.

1. **Verify the release** with the delivery check for the feature's merge. A failed `post_merge_watch` always means
   wait, also with `no release`. A passed one means that the release is published. With `manual`, `blocked` or
   `no publication path`, check each release path that `After the release:` names, and continue only when each one has
   published this feature. When the line says `no release`, the guide may follow the feature's merge. While the release
   is not verified, leave the guide PR open and report what it waits for.
2. **Finish the text.** Have the article writer in docs mode carry out `After the release:`, with its save rules and
   version lines, never by a direct edit. Repeat the steps that need the published release against it. Only the values
   that line lists, such as the release number, need no new sign-off. For a step that fails and any other change of
   text, [The sign-off](#the-sign-off) decides.
3. **Update the branch** from the default branch if the project requires it, or on a conflict. If that changes the
   guide PR's diff, [The sign-off](#the-sign-off) decides whether to ask.
4. **Merge.** Mark the PR ready and merge it by merge commit, under the approval in the sign-off. Then run
   `after-merge` and the delivery check for this merge. Report the page as online only after opening it. If the site
   publishes later, say how and when it does.

If the feature PR is closed without a merge, report the guide PR. Closing it is the owner's choice.
