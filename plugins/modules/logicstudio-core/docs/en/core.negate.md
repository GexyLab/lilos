# Negate (−x)

`core.negate` · Math · [Core blocks](logicstudio-core) · version 1

Sends the number with the opposite sign.

## Inputs

| Port | Type | Description |
|---|---|---|
| **value** (`value`) | number | The number to work on. |

## Outputs

| Port | Type | Description |
|---|---|---|
| **result** (`result`) | number | The number with the opposite sign. |
| **Exception** (`error`) | object | In practice this block never sends anything here. |

## How it works

At every value that arrives, the block converts it to a number, does the operation and sends the result on **result**.

The conversion follows the rules of the [Add (+)](core.add) block: `"2,5"` is 2.5; `true` is 1 and `false` is 0; an empty text and `null` are 0. A value that cannot be converted (`"ciao"`, an object) does **not** give an error: the result is `NaN` ("not a number").

- 5 → −5; −5 → 5.

## Examples

### 1. Make a number negative

5 → −5.

### 2. Make it positive again

−5 → 5.

## Errors

This block has no errors of its own.

## See also

- [Absolute value (Math.abs)](core.abs) to remove the sign
- [Subtract (−)](core.subtract)
- [Math functions](core.math), the old single block (obsolete)
- [How a block works](ide/blocks)
