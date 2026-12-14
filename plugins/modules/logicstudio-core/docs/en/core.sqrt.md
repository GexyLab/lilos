# Square root (Math.sqrt)

`core.sqrt` · Math · [Core blocks](logicstudio-core) · version 1

Calculates the square root of a number.

## Inputs

| Port | Type | Description |
|---|---|---|
| **value** (`value`) | number | The number to work on. |

## Outputs

| Port | Type | Description |
|---|---|---|
| **result** (`result`) | number | The square root. |
| **Exception** (`error`) | object | In practice this block never sends anything here. |

## How it works

At every value that arrives, the block converts it to a number, does the operation and sends the result on **result**.

The conversion follows the rules of the [Add (+)](core.add) block: `"2,5"` is 2.5; `true` is 1 and `false` is 0; an empty text and `null` are 0. A value that cannot be converted (`"ciao"`, an object) does **not** give an error: the result is `NaN` ("not a number").

- 16 → 4; 2 → 1.4142135623730951.
- The root of a negative number does not exist: −1 → `NaN` ("not a number"), with no error.

## Examples

### 1. The side of a square

A square of area 49 has side 7: 49 → 7.

### 2. A negative number

−1 → NaN.

## Errors

This block has no errors of its own.

## See also

- [Powers and roots (Math.pow, Math.sqrt)](fn.power) for other powers and roots (package [Functions and derivatives](logicstudio-functions))
- [Multiply (×)](core.multiply)
- [Math functions](core.math), the old single block (obsolete)
- [How a block works](ide/blocks)
