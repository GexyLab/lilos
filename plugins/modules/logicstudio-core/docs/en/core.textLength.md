# Text length (length)

`core.textLength` · Text · [Core blocks](logicstudio-core) · version 1

Counts how long a text is.

## Inputs

| Port | Type | Description |
|---|---|---|
| **text** (`text`) | text | The text to measure. |

## Outputs

| Port | Type | Description |
|---|---|---|
| **result** (`result`) | number | The length of the text. |
| **Exception** (`error`) | object | In practice this block never sends anything here. |

## How it works

At every value that arrives, the block sends the length of the text on **result**: `ciao` → 4; empty text → 0.

The value that arrives is first written as text: a number with the dot (2.5 → `2.5`), yes/no as `true`/`false`, `null` as an empty text, objects and lists as JSON (the list `[1,2,3]` becomes the text `[1,2,3]`). So the number 2.5 (text `2.5`) is 3 long, and the list `[1,2,3]` (text `[1,2,3]`) is **7** long, not 3: for the number of items in a list use [Length](coll.length).

- It counts the units of the text the way the computer counts them: normal letters, accented ones included, count 1, but many emoji count **2** (`😀` → 2).
- Spaces count: to leave out the ones at the sides, first put [Trim spaces (trim)](core.trim).

## Examples

### 1. Minimum length of a password

```
[Text field: password] text ──▶ text [Text length (length)] result ──▶ a [Compare (== != < >): a ≥ b, b = 8]
```

`secret1` (7) → **no**; `secret12` (8) → **yes**.

### 2. Count the characters

`""` → 0; `hello world` → 11.

## Errors

This block has no errors of its own.

## See also

- [Trim spaces (trim)](core.trim) to leave out the spaces at the sides
- [Length](coll.length) for the number of items in a list
- [Template string](core.format) and [Concat text](core.concat) to build texts
- [String functions](core.text), the old single block (obsolete)
- [How a block works](ide/blocks)
