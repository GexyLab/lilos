# Links and port types

A **link** carries values from the **output** of one block to the **input** of another. It always goes from an output (on the right side of the block) to an input (on the left side); in a [mirrored block](ide/schemas) the sides are swapped and the link leaves and arrives on the other side. Every value that leaves the output reaches, in the same order, all the linked inputs.

## Making a link

1. Move the mouse over the dot of an output, on the right of the block: the pointer becomes a cross.
2. Hold down and drag: from the first move the link is shown, dashed, and follows the pointer.
3. When you pass over an input of another block, its dot lights up.
4. Release the button over the input: the link is made.

If you release the button on the empty sheet, the menu of the **matching blocks** opens: choose one and it is put there, already linked to its first matching input (see [Schemas](ide/schemas)). If you release the button on an output or on the same block, nothing happens.

### Several links with Ctrl

To link one port to many others without dragging each time:

1. Hold down **Ctrl** (**Cmd** on a Mac).
2. Click the **first port**: the links start from it. It lights up, and a dashed link follows the pointer.
3. Still holding **Ctrl**, click the **other ports**, on the opposite side: for each one a dashed link from the first appears.
4. **Release Ctrl**: the links are all made together (a single Undo step).

If the first port is an output, the links go from it to each chosen input; if it is an input, from each chosen output to it. Ports on the same side as the first one, and those that cannot be linked (the same block, the rules of groups), are not taken. A click on a port already chosen leaves it out; a click on the first port, or **Esc**, gives up everything. You click on the dot or on the name of the port.

Rules:

- a block is not linked with itself (a loop needs at least two blocks);
- the same link (same output, same input) is not made twice;
- **an output** can go to **as many inputs as you want**;
- **an input** can receive from **several outputs**: every value that arrives takes the place of the previous one (the last one to arrive counts);
- the **Exception** output is linked like the others.

## Removing or moving a link

- Click on the link to select it, then **Delete**; or right click → **Remove the link**; or, in the Properties, **Remove the link**.
- **Drag from the dot of the input**: you detach the last link that arrived at that input. Drop it on another input to move it there (it is a single Undo step), or on the empty sheet to remove it.
- Removing a block removes its links; removing an added port removes the links of that port (**Ctrl+Z** puts them back).

## Port types

Every port has a **type**, which you see from the colour of the dot and of the link and, in the Properties, next to the name:

| Type | Colour | What values it carries |
|---|---|---|
| number | blue | `3`, `-2.5`, `1e6` |
| yes/no | yellow | `true` or `false` (in consoles and on the sheets: yes, no) |
| text | green | `"ciao"` |
| object | purple | `{ "nome": "Ada", "anni": 36 }` |
| list | turquoise | `[1, 2, 3]` |
| matrix | teal | a list of rows: `[[1, 2], [3, 4]]` |
| any | grey | any value |
| pulse | pink | a «now» signal: `true` for an instant, then `false` again |
| (Exception) | red | the error object `{ message, block, type, schema, at }` |

These are the starting colours: you can change them in **Logic Studio settings → Schemas → Colours of the types** (they apply to the dots and to the links, only for you). **Reset the colours** goes back to the starting ones.

A link that starts from an **any** output takes the colour of the port it reaches (for example a [Constant](core.value) linked to a text input is green). If that one is any too, during the test it takes the colour of the value going through (a text: green; a number: blue); with no values it stays grey.

The type is an **agreement**, not an obligation: the engine does not block a value because it is of the «wrong» type. It is the block that receives it that decides what to do with it. Almost all blocks convert: an **Add** accepts `"2,5"` as 2.5 and `true` as 1; if it really cannot, it sends an error on the **Exception** output (for example «Serve un numero», "A number is needed").

## When a link is marked

You can link ports of different types. If the two types do not agree, the link is drawn **with close dots**: it is a warning, not an error. The rule:

| From the output | To the input | OK? |
|---|---|---|
| any | whatever | yes |
| whatever | any | yes |
| a type | the same type | yes |
| whatever | pulse | yes: any value that arrives starts a pulse input, except `false` (and an empty value) |
| pulse | yes/no | yes: a pulse is a yes that goes back to no at once |
| whatever except pulse | text | yes: the value is shown as text |
| pulse | text | marked |
| all the other cases | | marked |

Examples:

| Link | Drawing |
|---|---|
| number → number | normal |
| number → text | normal |
| number → pulse | normal |
| text → number | **marked** (it works, if the text is a number: `"42"`) |
| number → yes/no | **marked** (0 becomes no, the others yes, for the blocks that convert) |
| yes/no → number | **marked** |
| list → matrix | **marked** |
| pulse → yes/no | normal |
| pulse → text | **marked** |

The other signs on links:

| Drawing | Means |
|---|---|
| solid line in the colour of the type | normal |
| thicker, lit line | selected |
| red dashes | starts from an **Exception** output |
| flowing dashes, with a label halfway | during the test: a value has gone through; the label is the last value |
| small arrows | the way the value goes (see below) |

### The direction

With **Direction** on (View → Links, or Logic Studio settings → Schemas; on by default) small arrows in the colour of the link show which way the value goes. The distances are in screen pixels, the same at any zoom:

