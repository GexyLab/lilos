# Exponential (Math.exp)

`core.exp` · Math · [Core blocks](logicstudio-core) · version 1

Calculates *e* raised to the number.

## Inputs

| Port | Type | Description |
|---|---|---|
| **value** (`value`) | number | The number to work on. |

## Outputs

| Port | Type | Description |
|---|---|---|
| **result** (`result`) | number | *e* raised to the number. |
| **Exception** (`error`) | object | In practice this block never sends anything here. |

## How it works

At every value that arrives, the block converts it to a number, does the operation and sends the result on **result**.

The conversion follows the rules of the [Add (+)](core.add) block: `"2,5"` is 2.5; `true` is 1 and `false` is 0; an empty text and `null` are 0. A value that cannot be converted (`"ciao"`, an object) does **not** give an error: the result is `NaN` ("not a number").

- 0 → 1; 1 → 2.718281828459045.

## Examples

### 1. A growth

*e* raised to 1 is 2.718281828459045; raised to 0 is 1.

## Errors

This block has no errors of its own.

## See also

- [Natural logarithm (Math.log)](core.ln), the opposite
- [Exponentials (Math.exp)](fn.exp) for other bases (package [Functions and derivatives](logicstudio-functions))
- [Math functions](core.math), the old single block (obsolete)
- [How a block works](ide/blocks)
