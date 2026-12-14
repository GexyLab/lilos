# Windows

A **window** (`.lsui` file, in the `ui/` folder of the project) is the interface of the program: labels, values, buttons, fields, charts, put inside containers. The windows of projects are opened by **lilOS**, not by the IDE: when an active program has windows, they appear in the **Projects** tab of the apps menu. In the IDE you design and test them.

Every project has a **main window**: the one that opens from the apps menu. A schema alone has no windows.

## The editor

A click on a window in the **Project** list opens it in a tab. In the middle you see the window drawn **at its real size**, with the title bar. The components are in the **Components** window (by default, as icons) or, if in the settings you chose the left panel, in the **Components** tab (in place of **Blocks**). The Ribbon of the tab has two more buttons in **Home → Mode**:

| Button | What it does |
|---|---|
| **Design** | The mode for building: the components do not react, the containers show where things go, a click selects. |
| **Preview** | The window works like the real one: you can press, type, choose. With a test in progress it is **live** (see below). |

In **Home → Components** there is **Add component** (only in **Design**): it opens the components window or, if you have them in the left panel, shows the **Components** tab (opening the panel if it is folded).

The status bar says «8 components / 200 · 480 × 360» (the components that have ports, the limit, the size).

### Resizing with the mouse

The window is resized by dragging its **right edge**, its **bottom edge** or its **bottom-right corner** (the one with the slanted lines), in **Design** and in **Preview**. While you drag, a label shows the size (`420 × 300`); when you release the mouse the size goes into **Width (px)** and **Height (px)** and **Ctrl+Z** undoes it in one step. The size is that of the **content**: the title bar (30 pixels) comes on top, as in the real window. It never goes below 160 × 120 or beyond 4000 × 4000.

You can resize it even when **The user can resize it** is unticked: that box is for whoever uses the app, not for whoever designs it.

In the drawn title bar, next to the title, labels recall how the window opens: **Maximized**, **Dialog**, **On top** (see below).

## The components

The **Components** tab lists the components of the installed packages, divided into **Text and values**, **Commands**, **Containers**, **Charts** and **Drawing** (collapsible with a click on the name, like the [blocks](ide/schemas)), with a search (**Search…**). The base components are in [UI components](logicstudio-ui), the charts in [Charts](logicstudio-charts); **Drawing** has [Styled text](core.uiText) and [Shape](core.uiShape), from the [Core blocks](logicstudio-core). Colour properties are chosen with the small square or typed (`#rrggbb`, a name); long-text properties have a multi-line field. If in the settings you chose the blocks **in a window, as icons**, the components are there too: the window becomes **Components** when the open tab is a window (see [Blocks in a window, as icons](ide/schemas)).

### Adding

- **One click** on a component adds it:
  - inside the **selected container**, at the end;
  - if a component that is not a container is selected, **right after** it, in its container;
  - if nothing is selected, at the end of the window.
- **Dragging it** onto the window, a **blue line** shows where it will go (in a **Row** the line is vertical, in the other containers horizontal); the container that receives it is highlighted. In a **Free area** there is no line: the component goes where you drop it.
- If you were in **Preview**, the editor goes back to **Design**.

The new component has the default properties and an id made of its type and a number (`button1`, `label2`). The component you added stays selected.

### Selecting, moving, removing

In **Design**:

- **click** on a component: selects it (outline) and shows its Properties; click on the background of the window: nothing selected;
- **drag** a component (at least 5 pixels): you move it where the blue line shows, even into another container, but never inside itself; in a Free area you put it where you drop it;
- **Delete** or **Backspace**: removes the selected component (and what it contains); **Esc**: clears the selection;
- **Ctrl+C**, **Ctrl+X**, **Ctrl+V**: copy, cut and paste a component with what it contains; right click → **Save as template…** saves it to use again, and on the background **Save the window as template…** saves the whole window (see [Templates, cut, copy and paste](ide/templates));
- **double click**: opens the schema with the **object** of the component and selects it, if the object exists.

With a component selected the Ribbon shows the **Component** tab, with **Open the object** (the arrow ▾ lets you choose the schema when the component has more objects), **Cut**, **Copy**, **Save as template…**, **Component documentation** and **Delete**. The **Home** tab has the **Clipboard** group (**Paste**, Cut, Copy).

When you remove a component (**Del**, **Remove the component** or the right click) **its objects in every schema are removed too** (for a container, also the objects of every component inside it). If none of those objects is linked, it happens without asking. If at least one is linked to other blocks, the IDE asks first **Remove the component?** — «Its objects in the schemas go too, and they are linked to other blocks: «main» (3 links), «Calcolo» (1 link). Those links will be removed.»

