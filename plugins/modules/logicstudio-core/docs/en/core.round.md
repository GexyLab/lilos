# Round (Math.round)

`core.round` · Math · [Core blocks](logicstudio-core) · version 1

Rounds a number to the nearest whole number, or to the number of **Decimals** chosen.

## Inputs

| Port | Type | Description |
|---|---|---|
| **value** (`value`) | number | The number to work on. |

## Outputs

| Port | Type | Description |
|---|---|---|
| **result** (`result`) | number | The rounded number. |
| **Exception** (`error`) | object | In practice this block never sends anything here. |

## Settings

| Setting | Values | Default | What it does |
|---|---|---|---|
| **Decimals** (`decimals`) | from 0 to 10 | 0 | How many decimals to keep. Empty is 0. |

## How it works

At every value that arrives, the block converts it to a number, does the operation and sends the result on **result**.

The conversion follows the rules of the [Add (+)](core.add) block: `"2,5"` is 2.5; `true` is 1 and `false` is 0; an empty text and `null` are 0. A value that cannot be converted (`"ciao"`, an object) does **not** give an error: the result is `NaN` ("not a number").

- An exact .5 goes **up** (towards +∞): 2.5 → 3, but −2.5 → **−2**.
- With **Decimals** the number is multiplied, rounded and divided: for numbers that the computer cannot write exactly the result can be surprising. For example 1.005 with 2 decimals gives **1**, not 1.01, because for the computer 1.005 is really 1.00499999…
- **Decimals** goes from 0 to 10 and empty is 0. A value with a comma (for example 1,5) is rounded to a whole number of decimals: 1,5 → 2 decimals.

## Examples

### 1. A price with two decimals

```
[Divide (÷ %)] result ──▶ value [Round (Math.round): 2 decimals] result ──▶ value [Value: price]
```

100 ÷ 3 = 33.333333333333336 → 33.33. 0.1 + 0.2 = 0.30000000000000004 → 0.3.

### 2. A whole number

With 0 decimals: 2.4 → 2; 2.5 → 3; −2.5 → −2.

## Errors

This block has no errors of its own.

## See also

- [Round down (Math.floor)](core.floor) and [Round up (Math.ceil)](core.ceil) to always round one way
- [Clamp](core.clamp) to keep a number between a minimum and a maximum
- [Template string](core.format) to write a number inside a text
- [Multiply (×)](core.multiply), [Divide (÷ %)](core.divide)
- [Math functions](core.math), the old single block (obsolete)
- [How a block works](ide/blocks)