- **Both blocks in view**: one arrow 20 px from the block it starts from and one 20 px from the block it reaches.
- **One block out of view**: the arrow 20 px from the block in view, and one on the side of the block out of view, 50 px from the edge of the view. If the label with the name of the block out of view is on that edge, the arrow is at least 12 px past the label.
- **Both out of view**: one arrow 50 px from each of the two edges the link comes in and goes out from.
- **A link shorter than 200 px** (on the screen) has one arrow only: 20 px from the block it starts from if it goes out of the view, 20 px from the block it reaches if it comes into the view or both blocks are in view. Under 30 px it has no arrows.
- If a link comes into the view by less than 50 px (it grazes a corner), it has no arrow on that side.

## Live values

During a **Test** (see [Test and active programs](ide/run)) every link that something has gone through shows the **last value** halfway, shortened:

| Value | Label |
|---|---|
| a number | in the format of your language: `2.5`, `1,234` |
| yes/no | `yes`, `no` |
| a text | the text, cut at 18 characters |
| a list | `[3]` (how many items) |
| an object | `{nome, anni…}` (the first two fields) |
| an error | `⚠ Serve un numero`, on a red background |
| `null` | `∅` |

Next to each input its last value appears (cut at 12 characters). The values update about 10 times a second.

Where you see the values is up to you in **View → Links** (or in Logic Studio settings → Schemas), only for you, in every project:

| Switch | What it shows |
|---|---|
| **Values on the ports** | the last value next to the name of each input |
| **Values on the links** | the label halfway along each link |

They can be on together (as by default). With at least one on, the pointer over a link shows its last value. With **both off** the values are **hidden**: they are not shown anywhere, not even with the pointer, and the engine does not even send them to the IDE, so the test does less work. When you turn them on again the current values come at once.

## Links between schemas

Inside a schema you link blocks. **Between different schemas** of a project only the **schema ports** are linked, and only in the **Map** (see [Schemas](ide/schemas)):

```
schema «sensori»                         schema «allarmi»
… ──▶ value [Return (schema output): temp]  ═══▶  [Parameter (schema input): temp] value ──▶ …
```

- You go from a **Return** of one schema to a **Parameter** of another.
- An output can go to several inputs, and an input can receive from several outputs.
- These links are in the project file (`.lsproj`), written as `"sensori:temp"` → `"allarmi:temp"`.
- When you rename the schema or the port, the links follow.
- At most **200** links between schemas per project (default).

The engine checks that the two ports exist: if not, the test does not start and the Problems say for example «Collegamento del progetto: lo schema sensori non ha l'uscita «temp»» ("Project link: the schema sensori does not have the output «temp»"). The types of the schema ports are not checked.

## Links and groups

The edge of a [group](ide/groups) is crossed only towards its **exposed ports**: linking from outside a port of a block of the group, the port is exposed by itself. The **Run** port of a group is linked from outside (dot on the left edge of the header) and, inside, to the blocks of the group (dot after the word Run); a link that does not respect these rules is not made.

## Components of windows

A component of a window **is not linked directly**: you link its **object** in a schema, which has the ports of the component. See [The object of a component](ide/components).

## Limits

- At most **600** links per schema (default). The IDE counts them in the status bar («links 30 / 600») but does not stop you: beyond the limit the test says «Troppi collegamenti nello schema main: al massimo 600» ("Too many links in the schema main: at most 600").
- A link to a port that the block no longer has (for example after updating a package) stops the test with «Lo schema main: il blocco add1 non ha l'ingresso c» ("The schema main: the block add1 does not have the input c").

## Examples

### 1. One value to several blocks

```
[Number field: gradi] value ──▶ value [Print (console.log)]
                      value ──▶ a [Compare (== != < >): a > b, b = 30] if true ──▶ send [Notify]
```

Every number typed in the field goes both to the console and to **Compare**. When it is above 30, a notification is sent (a block of the [lilOS blocks](logicstudio-lilos) package).

### 2. Several values on one input

```
[Button: On] pressed ──▶ send [Constant · Variable: yes] value ──▶ on [Interval (setInterval)]
[Button: Off] pressed ──▶ send [Constant · Variable: no] value ──▶ on
```

Two Constant · Variable blocks (**Kind** = **yes/no**, with **send** linked: to see it, turn on the **eye** next to the port in the Properties) send their value only at each pulse. The values arrive at the same **on** input: the last one pressed counts.

### 3. A marked link that works all the same

```
[Text field] text ──▶ a [Add (+)] result ──▶ value [Print (console.log)]
```

The text → number link is dotted. If the user types `12`, the Add block converts it and writes 12; if they type `ciao`, the Add block sends «Serve un numero» on the **Exception** and, if it is not linked, the line goes to the main console. For an explicit check put a [Cast to number (Number())](core.toNumber) block in between and link its **Exception** to a **Print** with level **warning**.

## See also

- [How a block works](ide/blocks)
- [Schemas](ide/schemas)
- [The object of a component](ide/components)
- [Groups](ide/groups)
- [Cast to number (Number())](core.toNumber)
- [Cast to text (String())](core.toText)
- [Cast to yes/no (Boolean())](core.toBool)
- [Cast to JSON text (JSON.stringify)](core.toJson)
- [Cast from JSON text (JSON.parse)](core.parseJson)