The schemas that changed are saved with **Save all** like any other change (they get the unsaved dot). **Ctrl+Z** in the window editor brings the component back but **not** its objects: each object comes back with **Ctrl+Z** in the history of its own schema (links included).

Every change can be undone with **Ctrl+Z**.

## The containers

The window is a **Column** (the one at the bottom, which cannot be selected or removed). Inside you put components and other containers, up to 32 levels.

| Container | How it lays out what it contains |
|---|---|
| **Column** | One below the other. |
| **Row** | One next to the other; with **Wraps when it needs to** it goes on to the row below. |
| **Grid** | In columns (**Columns**, 0 = automatic). |
| **Box** | One below the other, inside a frame with a **Title**. |
| **Tabs** | Each contained item is a **tab**: the first is the first tab, the second the second… The names are in **Names of the tabs (comma separated)**. In **Design** you see all the tabs one below the other. Put a **Column** for each tab. |
| **Free area** | Each one in the position where you drop it (in pixels from the top left corner), with height **Height (px)**. |
| **Separator** | It contains nothing: it is a line or a space between two components (it sits among the containers in the palette). |

## The Properties

### Nothing selected: the window

| Field | Rules |
|---|---|
| **Title** | The title of the window, at most 120 characters. Empty: the name of the window. |
| **Width (px)** | From 160 to 4000. |
| **Height (px)** | From 120 to 4000. |
| **The user can resize it** | If unticked, the window has a fixed size. |

Width and height also change by dragging the edges of the window (see [Resizing with the mouse](ide/windows)).

Then **When it opens**, how lilOS opens the window:

| Field | What it does |
|---|---|
| **State** | **Normal** (default): the window opens at its size. **Maximized**: it opens maximized, as big as the screen, as with the maximize button; the user can bring it back to its normal size with the same button or a double click on the title bar. |
| **Dialog** | While it is open, the **other windows of the app opened before it** cannot be used: a click on one of them (or on its taskbar button, or **Alt N**) brings the dialog forward, and the dialog flashes. They are covered by a grey veil. When the dialog closes they work again. Windows opened **after** it (for example from a button of the dialog) can be used; a dialog opened from another dialog blocks that one too. The program's consoles and the other apps stay free. |
| **Always on top** | The window stays above every window that is not on top, even while another one is in use. The dialogs and message boxes of the same app still go above it (lilOS 1.66.1). |

Then **Opens from**: **Apps menu (main window)**, **Opens only from other windows of the app** or the entry point chosen in **Project options → Windows** (see [Projects](ide/projects)). And the hint: «Add components from the palette on the left: a click puts it into the container selected, dragging puts it where the blue line shows.»

### A component

- At the top: the name of the component and, on the right, its **id** (the one the schemas use).
- **Settings**: the properties of the component. Some depend on others: they appear only when they matter (for example **Shape** of the Cartesian plane only with the gradient on the position) or stay grey until the other is chosen (**Maximum x** only with **Locked scale**). The kinds of control:

| Control | How to use it |
|---|---|
| Text | At most 2000 characters (in the real window at most 4000). |
| Number | Within the limits of the property; empty means the default value. A number outside the limits is brought to the limit. |
| Checkbox | Yes or no. |
| Choice | A list (for example **Size**: small, normal, title; **Alignment**: start, center, end, stretch; **Look**: primary, normal, danger). |
| Icon | An icon from a list (— means none). |
| Console | A console of the project. |
| Resource | A file of the `risorse/` folder (— means none), for example for **Image**. |
| Action on click | See below. |

- **Ports**: the ports of the component, which you will use through its object: **←** is what a schema sets (for example **text**, **enabled**, **visible**), **→** is what the user does (for example **pressed**, **value**). «← what a schema sets, → what the user does. The schemas reach the component through its object.» For the components with additional ports (**Real time**, **Lines**, **Steps**, **Cartesian plane**) here there are also **Add input**, the name of each added port and **Remove**, and, when the port has settings of its own, the ⚙ button that opens them under it: see [The object of a component](ide/components).
- **Objects in the schemas**: the list of its objects, each as «schema › block» with a button to open it (**Open it in the schema**). If no schema has one: «No schema has its object yet: without it the component shows and does nothing.» with **In the schema** and **Make its object**. If it already has some: **Also in the schema** (only the schemas that do not have it yet) and **Put it in this schema too**. When every schema has it, the field and the button are not there. See [The object of a component](ide/components).
- **Remove the component**.

The containers do not have the Ports and Objects in the schemas sections.

## The action on click of a button

The **Button** has the **Action on click** property:

| Choice | What it does |
|---|---|
| **Nothing** | Only **pressed** to its object. |
| **Open a window** | Opens another window of the project (choose which in the second list). If it is already open, it brings it to the front. |
| **Close this window** | Closes the window of the button. |

