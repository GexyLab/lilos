# Upper case (toUpperCase)

`core.upper` · Text · [Core blocks](logicstudio-core) · version 1

Puts a text all in upper case.

## Inputs

| Port | Type | Description |
|---|---|---|
| **text** (`text`) | text | The text to put in upper case. |

## Outputs

| Port | Type | Description |
|---|---|---|
| **result** (`result`) | text | The text in upper case. |
| **Exception** (`error`) | object | In practice this block never sends anything here. |

## How it works

At every value that arrives, the block sends it on **result** in upper case.

The value that arrives is first written as text: a number with the dot (2.5 → `2.5`), yes/no as `true`/`false`, `null` as an empty text, objects and lists as JSON (the list `[1,2,3]` becomes the text `[1,2,3]`).

- It also works for accented letters and for other alphabets: `Ciao è` → `CIAO È`.
- Some letters change length: `straße` → `STRASSE`.
- Digits, spaces and symbols stay as they are.

## Examples

### 1. Clean up what the user writes

```
[Text field: code] text ──▶ text [Trim spaces (trim)] result ──▶ text [Upper case (toUpperCase)] result ──▶ value [Print (console.log)]
```

`"  ab123 "` → `"ab123"` → `"AB123"`.

### 2. A title

`hello world` → `HELLO WORLD`.

## Errors

This block has no errors of its own.

## See also

- [Lower case (toLowerCase)](core.lower) for the opposite
- [Trim spaces (trim)](core.trim) to clean the sides
- [Template string](core.format) and [Concat text](core.concat) to build texts
- [String functions](core.text), the old single block (obsolete)
- [How a block works](ide/blocks)
