# Increment (++)

`core.increment` · Math · [Core blocks](logicstudio-core) · version 1

Keeps a number that goes up by a step at every pulse on **up**, goes back to the starting value with **reset** and can be brought to any number with **set**.

## Inputs

| Port | Type | Description |
|---|---|---|
| **up** (`up`) | pulse | Adds the **Step** to the count. |
| **reset** (`reset`) | pulse | Brings the count back to **Start from**. |
| **set** (`set`) | number | Brings the count to the number that arrives. Hidden by default: show it with the eye in Properties. |

## Outputs

| Port | Type | Description |
|---|---|---|
| **count** (`count`) | number | The count, after every pulse, reset or set. |
| **Exception** (`error`) | object | When something that is not a number arrives on **set** ("Serve un numero"). |

## Settings

| Setting | Values | Default | What it does |
|---|---|---|---|
| **Step** (`step`) | a number (also with decimals or negative) | 1 | By how much the count goes up at every pulse on **up**. |
| **Start from** (`from`) | a number | 0 | The count at start and after **reset**. |

## How it works

When the program starts, the count is **Start from**, but the block **does not send it**: the first value comes out at the first pulse.

At every pulse the block changes the count and sends it on **count**:

| Arrives on | New count |
|---|---|
| **up** | count + Step |
| **reset** | Start from (and it sends it) |
| **set** | the number that arrived (and it sends it) |

Things to know:

- On **up** and **reset** all that matters is **that** something arrives, not **what**: even `false` or `0` make the count go up.
- On **set** the value matters: if it is not a number (for example a text like `abc`) the block sends an error on **Exception** and the count stays as it was.
- There is no limit: the count can go up as far as you like. To keep it between two values, put a [Clamp](core.clamp) after it (which, however, limits only what comes out, not the internal count).
- With a **Step** with decimals, small gaps build up: starting from 10 with step 0.1, after four **up** the count is 10.399999999999999. Round with [Round (Math.round)](core.round) before showing it.
- With a negative **Step**, **up** makes the count go down.
- If you leave the **Step** empty, it is 0 (the count does not change). If you leave **Start from** empty, the count starts from 0: the first **up** gives the Step.
- Each block has its own count: [Increment (++)](core.increment) and [Decrement (−−)](core.decrement) do not share it. To bring a count to a value decided by another block (a number field, a [Constant · Variable](core.value)…), show **set** and link it.
- The count starts again from **Start from** at every start of the program: it is not saved.
- Do not remove "starts it" from the inputs: an input without "starts it" does nothing any more.

## Examples

### 1. Count the clicks

```
[Button: +1]    pressed ──▶ up    [Increment (++)] count ──▶ value [Value: clicks]
[Button: Reset] pressed ──▶ reset
```

Three clicks on **+1**: the [Value](ui.value) component shows 1, 2, 3. **Reset**: 0. Until the first click, the component shows its "empty" text (`—` by default).

### 2. An index that moves by 5

Step 5, Start from 100: **up**, **up** → 105, 110.

### 3. Start again from a chosen number

Show **set** and link a number field to it: if the user writes 40, the count becomes 40 and the block sends 40; the next pulse on **up** sends 41 (with Step 1).

## Errors

| Error | When |
|---|---|
| `Serve un numero` | A value that is not a number arrives on **set**. It comes out on **Exception**; the count does not change. |

## See also

- [Decrement (−−)](core.decrement) for a count that goes down
- [On change (edge)](core.edge) to count the changes of a yes/no
- [Store (set · get)](core.store) to keep any value
- [Add (+)](core.add) to add numbers that arrive
- [Range](coll.range) for a list of numbers in a row
- [Counter (++ −−)](core.counter), the old single block (obsolete)
- [How a block works](ide/blocks)
