# Counter (++ −−)

`core.counter` · Math · [Core blocks](logicstudio-core) · version 1

**Obsolete block** since Core blocks 1.9.0. In schemas already saved it still works as before, but it no longer appears in the list of blocks. It has been replaced by two blocks, one for each direction:

| Before | Block that replaces it |
|---|---|
| input **up** | [Increment (++)](core.increment) |
| input **down** | [Decrement (−−)](core.decrement) |

Each new block also has **reset** and a **set** port (hidden by default) to bring the count to a chosen number. For the rules, the examples and the errors see the pages of the new blocks. For a count that goes up and down, note that the two blocks do not share the count: each has its own.

## Inputs

| Port | Type | Description |
|---|---|---|
| **up** (`up`) | pulse | Adds the **Step** to the count. |
| **down** (`down`) | pulse | Takes the **Step** away from the count. |
| **reset** (`reset`) | pulse | Brings the count back to **Start from**. |

## Outputs

| Port | Type | Description |
|---|---|---|
| **count** (`count`) | number | The count, after every pulse. |
| **Exception** (`error`) | object | In practice this block never sends anything here. |

## Settings

| Setting | Values | Default | What it does |
|---|---|---|---|
| **Step** (`step`) | a number | 1 | By how much the count goes up or down at every pulse. |
| **Start from** (`from`) | a number | 0 | The count at start and after **reset**. |

## See also

- [How a block works](ide/blocks)
