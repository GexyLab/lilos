# Natural logarithm (Math.log)

`core.ln` · Math · [Core blocks](logicstudio-core) · version 1

Calculates the natural logarithm (base *e*) of a number.

## Inputs

| Port | Type | Description |
|---|---|---|
| **value** (`value`) | number | The number to work on. |

## Outputs

| Port | Type | Description |
|---|---|---|
| **result** (`result`) | number | The natural logarithm. |
| **Exception** (`error`) | object | In practice this block never sends anything here. |

## How it works

At every value that arrives, the block converts it to a number, does the operation and sends the result on **result**.

The conversion follows the rules of the [Add (+)](core.add) block: `"2,5"` is 2.5; `true` is 1 and `false` is 0; an empty text and `null` are 0. A value that cannot be converted (`"ciao"`, an object) does **not** give an error: the result is `NaN` ("not a number").

- *e* (2.718281828459045) → 1; 1 → 0.
- Zero gives −∞ and a negative number gives `NaN` ("not a number"): −1 → NaN. No error.

## Examples

### 1. The opposite of the exponential

The logarithm of *e* raised to 3 is 3: [Exponential (Math.exp)](core.exp) and this block cancel each other.

### 2. More examples

1 → 0; 0 → −∞.

## Errors

This block has no errors of its own.

## See also

- [Exponential (Math.exp)](core.exp), the opposite
- [Logarithms (Math.log)](fn.log) for other bases (package [Functions and derivatives](logicstudio-functions))
- [Math functions](core.math), the old single block (obsolete)
- [How a block works](ide/blocks)
