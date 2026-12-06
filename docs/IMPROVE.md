# Improve the harness

Run this at Deploy, after the review fixes and before the merge.

1. Look at what went wrong on this change: the review's findings and their fixes (in `docs/STATUS.md`), what the person corrected in the conversation, and what the checks caught. To see whether something happened before, check *Seen once* below and the earlier `Deploy: review fixes` commits (`git log --grep "review fixes"`).
2. For a mistake that has happened twice, add the correction where it will be read: AGENTS.md for how the agent works, docs/REVIEW.md for what the review looks for. Suggest a change to docs/STANDARDS.md for how code and tests are written, for the person to make. If a tool can catch it, add it to the checks instead. Take it off *Seen once*.
3. Add each mistake seen for the first time to *Seen once*, with the change it happened on.
4. Remove anything out of date.
5. Improve this file, so that the next round makes a better change. Keep this as the last step.

## Seen once

- A commit made on request whose message didn't fit what was staged, with nothing said first (`dark-mode`: the whole build went in as `Deploy: review fixes`).
