# Clean judges

A clean judge knows only what you send. An agent started from this repo has our notes, and so does a helper of a thread that runs in it. An empty folder outside the repo is what makes the difference, not the wording of the brief.

## Start them

1. **Copy the evidence out of the repo.** `mktemp -d` makes the folder. Put the pictures or the text there under neutral names (`a-phone-light.png`). A path into the repo leads a judge to our notes. A page can also be an address that opens without signing in.
2. **Open one scratch thread for all judges** with T3 Code's `t3_thread_launch`:
   - `scratch: true`, and no `projectId` or `workspaceStrategy`
   - `title: "Clean judges"`
   - `message`: the text below
3. **Wait and read** with `t3_thread_wait` and `t3_thread_read`.
4. **Next round:** `t3_thread_send` to the same thread. Ask it to continue the same helpers for the panel, and to start new ones for cold readers.

Don't start judges with a `claude` command in the terminal. That needs the owner's word.

```
Start one helper per person below, all in one message. Give each helper only its own
paragraph, the question and the paths. Don't add anything you know or guess.
Helpers read only what is listed and open no other folder.
First each helper says which project notes or instructions it can see.
Return their answers word for word.

Persons: <one paragraph each: who they are and what they want right now>
Look at: <absolute paths outside the repo, or the address>
Question: <neutral>
```

## Ask neutral questions

- "What is this, and what would you do first?" works. "Is it clear that this teaches tones?" gives the answer away.
- **Show whole pages** and ask every judge: "What is odd here?" People who follow a path miss what a person sees in two seconds, such as a list in a strange order.
- Leave out what we decided, what the last round said and which version is new. The same reviewer in a later round gets its own blockers, and nothing else.

## Mark the score

`clean` means the helper reported no notes of ours. If it names StreetThai's rules or decisions that you didn't send, its score is `with notes`. When you can't start a scratch thread, use normal subagents, mark them `with notes`, and say in the report that the bar is not proven.
