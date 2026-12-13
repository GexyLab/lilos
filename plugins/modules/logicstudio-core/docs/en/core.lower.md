# Lower case (toLowerCase)

`core.lower` · Text · [Core blocks](logicstudio-core) · version 1

Puts a text all in lower case.

## Inputs

| Port | Type | Description |
|---|---|---|
| **text** (`text`) | text | The text to put in lower case. |

## Outputs

| Port | Type | Description |
|---|---|---|
| **result** (`result`) | text | The text in lower case. |
| **Exception** (`error`) | object | In practice this block never sends anything here. |

## How it works

At every value that arrives, the block sends it on **result** in lower case.

The value that arrives is first written as text: a number with the dot (2.5 → `2.5`), yes/no as `true`/`false`, `null` as an empty text, objects and lists as JSON (the list `[1,2,3]` becomes the text `[1,2,3]`).

- It also works for accented letters and for other alphabets: `CIAO È` → `ciao è`.
- Digits, spaces and symbols stay as they are.

To ignore upper case in [Contains (includes)](core.contains) or in a [Compare (== != < >)](core.compare), first put a **Lower case** block and write **Find** in lower case.

## Examples

### 1. Search ignoring upper case

```
[readFile: log.txt] content ──▶ text [Lower case (toLowerCase)] result ──▶ text [Contains (includes): Find "error"] result ──▶ condition [If · Else]
```

Both `Error: network` and `ERROR` find **error**.

### 2. An email address

`Mario.Rossi@Example.COM` → `mario.rossi@example.com`.

## Errors

This block has no errors of its own.

## See also

- [Upper case (toUpperCase)](core.upper) for the opposite
- [Template string](core.format) and [Concat text](core.concat) to build texts
- [String functions](core.text), the old single block (obsolete)
- [How a block works](ide/blocks)