«It also sends «pressed» to its object in the schema.»: the action is added, it does not replace.

## Preview and live test

- In **Preview**, without a test: the window reacts (a switch turns on, a field is typed in), but there is no program that answers.
- In **Preview** with a **test in progress**: the window is **tied to the test**. When you press **Test**, the windows open in **Design** switch to **Preview** by themselves, and go back to **Design** when the test ends (unless you changed the mode yourself meanwhile). The values that the schemas send to the components are shown, and what you do (press, type, move a slider) reaches the objects in the schemas. This is the way to test windows in the IDE: the test **does not open** the windows of the project by itself.
- A button with **Open a window** opens the other window in a lilOS window with the subtitle **Preview**, also tied to the test, opened like the real one: **Maximized**, **Dialog** and **Always on top** apply here too. A dialog in preview blocks the IDE's windows until you close it. **Close this window** does nothing in preview.
- During a test you can also open the real windows from the Home: **My programs** → **Open its window**.

## Translations

The texts you write in the properties (labels, button texts, tab names) are shown as you wrote them. The project can have a table of translations (`texts` in the `.lsproj`, see [File formats](ide/formats)): if there is a translation of a text for the language of whoever opens the window, that one is shown. For now the IDE has no place to write them: you add them by hand in the file.

## Limits

| What | At most (default) |
|---|---|
| Components per window | 200 (counting the containers and the column at the bottom too) |
| Windows per project | 10 |
| Containers one inside the other | 32 levels |
| Width and height | 4000 pixels |

When the window is full, **At most 200 components per window** appears. The number in the status bar counts only the components with ports, not the containers: the window can be full even if the bar says less than 200.

A component of a package that is not installed shows as a box with its type and a warning sign; when you select it the Properties say «This component (charts.line) comes from a package that is not installed.»

## Examples

### 1. A window with a greeting

1. Open the window **Principale**. In the Properties (nothing selected) set **Title** = `Greetings`, **Width (px)** = `360`, **Height (px)** = `200`.
2. From the **Components** tab click **Text field** (property **Label** = `Your name`), then **Button** (**Text** = `Greet`), then **Label** (**Text** empty).
3. For each of the three, in the Properties, leave **In the schema** = **main** and press **Make its object**: the IDE opens the schema with the new object.
4. In the schema **main** add a **Template string**. In its Properties press **Add input** twice and rename the ports to `nome` and `via`; untick **starts it** on `nome`; type the **Template** `Ciao, {nome}!`.
5. Link:

```
[Text field] text ──▶ nome [Template string: «Ciao, {nome}!»] text ──▶ text [Label]
[Button: Greet] pressed ──▶ via
```

6. Press **Test** and go back to the tab of the window: it is already in **Preview**. Type `Ada` and press **Greet**: the label shows «Ciao, Ada!».

The text field sends the name at every change, but **nome** does not start the block: the greeting changes only when the pulse of the button arrives on **via**.

### 2. Two tabs

1. Add a **Tabs** container, with **Names of the tabs** = `Stato, Comandi`.
2. With **Tabs** selected click **Column**: it is the first tab (and now it is the one selected). Select **Tabs** again and click **Column** again: it is the second. If you do not select **Tabs** again, the second Column ends up inside the first.
3. Select the first Column and add a **Gauge** and a **Lamp**; select the second and add two **Buttons**.
4. In **Preview** try changing tab.

### 3. A second window

1. Create the window **Dettagli** from the **Project** list (**+** next to **Windows**).
2. In the window **Principale** add a **Button** with **Text** = `Details…` and **Action on click** = **Open a window** → **Dettagli**.
3. In the window **Dettagli** add a **Button** with **Text** = `Close` and **Action on click** = **Close this window**.

Without any schema, the two buttons already open and close the window when the project runs.

### 4. A dialog

1. Create the window **Conferma** and, in its Properties (nothing selected), set **Width (px)** = `320`, **Height (px)** = `120` (or drag the corner until the label says `320 × 120`), untick **The user can resize it** and tick **Dialog** and **Always on top**. **Dialog** and **On top** appear in the drawn title bar.
2. Add a **Label** with **Text** = `Reset the counters?` and a **Button** `Yes` with **Action on click** = **Close this window** (and its object in the schema, to do the reset on **pressed**).
3. In the window **Principale** add a **Button** `Reset…` with **Action on click** = **Open a window** → **Conferma**.

When the project runs, while **Conferma** is open the window **Principale** does not respond: a click on it makes **Conferma** flash.

## See also

- [The object of a component](ide/components)
- [UI components](logicstudio-ui)
- [Charts](logicstudio-charts)
- [Project options](ide/projects)
- [Templates, cut, copy and paste](ide/templates)
