# Decrement (−−)

`core.decrement` · Math · [Core blocks](logicstudio-core) · version 1

Keeps a number that goes down by a step at every pulse on **down**, goes back to the starting value with **reset** and can be brought to any number with **set**.

## Inputs

| Port | Type | Description |
|---|---|---|
| **down** (`down`) | pulse | Takes the **Step** away from the count. |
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
| **Step** (`step`) | a number (also with decimals or negative) | 1 | By how much the count goes down at every pulse on **down**. |
| **Start from** (`from`) | a number | 0 | The count at start and after **reset**. |

## How it works

When the program starts, the count is **Start from**, but the block **does not send it**: the first value comes out at the first pulse.

At every pulse the block changes the count and sends it on **count**:

| Arrives on | New count |
|---|---|
| **down** | count − Step |
| **reset** | Start from (and it sends it) |
| **set** | the number that arrived (and it sends it) |

Things to know:

- On **down** and **reset** all that matters is **that** something arrives, not **what**: even `false` or `0` make the count go down.
- On **set** the value matters: if it is not a number (for example a text like `abc`) the block sends an error on **Exception** and the count stays as it was.
- There is no limit: the count can go below zero as far as you like. To stop it at a minimum, put a [Clamp](core.clamp) after it (which, however, limits only what comes out, not the internal count).
- With a **Step** with decimals, small gaps build up. Round with [Round (Math.round)](core.round) before showing it.
- With a negative **Step**, **down** makes the count go up.
- If you leave the **Step** empty, it is 0 (the count does not change). If you leave **Start from** empty, the count starts from 0: the first **down** gives minus the Step.
- Each block has its own count: [Increment (++)](core.increment) and [Decrement (−−)](core.decrement) do not share it. To bring a count to a value decided by another block (a number field, a [Constant · Variable](core.value)…), show **set** and link it.
- The count starts again from **Start from** at every start of the program: it is not saved.
- Do not remove "starts it" from the inputs: an input without "starts it" does nothing any more.

## Examples

### 1. A countdown

Step 1, Start from 10. Link [Interval (setInterval)](core.every) (1 second) to **down**: the block sends 9, 8, 7… one number a second, and goes on below zero (−1, −2…). To stop it at 0, use a [Compare (== != < >)](core.compare) `a ≤ b` with **b** = 0 and send the result, flipped with [NOT](core.not), to the **on** input of Every….

### 2. Free seats

Start from 20, a button "Enter" linked to **down** and another "Reset" linked to **reset**: every click on "Enter" sends 19, 18, 17… on **count**; "Reset" sends 20 again.

### 3. An index that goes back by 5

Step 5, Start from 100: **down**, **down** → 95, 90.

## Errors

| Error | When |
|---|---|
| `Serve un numero` | A value that is not a number arrives on **set**. It comes out on **Exception**; the count does not change. |

## See also

- [Increment (++)](core.increment) for a count that goes up
- [On change (edge)](core.edge) to count the changes of a yes/no
- [Store (set · get)](core.store) to keep any value
- [Subtract (−)](core.subtract) to take away numbers that arrive
- [Counter (++ −−)](core.counter), the old single block (obsolete)
- [How a block works](ide/blocks)
