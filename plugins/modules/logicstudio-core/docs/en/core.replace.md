# Replace (replaceAll)

`core.replace` · Text · [Core blocks](logicstudio-core) · version 1

Replaces every time a word or a phrase appears with another.

## Inputs

| Port | Type | Description |
|---|---|---|
| **text** (`text`) | text | The text to change. |

## Outputs

| Port | Type | Description |
|---|---|---|
| **result** (`result`) | text | The text with the replacements done. |
| **Exception** (`error`) | object | In practice this block never sends anything here. |

## Settings

| Setting | Values | Default | What it does |
|---|---|---|---|
| **Find** (`find`) | a text | empty | The text to look for. |
| **Replace with** (`with`) | a text | empty | The text to put in its place. |

## How it works

At every value that arrives, the block replaces **every** time **Find** appears with **Replace with** and sends the text on **result**.

The value that arrives is first written as text: a number with the dot (2.5 → `2.5`), yes/no as `true`/`false`, `null` as an empty text, objects and lists as JSON (the list `[1,2,3]` becomes the text `[1,2,3]`).

- It looks for the text **exactly** as it is written: upper case counts and there are no special characters or "wildcards". With Find `.` and Replace with empty, `a.b.c` → `abc`.
- With **Replace with** empty, the text found is removed.
- With **Find** empty, **Replace with** is put between every letter: with Replace with `-`, `abc` → `a-b-c`.
- If **Find** does not appear, the text comes out unchanged.
- **Find** and **Replace with** are written in a one-line field: you cannot look for a new line.

## Examples

### 1. Change the format of a date

Find `-`, Replace with `/`: `2026-11-11` → `2026/11/11`.

### 2. A number with a comma

```
[Math functions: round, 2 decimals] result ──▶ text [Replace (replaceAll)] result ──▶ text [Label: price]
```

Find `.`, Replace with `,`: the number 12.75 arrives as `12.75` and becomes `12,75`.

## Errors

This block has no errors of its own.

## See also

- [Contains (includes)](core.contains) to know if a word is there
- [Cast to number (Number())](core.toNumber) to turn a text into a number
- [Template string](core.format) and [Concat text](core.concat) to build texts
- [String functions](core.text), the old single block (obsolete)
- [How a block works](ide/blocks)
