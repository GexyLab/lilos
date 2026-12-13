# String functions

`core.text` · Text · [Core blocks](logicstudio-core) · version 1

**Obsolete block** since Core blocks 1.9.0. In schemas already saved it still works as before, but it no longer appears in the list of blocks. It has been replaced by one block for each operation, one for each value of the **Operation** setting:

| Value of **Operation** | Block that replaces it |
|---|---|
| UPPER CASE | [Upper case (toUpperCase)](core.upper) |
| lower case | [Lower case (toLowerCase)](core.lower) |
| trim spaces | [Trim spaces (trim)](core.trim) |
| length | [Text length (length)](core.textLength) |
| contains | [Contains (includes)](core.contains) |
| replace | [Replace (replaceAll)](core.replace) |

For the rules, the examples and the errors see the pages of the new blocks.

## Inputs

| Port | Type | Description |
|---|---|---|
| **text** (`text`) | text | The text to work on. |

## Outputs

| Port | Type | Description |
|---|---|---|
| **result** (`result`) | any | A text, a number (for **length**) or a yes/no (for **contains**). |
| **Exception** (`error`) | object | In practice this block never sends anything here. |

## Settings

| Setting | Values | Default | What it does |
|---|---|---|---|
| **Operation** (`op`) | UPPER CASE, lower case, trim spaces, length, contains, replace | UPPER CASE | The operation to do. |
| **Find** (`find`) | a text | empty | The text to look for. It shows only with **contains** and **replace**. |
| **Replace with** (`with`) | a text | empty | The text to put in its place. It shows only with **replace**. |

## See also

- [How a block works](ide/blocks)
